"""Local RapidOCR worker with info probe, GPU/CPU provider detection, and self-test."""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps

try:
    import onnxruntime as ort
    ORT_VERSION = getattr(ort, "__version__", "unknown")
    ORT_PROVIDERS = list(ort.get_available_providers())
except Exception:
    ORT_VERSION = "unknown"
    ORT_PROVIDERS = []

from rapidocr_onnxruntime import RapidOCR

try:
    import rapidocr_onnxruntime as rapid_mod
    RAPID_VERSION = getattr(rapid_mod, "__version__", "unknown")
    RAPID_DIR = os.path.dirname(os.path.abspath(rapid_mod.__file__))
except Exception:
    RAPID_VERSION = "unknown"
    RAPID_DIR = ""

DEVICE_PREF = os.environ.get("COURSE_STUDIO_OCR_DEVICE", "auto").lower()


def select_device():
    if DEVICE_PREF == "cpu":
        return "cpu", False, False
    if "CUDAExecutionProvider" in ORT_PROVIDERS:
        return "gpu (CUDA)", True, False
    if "DmlExecutionProvider" in ORT_PROVIDERS:
        return "gpu (DirectML)", False, True
    return "cpu", False, False


ACTUAL_DEVICE, USE_CUDA, USE_DML = select_device()


def create_engine():
    kwargs = {"intra_op_num_threads": 2, "inter_op_num_threads": 1}
    if USE_CUDA:
        kwargs["det_use_cuda"] = True
        kwargs["cls_use_cuda"] = True
        kwargs["rec_use_cuda"] = True
    elif USE_DML:
        kwargs["det_use_dml"] = True
        kwargs["cls_use_dml"] = True
        kwargs["rec_use_dml"] = True
    try:
        return RapidOCR(**kwargs), ACTUAL_DEVICE
    except Exception:
        return RapidOCR(intra_op_num_threads=2, inter_op_num_threads=1), "cpu"


if "--info" in sys.argv:
    print(json.dumps({
        "engine": "RapidOCR",
        "version": RAPID_VERSION,
        "ortVersion": ORT_VERSION,
        "model": "PP-OCRv4 (ONNX)",
        "device": ACTUAL_DEVICE,
        "providers": ORT_PROVIDERS,
        "languages": ["zh-CN", "en"],
        "modelDir": os.path.join(RAPID_DIR, "models") if RAPID_DIR else "",
        "available": True,
    }))
    sys.exit(0)

engine, RUNNING_DEVICE = create_engine()


def recognize(image):
    image = ImageOps.exif_transpose(image).convert("RGB")
    entries, _ = engine(np.asarray(image)[:, :, ::-1].copy())
    # RapidOCR can split a phrase into separate boxes. Rejoin only close neighbors
    # on the same baseline, leaving distant columns and distinct rows separate.
    lines = []
    previous = None
    for box, text, confidence in entries or []:
        if float(confidence) < 0.5:
            continue
        xs, ys = zip(*box)
        height = max(ys) - min(ys)
        center = (max(ys) + min(ys)) / 2
        if previous:
            right, y, h = previous
            scale = min(h, height)
        if (previous and abs(y - center) < 0.35 * scale
                and -0.1 * scale <= min(xs) - right < 0.7 * scale):
            lines[-1] += " " + text
        else:
            lines.append(text)
        previous = max(xs), center, height
    return lines


if "--check" in sys.argv:
    sample = Image.new("RGB", (580, 140), "white")
    ImageDraw.Draw(sample).text((30, 22), "STUDIO 123", fill="black", font=ImageFont.load_default(size=72))
    out = recognize(sample)
    if "123" not in "".join(out):
        raise RuntimeError("RapidOCR self-test failed")
    print(json.dumps({
        "engine": "RapidOCR",
        "version": RAPID_VERSION,
        "model": "PP-OCRv4 (ONNX)",
        "device": RUNNING_DEVICE,
        "lines": out,
    }))
else:
    results = []
    for filename in json.load(sys.stdin):
        try:
            with Image.open(filename) as image:
                if image.width * image.height > 16000000:
                    raise ValueError("Image too large")
                results.append({"lines": recognize(image)})
        except Exception:
            results.append({"failed": True})
    print(json.dumps({
        "items": results,
        "lang": "zh-en",
        "engine": "RapidOCR",
        "version": RAPID_VERSION,
        "device": RUNNING_DEVICE,
    }))
