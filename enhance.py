import os
from functools import lru_cache
from pathlib import Path

os.environ.setdefault("PYTORCH_ENABLE_MPS_FALLBACK", "1")
import cv2
import numpy as np
from PIL import Image, ImageFilter
import torch
from spandrel import ModelLoader
from facexlib.utils.face_restoration_helper import FaceRestoreHelper

DEVICE = torch.device("cuda" if torch.cuda.is_available() else
                      "mps" if torch.backends.mps.is_available() else "cpu")


@lru_cache(maxsize=1)
def models():
    root = Path("models")
    for weight in ["parsing_parsenet.pth", "detection_Resnet50_Final.pth"]:
        if not (root / weight).is_file():
            raise FileNotFoundError(weight)
    loader = ModelLoader()
    sr = loader.load_from_file(root / "realesr-general-x4v3.pth").eval().to(DEVICE)
    face = loader.load_from_file(root / "GFPGANv1.4.pth").eval().to(DEVICE)
    helper = FaceRestoreHelper(2, device=DEVICE, use_parse=True, model_rootpath=str(root))
    return sr, face, helper


def tensor(rgb):
    return torch.from_numpy(rgb.copy()).permute(2, 0, 1).unsqueeze(0).to(DEVICE).float() / 255


def array(t):
    return t[0].clamp(0, 1).mul(255).round().byte().permute(1, 2, 0).cpu().numpy()


def upscale(rgb, sr, tile=256, pad=32):
    h, w = rgb.shape[:2]
    result = np.empty((h * 2, w * 2, 3), dtype=np.uint8)
    for y in range(0, h, tile):
        for x in range(0, w, tile):
            top, left = max(0, y-pad), max(0, x-pad)
            src = rgb[top:y+tile+pad, left:x+tile+pad]
            big = array(sr(tensor(src)))
            resized = cv2.resize(big, (src.shape[1]*2, src.shape[0]*2), interpolation=cv2.INTER_AREA)
            i, j = 2*(y-top), 2*(x-left)
            result[2*y:2*(y+tile), 2*x:2*(x+tile)] = resized[i:i+2*tile, j:j+2*tile]
    return result


@torch.inference_mode()
def restore(clean, layer):
    sr, face, helper = models()
    rgb = np.asarray(Image.open(clean).convert("RGB"))
    large = upscale(rgb, sr)
    helper.clean_all()
    helper.read_image(cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR))
    helper.get_face_landmarks_5(resize=640, eye_dist_threshold=5)
    helper.align_warp_face()
    for crop in helper.cropped_faces:
        # Use the raw Spandrel module to preserve GFPGAN's signed output range.
        restored = face.model(tensor(crop[:, :, ::-1])*2-1, randomize_noise=False)[0]
        bgr = array((restored+1)/2)[:, :, ::-1].copy()
        helper.add_restored_face(cv2.addWeighted(crop, .5, bgr, .5, 0))
    if helper.cropped_faces:
        helper.get_inverse_affine(None)
        merged = helper.paste_faces_to_input_image(upsample_img=large[:, :, ::-1].copy())
        large = merged[:, :, ::-1]
    print(f"{DEVICE} · restored {len(helper.cropped_faces)} faces", flush=True)
    helper.clean_all()
    result = Image.fromarray(large).filter(ImageFilter.UnsharpMask(radius=1.25, percent=32, threshold=5))
    overlay = Image.open(layer).convert("RGBA").resize(result.size, Image.Resampling.BICUBIC)
    result.paste(overlay, mask=overlay.getchannel('A'))
    return result
