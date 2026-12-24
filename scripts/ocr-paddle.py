"""Optional local PaddleOCR worker (only reported available when paddleocr is truly installed and runnable)."""
import json
import os
import sys

os.environ.setdefault("DISABLE_MODEL_SOURCE_CHECK", "True")

import paddle
from paddleocr import PaddleOCR
from PIL import Image, ImageDraw, ImageFont, ImageOps

PADDLE_VER = getattr(paddle, "__version__", "unknown")
try:
    import paddleocr as pmod
    OCR_VER = getattr(pmod, "__version__", "unknown")
except Exception:
    OCR_VER = "unknown"

DEVICE_PREF = os.environ.get("COURSE_STUDIO_OCR_DEVICE", "auto").lower()
CUDA_READY = bool(paddle.device.is_compiled_with_cuda()) and paddle.device.cuda.device_count() > 0
USE_GPU = DEVICE_PREF != "cpu" and CUDA_READY
ACTUAL_DEVICE = "gpu (CUDA)" if USE_GPU else "cpu"
MODEL_DIR = os.path.join(os.path.expanduser("~"), ".paddleocr")

if "--info" in sys.argv:
    print(json.dumps({
        "engine": "PaddleOCR",
        "version": OCR_VER,
        "paddleVersion": PADDLE_VER,
        "model": "PP-OCRv4 (Paddle)",
        "device": ACTUAL_DEVICE,
        "languages": ["zh-CN", "en"],
        "modelDir": MODEL_DIR,
        "available": True,
    }))
    sys.exit(0)

ocr = PaddleOCR(use_angle_cls=True, lang="ch", use_gpu=USE_GPU, show_log=False)


def recognize(filename):
    result = ocr.ocr(filename, cls=True)
    lines = []
    for block in result or []:
        for entry in block or []:
            if len(entry) >= 2 and isinstance(entry[1], (list, tuple)) and len(entry[1]) >= 2:
                text, conf = entry[1][0], float(entry[1][1])
                if conf >= 0.5 and str(text).strip():
                    lines.append(str(text).strip())
    return lines


if "--check" in sys.argv:
    import tempfile
    sample = Image.new("RGB", (580, 140), "white")
    ImageDraw.Draw(sample).text((30, 22), "STUDIO 123", fill="black", font=ImageFont.load_default(size=72))
    with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as tf:
        tmp = tf.name
        sample.save(tmp)
    try:
        out = recognize(tmp)
    finally:
        try:
            os.remove(tmp)
        except Exception:
            pass
    if "123" not in "".join(out):
        raise RuntimeError("PaddleOCR self-test failed")
    print(json.dumps({
        "engine": "PaddleOCR",
        "version": OCR_VER,
        "model": "PP-OCRv4 (Paddle)",
        "device": ACTUAL_DEVICE,
        "lines": out,
    }))
else:
    results = []
    for filename in json.load(sys.stdin):
        try:
            with Image.open(filename) as image:
                if image.width * image.height > 16000000:
                    raise ValueError("Image too large")
            results.append({"lines": recognize(filename)})
        except Exception:
            results.append({"failed": True})
    print(json.dumps({
        "items": results,
        "lang": "zh-en",
        "engine": "PaddleOCR",
        "version": OCR_VER,
        "device": ACTUAL_DEVICE,
    }))
