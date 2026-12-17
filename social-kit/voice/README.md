# Official CyberAbeer voice (approved 17 Dec 2026)

Dr. Abeer approved this voice as **her official voice** for every video from 17 Dec 2026 on.
Reference: the DMARC reel v3 (`design-system/public/media/social/2026-12-16-cyber-day-dmarc-v3/reel.mp4`)
and `reference-sample.mp3` in this folder.

| Setting | Value (do not change without Dr. Abeer's approval) |
|---|---|
| Engine | Kokoro TTS (kokoro-onnx, model v1.0, Apache-2.0, commercial use allowed) |
| Voice | `af_heart`: American English, female |
| Speed | 1.0 (the script may raise it to 1.35 at most to fit a scene; past that, shorten the line) |
| Loudness | -15 LUFS, true peak -1.5 dB |
| Watermark | `cyberabeer.com`, white Inter SemiBold 40 px on a dark navy pill (#0F2433, 80%), bottom centre, 150 px from the bottom, visible for the whole video |
| Music | none unless the brief asks for it |

## Rules

- Every video voiceover in English uses this voice. No other TTS voice, no voice clone, no stock voice.
- Arabic voiceovers: this voice speaks English only. Until Dr. Abeer approves an Arabic voice, Arabic videos use her own recorded voice or captions only. Ask her before using any Arabic TTS.
- Every video, with or without voice, carries the `cyberabeer.com` watermark above.
- Keep Arabic subtitles on English reels, as before.

## How to use

    bash social-kit/voice/setup.sh                  # once per container (downloads the model from GitHub releases)
    # write lines.json: one entry per scene, start/end in seconds (see example-dmarc.json)
    python3 social-kit/voice/voiceover.py lines.json voice.wav --video silent-or-old.mp4 --out reel.mp4

The script prints each line's length against its scene. A line marked `TOO LONG` must be shortened.
Find scene times with:

    ffmpeg -i video.mp4 -vf "select='gt(scene,0.05)',showinfo" -f null - 2>&1 | grep -oE "pts_time:[0-9.]+"

Then check the result by ear and look at a few frames before publishing.
