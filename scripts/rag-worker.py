"""Offline E5 retrieval + reciprocal rank fusion + BGE reranking, one JSON line per request."""
import hashlib
import json
import os
from pathlib import Path
import sqlite3
import sys
import time

root = Path(sys.argv[1])
models = Path(sys.argv[2]) if len(sys.argv) > 2 else root
preference = sys.argv[3] if len(sys.argv) > 3 else "auto"
if len(sys.argv) < 5 or sys.argv[4] != "managed":
    sys.path.insert(0, str(root / "packages"))
os.environ.setdefault("PYTORCH_ENABLE_MPS_FALLBACK", "1")
os.environ.update(HF_HUB_OFFLINE="1", TRANSFORMERS_OFFLINE="1", TOKENIZERS_PARALLELISM="false")
import torch
from transformers import AutoModel, AutoModelForSequenceClassification, AutoTokenizer

def choose_device():
    if preference != "cpu":
        for name, backend in (("cuda", torch.cuda), ("mps", torch.backends.mps)):
            try:
                if backend.is_available():
                    # Driver visibility alone does not prove kernels run on this device.
                    a = torch.ones((2, 2), device=name)
                    if (a @ a).sum().item() == 8:
                        return name
            except RuntimeError:
                continue
    return "cpu"


device = choose_device()
if device == "cpu":
    torch.set_num_threads(min(8, torch.get_num_threads()))
dtype = torch.float16 if device == "cuda" else torch.float32
devices = {}


def load(name, factory):
    directory = models / name
    tok = AutoTokenizer.from_pretrained(directory, local_files_only=True)
    model = factory.from_pretrained(directory, local_files_only=True, use_safetensors=True,
                                    dtype=dtype).to(device).eval()
    return tok, model


encoder = "multilingual-e5-small"
tokenizer, model = load(encoder, AutoModel)
cross_tokenizer, cross = load("bge-reranker-base", AutoModelForSequenceClassification)
signature = [(p.name, p.stat().st_size, p.stat().st_mtime_ns)
             for p in sorted((models / encoder).iterdir()) if p.is_file()]
prefix = repr(("e5-mean-v1", signature, str(dtype))).encode()
db = sqlite3.connect(":memory:" if "--probe" in sys.argv else root / "vectors.sqlite")
db.execute("CREATE TABLE IF NOT EXISTS vectors (id BLOB PRIMARY KEY, vec BLOB NOT NULL)")


def forward(name, net, inputs):
    inputs = inputs.to(device)
    result = net(**inputs)[0]
    devices[name] = [str(t.device) for t in (next(net.parameters()), inputs.input_ids, result)]
    return result


def embed(texts, role):
    inputs = tokenizer([role + ": " + t for t in texts], padding=True, truncation=True,
                       max_length=512, return_tensors="pt")
    states = forward("embedding", model, inputs).float()
    states.masked_fill_(~inputs.attention_mask[..., None].bool(), 0)
    return torch.nn.functional.normalize(states.sum(1), dim=1)


def passages(texts):
    keys = [hashlib.sha256(prefix + t.encode()).digest() for t in texts]
    vectors = {}
    for i in range(0, len(keys), 500):
        batch = keys[i:i+500]
        sql = "SELECT id,vec FROM vectors WHERE id IN (" + ",".join("?" * len(batch)) + ")"
        vectors.update(db.execute(sql, batch))
    missing = {k: t for k, t in zip(keys, texts) if k not in vectors}
    order = sorted(missing, key=lambda k: len(missing[k]))
    for i in range(0, len(order), 24):
        batch = order[i:i+24]
        rows = embed([missing[k] for k in batch], "passage").cpu().numpy()
        fresh = [(k, row.tobytes()) for k, row in zip(batch, rows)]
        with db:
            db.executemany("INSERT OR REPLACE INTO vectors VALUES (?,?)", fresh)
        vectors.update(fresh)
    data = bytearray(b"".join(vectors[k] for k in keys))
    return torch.frombuffer(data, dtype=torch.float32).view(len(keys), -1).to(device), len(order)


# Keep only the last scoped corpus in GPU memory. A new snapshot gets a new ID.
active = None


@torch.inference_mode()
def search(query, corpus, lexical, texts=None):
    global active
    start = time.monotonic()
    if texts is None:
        if active is None or active[0] != corpus:
            raise ValueError("Unknown corpus")
        _, texts, vectors = active
        new = 0
    else:
        vectors, new = passages(texts)
        active = corpus, texts, vectors
    scores = (vectors @ embed([query], "query")[0]).tolist()
    dense = sorted(range(len(texts)), key=scores.__getitem__, reverse=True)
    fusion = {}
    for ranking in (dense, lexical):
        for rank, idx in enumerate(ranking[:48], 1):
            fusion[idx] = fusion.get(idx, 0) + 1 / (20 + rank)
    pool = sorted(fusion, key=fusion.__getitem__, reverse=True)[:24]
    # Retain leading single-channel candidates even if both lists disagree.
    pool = list(dict.fromkeys(pool + dense[:6] + lexical[:3]))
    pairs = [(query, texts[i]) for i in pool]
    inputs = cross_tokenizer(pairs, padding=True, truncation=True, max_length=512, return_tensors="pt")
    relevance = forward("reranker", cross, inputs).flatten().float().sigmoid().tolist()
    ranked = sorted(((i, prob, scores[i]) for i, prob in zip(pool, relevance)),
                    key=lambda hit: -hit[1])
    return dict(ranked=ranked, stats=dict(devices=devices, new=new, passages=len(texts),
                candidates=len(pool), ms=round((time.monotonic()-start)*1000, 2),
                gpu=torch.cuda.get_device_name() if device == "cuda" else
                ("Apple Metal" if device == "mps" else None),
                peakMiB=round(torch.cuda.max_memory_allocated()/1048576) if device == "cuda" else 0))


for line in sys.stdin.buffer:
    try:
        print(json.dumps(search(**json.loads(line)), allow_nan=False), flush=True)
    except Exception as exc:
        print(json.dumps({"error": type(exc).__name__}), flush=True)
