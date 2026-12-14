import os
import shutil
import sys
from gradio_client import Client, handle_file

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF_DIR = os.path.join(BASE, "public", "references")
OUT_DIR = os.path.join(BASE, "public", "models")
os.makedirs(OUT_DIR, exist_ok=True)

imgs = [
    handle_file(os.path.join(REF_DIR, "vue1.jpg")),
    handle_file(os.path.join(REF_DIR, "vue2.jpg")),
    handle_file(os.path.join(REF_DIR, "vue3.jpg")),
]

print("Connecting to https://facebook-grog3d.hf.space ...", flush=True)
client = Client("facebook/grog3d")

print("Submitting 3 views to /reconstruct (default params: texture=True, cull=0, floaters=0, gravity=False)...", flush=True)
try:
    result = client.predict(
        files=imgs,
        video=None,
        frames=4,
        texture=True,
        chunks=1,
        cull=0,
        floaters=0,
        gravity=False,
        seed=0,
        api_name="/reconstruct",
    )
except Exception as e1:
    print(f"3-view textured failed ({e1}); retrying single primary view (vue1.jpg, texture=True)...", flush=True)
    result = client.predict(
        files=[imgs[0]],
        video=None,
        frames=4,
        texture=True,
        chunks=1,
        cull=0,
        floaters=0,
        gravity=False,
        seed=0,
        api_name="/reconstruct",
    )

print("Raw result:", repr(result), flush=True)

# Recursively extract any returned file paths (.glb, .ply, etc.)
found_files = []

def collect_paths(obj):
    if isinstance(obj, str) and os.path.exists(obj):
        found_files.append(obj)
    elif isinstance(obj, dict):
        if "path" in obj and isinstance(obj["path"], str) and os.path.exists(obj["path"]):
            found_files.append(obj["path"])
        for v in obj.values():
            collect_paths(v)
    elif isinstance(obj, (list, tuple)):
        for item in obj:
            collect_paths(item)

collect_paths(result)
print("Found files:", found_files, flush=True)

for idx, src in enumerate(found_files):
    ext = os.path.splitext(src)[1].lower()
    base_name = os.path.basename(src)
    dst_name = f"grog3d_{idx}_{base_name}"
    if ext == ".glb":
        dst_name = "etangs_grog3d_textured.glb"
    elif ext == ".ply" and "repaired" in base_name.lower():
        dst_name = "etangs_grog3d_repaired.ply"
    dst = os.path.join(OUT_DIR, dst_name)
    shutil.copy2(src, dst)
    print(f"Saved: {dst} ({os.path.getsize(dst):,} bytes)", flush=True)

print("DONE!", flush=True)
