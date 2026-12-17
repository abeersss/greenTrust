#!/usr/bin/env python3
"""Official CyberAbeer voiceover (approved by Dr. Abeer, 17 Dec 2026).

Voice: Kokoro TTS, voice "af_heart" (American English, female), speed 1.0.
Do not change the voice, speed or watermark without Dr. Abeer's approval.

Usage:
  python3 voiceover.py lines.json out.wav [--duration 32.8]
  python3 voiceover.py lines.json out.wav --video in.mp4 --out reel.mp4

lines.json: [{"start": 0.15, "end": 5.4, "text": "An email from your own domain asks you to pay."}, ...]
Each line starts at "start" (seconds). If it is longer than end-start, speed rises
in 0.05 steps up to 1.35; past that, shorten the line instead.
With --video: replaces the video's audio with the voiceover (loudness -15 LUFS) and
burns the fixed cyberabeer.com watermark at the bottom centre for the whole reel.
"""
import argparse, json, os, subprocess, sys
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

VOICE, LANG, SR = "af_heart", "en-us", 24000
DIR = os.environ.get("KOKORO_DIR", os.path.expanduser("~/.cache/cyberabeer-voice"))
FONT = "/usr/share/fonts/opentype/inter/Inter-SemiBold.otf"
WATERMARK = (f"drawtext=fontfile={FONT}:text='cyberabeer.com':fontsize=40:fontcolor=white:"
             "box=1:boxcolor=0x0F2433@0.80:boxborderw=18|28:x=(w-tw)/2:y=h-150")

def probe_duration(path):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                          "-of", "csv=p=0", path]).decode().strip())

def main():
    p = argparse.ArgumentParser()
    p.add_argument("lines"); p.add_argument("wav")
    p.add_argument("--duration", type=float); p.add_argument("--video"); p.add_argument("--out")
    a = p.parse_args()
    lines = json.load(open(a.lines))
    dur = a.duration or (probe_duration(a.video) if a.video else max(l["end"] for l in lines) + 0.5)
    k = Kokoro(os.path.join(DIR, "kokoro-v1.0.onnx"), os.path.join(DIR, "voices-v1.0.bin"))
    out = np.zeros(int(dur * SR), dtype=np.float32)
    for l in lines:
        speed, room = 1.0, l["end"] - l["start"]
        while True:
            audio, sr = k.create(l["text"], voice=VOICE, speed=speed, lang=LANG)
            if len(audio) / sr <= room or speed >= 1.35: break
            speed = round(speed + 0.05, 2)
        flag = "  TOO LONG, shorten" if len(audio) / sr > room else ""
        print(f"{l['start']:6.2f}s  {len(audio)/sr:4.2f}/{room:4.2f}s  speed {speed:.2f}  {l['text']}{flag}")
        i = int(l["start"] * SR); audio = audio[: len(out) - i]; out[i:i + len(audio)] += audio
    sf.write(a.wav, out, SR)
    if a.video:
        if not a.out: sys.exit("--out is required with --video")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a.video, "-i", a.wav, "-filter_complex",
            f"[0:v]{WATERMARK}[v];[1:a]loudnorm=I=-15:TP=-1.5,aresample=48000[a]",
            "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", "19", "-preset", "medium",
            "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart",
            "-shortest", a.out], check=True)
        print("wrote", a.out)

if __name__ == "__main__":
    main()
