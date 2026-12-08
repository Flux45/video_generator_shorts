import asyncio
import json
import re
import subprocess
import wave
from pathlib import Path
import numpy as np
import edge_tts

# Generates natural-paced, deep meditative Hindi narration (hi-IN-MadhurNeural)
# and auto-calibrates shot start/end timings in src/storyData.js so ZERO speedup (atempo) is ever needed.

VOICE = "hi-IN-MadhurNeural"
RATE = "-6%"
PITCH = "-4Hz"
SR = 44100
CLIPS_DIR = Path(r"C:\Users\Lenovo\.gemini\antigravity\brain\ebc94890-e05d-4be1-9231-94b67403e6b0\scratch\hindi_clips")
CLIPS_DIR.mkdir(parents=True, exist_ok=True)
OUT_WAV = Path("audio_mix_hindi.wav")
STORY_JS = Path("src/storyData.js")

shots_raw = subprocess.check_output(
    ["node", "-e", "import('./src/storyData.js').then(m => console.log(JSON.stringify(m.SHOTS)))"],
    text=True,
    encoding="utf-8",
)
shots = json.loads(shots_raw)


async def synth_all():
    for s in shots:
        mp3_path = CLIPS_DIR / f"shot_{s['id']:02d}.mp3"
        wav_path = CLIPS_DIR / f"shot_{s['id']:02d}.wav"
        comm = edge_tts.Communicate(s["narration"], VOICE, rate=RATE, pitch=PITCH)
        await comm.save(str(mp3_path))
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-i", str(mp3_path), "-ar", str(SR), "-ac", "1", str(wav_path)],
            check=True,
        )
        dur = float(
            subprocess.check_output(
                ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(wav_path)],
                text=True,
            ).strip()
        )
        s["audio_dur"] = dur
        print(f"  Shot {s['id']:02d}: natural_dur={dur:.2f}s", flush=True)


asyncio.run(synth_all())

# Calibrate natural shot start/end timings with 0.85s calm pause per shot
cursor = 0.0
for s in shots:
    s["start"] = round(cursor, 2)
    cursor += round(s["audio_dur"] + 0.85, 2)
    s["end"] = round(cursor, 2)

total_dur = round(cursor, 2)
print(f"Total calibrated duration: {total_dur:.2f}s ({total_dur/60:.2f} min)", flush=True)

# Update start/end inside src/storyData.js so visuals & captions match exact voice timings
src_text = STORY_JS.read_text(encoding="utf-8")
for s in shots:
    pattern = rf"(id:\s*{s['id']},\s*\n\s*start:\s*)[0-9.]+(,\s*\n\s*end:\s*)[0-9.]+(,)"
    repl = rf"\g<1>{s['start']}\g<2>{s['end']}\g<3>"
    src_text, n = re.subn(pattern, repl, src_text, count=1)
    if n != 1:
        raise RuntimeError(f"Failed to update timing for shot {s['id']}")
STORY_JS.write_text(src_text, encoding="utf-8")
print("Updated src/storyData.js shot timings cleanly.", flush=True)

# Mix narration + warm meditative drone bed + gentle SFX
total_samples = int(total_dur * SR)
mix = np.zeros((total_samples, 2), dtype=np.float32)

t = np.arange(total_samples, dtype=np.float32) / SR
pad = (
    0.45 * np.sin(2 * np.pi * 65.41 * t) +   # C2 deep tanpura tonic
    0.30 * np.sin(2 * np.pi * 98.00 * t) +   # G2 fifth
    0.22 * np.sin(2 * np.pi * 130.81 * t) +  # C3 octave
    0.10 * np.sin(2 * np.pi * 196.00 * t)    # G3 shimmer
)
pad *= 0.032 * (0.78 + 0.22 * np.sin(2 * np.pi * 0.07 * t))
fade_n = int(2.0 * SR)
pad[:fade_n] *= np.linspace(0, 1, fade_n)
pad[-fade_n:] *= np.linspace(1, 0, fade_n)
mix[:, 0] += pad
mix[:, 1] += pad


def read_wav_mono(path: Path) -> np.ndarray:
    with wave.open(str(path), "rb") as wf:
        raw = wf.readframes(wf.getnframes())
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0


def add_sfx(sfx_type: str, start_sec: float):
    idx0 = int(start_sec * SR)
    if sfx_type in ("ding", "chime"):
        dur = 0.55
        n = int(dur * SR)
        tt = np.arange(n, dtype=np.float32) / SR
        f1 = 659.25 if sfx_type == "ding" else 523.25
        f2 = 987.77 if sfx_type == "ding" else 783.99
        sig = (0.6 * np.sin(2 * np.pi * f1 * tt) + 0.4 * np.sin(2 * np.pi * f2 * tt)) * np.exp(-tt * 6.5) * 0.12
    elif sfx_type == "pop":
        dur = 0.14
        n = int(dur * SR)
        tt = np.arange(n, dtype=np.float32) / SR
        freq = 420.0 * np.exp(-tt * 14.0) + 120.0
        sig = np.sin(2 * np.pi * np.cumsum(freq) / SR) * np.exp(-tt * 22.0) * 0.14
    else:
        dur = 0.28
        n = int(dur * SR)
        tt = np.arange(n, dtype=np.float32) / SR
        rng = np.random.default_rng(int(start_sec * 100) + 7)
        noise = rng.normal(0, 1, n).astype(np.float32)
        smooth = np.convolve(noise, np.ones(24, dtype=np.float32) / 24.0, mode="same")
        sig = smooth * (np.sin(np.pi * tt / dur) ** 1.6) * 0.11
    end_idx = min(total_samples, idx0 + len(sig))
    if end_idx > idx0:
        seg = sig[: end_idx - idx0]
        mix[idx0:end_idx, 0] += seg
        mix[idx0:end_idx, 1] += seg


for s in shots:
    voice = read_wav_mono(CLIPS_DIR / f"shot_{s['id']:02d}.wav")
    peak = np.max(np.abs(voice)) or 1.0
    voice = (voice / peak) * 0.78
    idx0 = int((float(s["start"]) + 0.25) * SR)
    end_idx = min(total_samples, idx0 + len(voice))
    if end_idx > idx0:
        seg = voice[: end_idx - idx0]
        mix[idx0:end_idx, 0] += seg
        mix[idx0:end_idx, 1] += seg
    if s.get("sfx"):
        add_sfx(s["sfx"], float(s["start"]))

mix = np.tanh(mix * 1.08) * 0.92
pcm = (np.clip(mix, -1.0, 1.0) * 32767.0).astype(np.int16)
with wave.open(str(OUT_WAV), "wb") as wf:
    wf.setnchannels(2)
    wf.setsampwidth(2)
    wf.setframerate(SR)
    wf.writeframes(pcm.tobytes())

print(f"Built {OUT_WAV} ({total_dur}s, {SR}Hz stereo)", flush=True)
