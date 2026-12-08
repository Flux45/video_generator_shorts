import concurrent.futures
import shutil
import subprocess
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

# Renders the 2-minute 9:16 Three.js video locally using hardware-GPU Edge (fallback Chromium)
# across parallel worker processes + FFmpeg (0 AI credits, full 1080x1920 quality).
# Usage: python render_video.py [fps=30] [width=1080] [height=1920] [out=rishabhanatha_short.mp4] [workers=4]

FPS = int(sys.argv[1]) if len(sys.argv) > 1 else 30
WIDTH = int(sys.argv[2]) if len(sys.argv) > 2 else 1080
HEIGHT = int(sys.argv[3]) if len(sys.argv) > 3 else 1920
OUT_MP4 = sys.argv[4] if len(sys.argv) > 4 else "rishabhanatha_short_hindi.mp4"
WORKERS = int(sys.argv[5]) if len(sys.argv) > 5 else 4
AUDIO_WAV = Path("audio_mix_hindi.wav") if Path("audio_mix_hindi.wav").exists() else Path("audio_mix.wav")
FRAMES_DIR = Path("frames_export")


def render_chunk(args):
    worker_id, start_f, end_f, fps, width, height, frames_dir = args
    with sync_playwright() as p:
        launch_args = ["--enable-webgl", "--ignore-gpu-blocklist"]
        try:
            browser = p.chromium.launch(channel="msedge", headless=True, args=launch_args)
        except Exception:
            browser = p.chromium.launch(
                headless=True,
                args=["--use-gl=angle", "--use-angle=swiftshader", *launch_args]
            )
        page = browser.new_page(viewport={"width": width, "height": height})
        page.goto("http://127.0.0.1:5173/?clean=1&paused=1", wait_until="networkidle")
        page.wait_for_function("() => typeof window.renderAtTime === 'function'")

        for i in range(start_f, end_f):
            t = i / fps
            page.evaluate(f"window.renderAtTime({t:.4f})")
            page.screenshot(path=str(frames_dir / f"frame_{i:05d}.jpg"), type="jpeg", quality=94)
            if (i - start_f) % 150 == 0:
                print(f"  [worker {worker_id}] frame {i}/{end_f} ({t:.1f}s)", flush=True)

        browser.close()


def main():
    if FRAMES_DIR.exists():
        shutil.rmtree(FRAMES_DIR)
    FRAMES_DIR.mkdir(parents=True, exist_ok=True)

    # Probe duration once
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(channel="msedge", headless=True, args=["--enable-webgl", "--ignore-gpu-blocklist"])
        except Exception:
            b = p.chromium.launch(headless=True, args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl"])
        pg = b.new_page(viewport={"width": WIDTH, "height": HEIGHT})
        pg.goto("http://127.0.0.1:5173/?clean=1&paused=1", wait_until="networkidle")
        pg.wait_for_function("() => typeof window.renderAtTime === 'function'")
        duration = float(pg.evaluate("() => window.TOTAL_DURATION"))
        b.close()

    total_frames = int(duration * FPS)
    chunk = (total_frames + WORKERS - 1) // WORKERS
    tasks = []
    for w in range(WORKERS):
        s = w * chunk
        e = min(total_frames, (w + 1) * chunk)
        if s < e:
            tasks.append((w, s, e, FPS, WIDTH, HEIGHT, FRAMES_DIR))

    print(f"Rendering {total_frames} frames ({duration}s @ {FPS}fps, {WIDTH}x{HEIGHT}) with {len(tasks)} GPU workers...", flush=True)
    with concurrent.futures.ProcessPoolExecutor(max_workers=len(tasks)) as ex:
        list(ex.map(render_chunk, tasks))

    ffmpeg_cmd = [
        "ffmpeg", "-y",
        "-framerate", str(FPS),
        "-i", str(FRAMES_DIR / "frame_%05d.jpg"),
    ]
    if AUDIO_WAV.exists():
        ffmpeg_cmd += ["-i", str(AUDIO_WAV), "-c:a", "aac", "-b:a", "192k", "-shortest"]
    ffmpeg_cmd += [
        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "medium", "-crf", "16",
        "-movflags", "+faststart",
        OUT_MP4
    ]
    subprocess.run(ffmpeg_cmd, check=True)
    shutil.rmtree(FRAMES_DIR, ignore_errors=True)
    print(f"Done -> {OUT_MP4}", flush=True)


if __name__ == "__main__":
    main()
