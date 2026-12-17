"""Fit the Denkmal busts from credited archival photographs.

Run with MediaPipe, Pillow, NumPy and SciPy installed. The argument directory
contains the canonical face OBJ and Face Landmarker task with the hashes below.
"""
import argparse
import hashlib
import json
from pathlib import Path

import mediapipe as mp
import numpy as np
from PIL import Image, ImageOps
from scipy.ndimage import gaussian_filter, map_coordinates

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / "assets/models/denkmal"
PHOTOS = ROOT / "assets/memorial-portraits"
MODEL_HASHES = {
    "canonical_face_model.obj": "8bac80443397e113f41a8b565ea72c59390bc031d9defab289dba7bc0c54e618",
    "face_landmarker.task": "64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff",
}
SOURCES = {
    "goppel": (PHOTOS / "goppel.jpg", (240, 150, 560, 535)),
    "roeder": (PHOTOS / "roeder.jpg", None),
    "lemke": (DEST / "references/lemke-1967.jpg", (163, 381, 646, 1030)),
    "bartram": (PHOTOS / "bartram.jpg", (72, 22, 511, 540)),
    "filbinger": (DEST / "references/filbinger-1976.jpg", (0, 0, 785, 616)),
    "carstens": (DEST / "references/carstens-1978.jpg", None),
}


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def normalize_head(points):
    points = points.copy()
    points *= 0.68 / (points[10, 2] - points[152, 2])
    points[:, 0] -= (points[234, 0] + points[454, 0]) / 2
    points[:, 1] -= (points[234, 1] + points[454, 1]) / 2
    points[:, 2] -= points[152, 2]
    return points


def fit_portrait(detector, source, crop, canonical, mirrors, *, sample_tones=True):
    photo = ImageOps.exif_transpose(Image.open(source)).convert("RGB")
    if crop:
        photo = photo.crop(crop)
    if min(photo.size) < 640:
        photo = photo.resize(tuple(round(d * 640 / min(photo.size)) for d in photo.size), Image.Resampling.LANCZOS)
    pixels = np.asarray(photo)
    result = detector.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=pixels))
    if len(result.face_landmarks) != 1:
        raise RuntimeError(f"Expected one face in {source}")
    lm = np.array([(p.x, p.y, p.z) for p in result.face_landmarks[0]])[:468]
    x, y = lm[:, 0] * photo.width, lm[:, 1] * photo.height
    observed = np.column_stack((x, lm[:, 2] * photo.width, -y))
    observed -= observed.mean(axis=0)
    u, _, vh = np.linalg.svd(observed.T @ (canonical - canonical.mean(axis=0)))
    correction = np.diag((1, 1, np.linalg.det(u @ vh)))
    rotation = u @ correction @ vh
    points = normalize_head(observed @ rotation)
    oblique = abs(float(rotation[0, 1]))
    symmetric = points[mirrors] * [-1, 1, 1]
    points = points * (0.90 - 0.19 * oblique) + symmetric * (0.10 + 0.19 * oblique)
    regularization = 0.12 + 0.20 * oblique
    points[:, 1] = (1 - regularization) * points[:, 1] + regularization * normalize_head(canonical)[:, 1]

    tone = np.full(len(points), .65)
    if sample_tones:
        gray = np.asarray(photo.convert("L"), dtype=float) / 255
        face_height = np.linalg.norm([x[10] - x[152], y[10] - y[152]])
        blurred = gaussian_filter(gray, face_height * 0.055)
        detail = gray - blurred
        local = map_coordinates(detail, [y, x], order=1, mode="nearest")
        broad = map_coordinates(blurred, [y, x], order=1, mode="nearest")
        tone = np.clip(0.65 + 1.65 * local + 0.23 * (broad - np.median(broad)), .21, .94)
        tone = (0.87 - 0.26 * oblique) * tone + (0.13 + 0.26 * oblique) * tone[mirrors]
    return {
        "photo": source.relative_to(ROOT).as_posix() if sample_tones else "Saarland Landtag archives, Reinert portrait",
        "photoSha256": digest(source),
        "crop": crop,
        "vertices": points.round(5).tolist(),
        "tone": tone.round(4).tolist(),
        **({"photoXY": lm[:, :2].round(6).tolist()} if sample_tones else {}),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("models", type=Path)
    parser.add_argument("--reinert-reference", type=Path, required=True)
    args = parser.parse_args()
    for file, sha256 in MODEL_HASHES.items():
        if digest(args.models / file) != sha256:
            raise RuntimeError(f"Unexpected model checksum: {file}")
    obj = (args.models / "canonical_face_model.obj").read_text(encoding="utf-8")
    canonical = np.array([(x, -z, y) for x, y, z in
                          (map(float, line.split()[1:4]) for line in obj.splitlines() if line.startswith("v "))])
    mirrored = canonical * [-1, 1, 1]
    mirrors = np.argmin(np.sum((canonical[None, :, :] - mirrored[:, None, :]) ** 2, axis=2), axis=1)
    options = mp.tasks.vision.FaceLandmarkerOptions(
        base_options=mp.tasks.BaseOptions(model_asset_path=str(args.models / "face_landmarker.task")),
        running_mode=mp.tasks.vision.RunningMode.IMAGE,
        num_faces=1,
        min_face_detection_confidence=0.25,
    )
    with mp.tasks.vision.FaceLandmarker.create_from_options(options) as detector:
        portraits = {identity: fit_portrait(detector, source, crop, canonical, mirrors)
                     for identity, (source, crop) in SOURCES.items()}
        portraits["reinert"] = fit_portrait(
            detector, args.reinert_reference, None, canonical, mirrors, sample_tones=False
        )
    (DEST / "portrait-fits.json").write_text(json.dumps({
        "mediapipeVersion": mp.__version__,
        "method": "Similarity aligned archival landmarks, regularized monocular depth and vertex tones",
        "portraits": portraits,
    }, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
