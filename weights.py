from pathlib import Path
import shutil
import json
import hashlib
checks = json.loads(Path("hashes.json").read_text())
shutil.copytree('node_modules/@mediapipe/tasks-vision/wasm','public/wasm',dirs_exist_ok=True)
from urllib.request import urlretrieve

assets = {
    "models/parsing_parsenet.pth": "https://github.com/xinntao/facexlib/releases/download/v0.2.2/parsing_parsenet.pth",
    "public/face.task": "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
    "models/realesr-general-x4v3.pth": "https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.5.0/realesr-general-x4v3.pth",
    "models/GFPGANv1.4.pth": "https://github.com/TencentARC/GFPGAN/releases/download/v1.3.0/GFPGANv1.4.pth",
    "models/detection_Resnet50_Final.pth": "https://github.com/xinntao/facexlib/releases/download/v0.1.0/detection_Resnet50_Final.pth",
}
for name, url in assets.items():
    path = Path(name)
    path.parent.mkdir(exist_ok=True)
    if not path.exists():
        print(name, flush=True)
        temp = path.with_suffix(".part")
        urlretrieve(url, temp)
    else:
        temp = path
    with temp.open('rb') as f:
        if hashlib.file_digest(f, 'sha256').hexdigest() != checks[path.name]:
            raise ValueError(f"Checksum mismatch for {temp}. Move the file aside and run setup again.")
    if temp != path:
        temp.replace(path)


