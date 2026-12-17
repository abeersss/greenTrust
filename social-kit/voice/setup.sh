#!/usr/bin/env bash
# Installs the official CyberAbeer voice (Kokoro TTS, voice af_heart) in a fresh container.
# Model files come from GitHub releases (allowed host). Run once per container.
set -euo pipefail
DIR="${KOKORO_DIR:-$HOME/.cache/cyberabeer-voice}"
mkdir -p "$DIR"
pip install -q kokoro-onnx soundfile
BASE=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
[ -s "$DIR/kokoro-v1.0.onnx" ] || curl -sSLo "$DIR/kokoro-v1.0.onnx" "$BASE/kokoro-v1.0.onnx"
[ -s "$DIR/voices-v1.0.bin" ]  || curl -sSLo "$DIR/voices-v1.0.bin"  "$BASE/voices-v1.0.bin"
echo "Voice ready in $DIR"
