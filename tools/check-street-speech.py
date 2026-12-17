"""Recheck complete street recordings and delivery speeds with local OpenAI Whisper."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]


def tokens(text):
    return re.findall(r"\w+", text.casefold())


def whole_word(text):
    return bool(re.fullmatch(r"rasenmord[.!?]*", text.strip(), re.I))


def inventory():
    script = """
    import {streetLines} from './tools/street-speech.mjs';
    globalThis.window={};
    await import('./For-AI/AUDIO-TEXT-LIBRARY.js');
    console.log(JSON.stringify(streetLines(window.GermanySimulatorAudioText)));
    """
    return json.loads(subprocess.check_output(["node", "--input-type=module", "-e", script], cwd=ROOT))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--positive", type=Path, required=True, help="Independent spoken Rasenmord")
    parser.add_argument("--negative", type=Path, required=True, help="Deliberately spelled letters")
    parser.add_argument("--checkpoint", type=Path, default=Path.home()/".cache/whisper/large-v3.pt")
    parser.add_argument("--output", type=Path, default=ROOT/"output/street-whisper.jsonl")
    parser.add_argument("--only", action="append", help="Clip ID for a partial diagnostic run")
    args = parser.parse_args()
    import numpy as np
    import torch
    import whisper
    if not args.checkpoint.is_file():
        parser.error("Provide a local multilingual Whisper checkpoint")
    lines = inventory()
    if args.only:
        lines = [r for r in lines if r["id"] in args.only]
        if len(lines) != len(set(args.only)):
            parser.error("Unknown clip ID")
    if not lines:
        parser.error("Empty street inventory")
    # Keep model weights local. Do not initialize a full float32 large-v3 model on a laptop GPU.
    model = whisper.load_model(str(args.checkpoint), device="cpu")
    if torch.cuda.is_available():
        model.half().cuda()
        for layer in model.modules():
            if isinstance(layer, torch.nn.LayerNorm):
                layer.float()
    review = json.loads((ROOT/"For-AI/STREET-SPEECH-REVIEW.json").read_text(encoding="utf-8"))
    args.output.parent.mkdir(parents=True, exist_ok=True)
    failures = []

    def listen(path, rate, key, reference, target=None):
        pcm = subprocess.check_output([
            "ffmpeg", "-loglevel", "error", "-i", str(path), "-af",
            f"aresample=48000,asetrate={round(48000*rate)},aresample=16000",
            "-ac", "1", "-f", "f32le", "pipe:1"])
        result = model.transcribe(np.frombuffer(pcm, dtype=np.float32).copy(), language="de",
                                  task="transcribe", temperature=0, condition_on_previous_text=False,
                                  fp16=model.device.type == "cuda", verbose=None)
        heard = result["text"].strip()
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        status = "pass" if heard and tokens(heard) == tokens(reference) else "review"
        if key == "spelled":
            status = "pass" if "rasenmord" not in heard.casefold() and len(re.findall(r"\b[a-z]\b", heard, re.I)) >= 5 else "review"
        elif whole_word(reference):
            status = "pass" if whole_word(heard) and len(pcm)/64000 <= 2 else "review"
        elif status == "review" and target:
            # One specific recorded disagreement, bound to the reviewed bytes, rate and exact reading.
            known = review["lines"].get(key, {})
            if (known.get("review") and known.get("listened") and known.get("text") == reference
                    and known.get("sha256") == digest and known.get(target) == heard
                    and (target == "originalAsr" or known.get("rate") == rate)):
                status = "reviewed"
        if status == "review":
            failures.append(key)
        row = dict(id=key, sha256=digest, model=args.checkpoint.stem, rate=rate,
                   text=reference, asr=heard, seconds=len(pcm)/64000, status=status)
        report.write(json.dumps(row, ensure_ascii=False)+"\n")
        report.flush()
        print(status, key, rate, heard, flush=True)

    with args.output.open("w", encoding="utf-8") as report:
        listen(args.positive, 1, "whole", "Rasenmord!")
        listen(args.negative, 1, "spelled", "Rasenmord!")
        for row in lines:
            path = ROOT/row["file"]
            listen(path, row["rate"], row["id"], row["text"], "asr")
            if row["rate"] != 1:
                listen(path, 1, row["id"], row["text"], "originalAsr")
    print("Partial" if args.only else "Full", "street audit", len(lines), "clips. Review:", failures)
    return int(bool(failures))


if __name__ == "__main__":
    sys.exit(main())
