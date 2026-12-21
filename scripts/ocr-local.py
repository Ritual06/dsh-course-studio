"""Offline fallback for machines without Windows OCR. Models ship in the pinned wheel."""
import json
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps
from rapidocr_onnxruntime import RapidOCR

engine = RapidOCR(intra_op_num_threads=2, inter_op_num_threads=1)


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
    if "123" not in "".join(recognize(sample)):
        raise RuntimeError("RapidOCR self-test failed")
    print(json.dumps({"engine": "RapidOCR"}))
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
    print(json.dumps({"items": results, "lang": "zh-en", "engine": "RapidOCR"}))
