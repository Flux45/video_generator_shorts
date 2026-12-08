import json
import math
import subprocess
import wave
from pathlib import Path
import numpy as np

# Builds a 120s stereo narration + procedural SFX + warm ambient pad WAV locally (0 AI credits).

SR = 44100
CLIPS_DIR = Path(r"C:\Users\Lenovo\.gemini\antigravity\brain\ebc94890-e05d-4be1-9231-94b67403e6b0\scratch\audio_clips")
OUT_WAV = Path("audio_mix.wav")

shots_raw = subprocess.check_output(
    ["node", "-e", "import('./src/storyData.js').then(m => console.log(JSON.stringify({shots:m.SHOTS, dur:m.TOTAL_DURATION})))"],
    text=True,
)
data = json.loads(shots_raw)
shots = data["shots"]
total_dur = float(data["dur"])
total_samples = int(total_dur * SR)

mix = np.zeros((total_samples, 2), dtype=np.float32)

# 1. Warm subtle ambient pad bed (-26 dB)
t = np.arange(total_samples, dtype=np.float32) / SR
pad = (
    0.45 * np.sin(2 * np.pi * 65.41 * t) +   # C2
    0.30 * np.sin(2 * np.pi * 98.00 * t) +   # G2
    0.20 * np.sin(2 * np.pi * 146.83 * t) +  # D3
    0.12 * np.sin(2 * np.pi * 196.00 * t)    # G3
)
# Slow breathing envelope
pad *= 0.035 * (0.75 + 0.25 * np.sin(2 * np.pi * 0.08 * t))
# Fade in/out
fade_n = int(1.5 * SR)
pad[:fade_n] *= np.linspace(0, 1, fade_n)
pad[-fade_n:] *= np.linspace(1, 0, fade_n)
mix[:, 0] += pad
mix[:, 1] += pad

def read_wav_mono(path: Path) -> np.ndarray:
    with wave.open(str(path), "rb") as wf:
        ch = wf.getnchannels()
        sw = wf.getsampwidth()
        fr = wf.getframerate()
        raw = wf.readframes(wf.getnframes())
    if sw != 2:
        raise ValueError(f"Expected 16-bit PCM in {path}")
    arr = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    if ch > 1:
        arr = arr.reshape(-1, ch).mean(axis=1)
    if fr != SR:
        # Resample via ffmpeg to 44.1kHz mono
        tmp = path.with_suffix(".44k.wav")
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(path), "-ar", str(SR), "-ac", "1", str(tmp)], check=True)
        return read_wav_mono(tmp)
    return arr

def add_sfx(sfx_type: str, start_sec: float):
    idx0 = int(start_sec * SR)
    if sfx_type in ("ding", "chime"):
        dur = 0.48
        n = int(dur * SR)
        tt = np.arange(n, dtype=np.float32) / SR
        f1 = 784.0 if sfx_type == "ding" else 587.33
        f2 = 1174.66 if sfx_type == "ding" else 880.0
        sig = (0.6 * np.sin(2 * np.pi * f1 * tt) + 0.4 * np.sin(2 * np.pi * f2 * tt)) * np.exp(-tt * 7.5) * 0.14
    elif sfx_type == "pop":
        dur = 0.14
        n = int(dur * SR)
        tt = np.arange(n, dtype=np.float32) / SR
        freq = 440.0 * np.exp(-tt * 14.0) + 120.0
        phase = 2 * np.pi * np.cumsum(freq) / SR
        sig = np.sin(phase) * np.exp(-tt * 22.0) * 0.16
    else:  # whoosh
        dur = 0.28
        n = int(dur * SR)
        tt = np.arange(n, dtype=np.float32) / SR
        rng = np.random.default_rng(int(start_sec * 100) + 7)
        noise = rng.normal(0, 1, n).astype(np.float32)
        # Smooth bandpass feel via moving average difference
        smooth = np.convolve(noise, np.ones(24, dtype=np.float32) / 24.0, mode="same")
        env = np.sin(np.pi * tt / dur) ** 1.6
        sig = smooth * env * 0.14
    end_idx = min(total_samples, idx0 + len(sig))
    if end_idx > idx0:
        seg = sig[: end_idx - idx0]
        mix[idx0:end_idx, 0] += seg
        mix[idx0:end_idx, 1] += seg

# 2. Place each shot's narration (fitted cleanly inside its window) + transition SFX
for s in shots:
    wav_path = CLIPS_DIR / f"shot_{s['id']:02d}.wav"
    window = float(s["end"]) - float(s["start"]) - 0.22
    dur_raw = float(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(wav_path)],
        text=True
    ).strip())

    target_wav = CLIPS_DIR / f"shot_{s['id']:02d}_fit.wav"
    if dur_raw > window and window > 1.0:
        tempo = min(1.45, dur_raw / window)
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-i", str(wav_path), "-filter:a", f"atempo={tempo:.3f}", "-ar", str(SR), "-ac", "1", str(target_wav)],
            check=True
        )
    else:
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-i", str(wav_path), "-ar", str(SR), "-ac", "1", str(target_wav)],
            check=True
        )

    voice = read_wav_mono(target_wav)
    # Normalize voice level cleanly
    peak = np.max(np.abs(voice)) or 1.0
    voice = (voice / peak) * 0.72
    idx0 = int((float(s["start"]) + 0.08) * SR)
    end_idx = min(total_samples, idx0 + len(voice))
    if end_idx > idx0:
        seg = voice[: end_idx - idx0]
        mix[idx0:end_idx, 0] += seg
        mix[idx0:end_idx, 1] += seg

    if s.get("sfx"):
        add_sfx(s["sfx"], float(s["start"]))

# Soft clip limiter and save 16-bit PCM WAV
mix = np.tanh(mix * 1.1) * 0.92
pcm = (np.clip(mix, -1.0, 1.0) * 32767.0).astype(np.int16)
with wave.open(str(OUT_WAV), "wb") as wf:
    wf.setnchannels(2)
    wf.setsampwidth(2)
    wf.setframerate(SR)
    wf.writeframes(pcm.tobytes())

print(f"Built {OUT_WAV} ({total_dur}s, {SR}Hz stereo)")
