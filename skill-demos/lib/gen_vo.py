#!/usr/bin/env python3
"""Generate edge-tts narration + word timings for a skill demo.

Usage: python3 lib/gen_vo.py --dir demos/<skill> [--voice en-US-AndrewNeural] [--rate +10%] [--target 60]
Reads demos/<skill>/script.json -> writes audio/scene*.wav, audio/timings.json
Auto-adjusts the edge-tts rate so speech ends ~3-4 s before the 60 s target.
"""
import argparse, asyncio, json, os, re, subprocess, sys
from pathlib import Path

try:
    import edge_tts
except Exception as e:
    raise SystemExit("edge-tts is required: pip install --user edge-tts  (" + str(e) + ")")

def rate_pct(r):
    m = re.match(r"^\s*([+-]?\d+)\s*%\s*$", str(r)); return int(m.group(1)) if m else 0

async def synth_scene(text, voice, rate, pitch, out_mp3, out_wav):
    words = []
    comm = edge_tts.Communicate(text, voice, rate=f"{rate:+d}%", pitch=pitch, boundary="WordBoundary")
    with open(out_mp3, "wb") as fh:
        async for chunk in comm.stream():
            if chunk["type"] == "audio":
                fh.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                words.append({"text": chunk["text"], "start": round(chunk["offset"] / 1e7, 4), "end": round((chunk["offset"] + chunk["duration"]) / 1e7, 4)})
    subprocess.check_call(["ffmpeg", "-y", "-v", "error", "-i", str(out_mp3), "-ar", "48000", "-ac", "2", str(out_wav)])
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(out_wav)]).decode().strip())
    return words, dur

async def build(demo_dir, voice, init_rate, pitch, target, gap, try_no):
    scenes_src = json.loads((demo_dir / "script.json").read_text())
    aud = demo_dir / "audio"; aud.mkdir(exist_ok=True)
    scenes = []
    rate = init_rate
    for attempt in range(6):
        cursor = 0.0; out_scenes = []
        for i, sc in enumerate(scenes_src["scenes"]):
            sid = re.sub(r"[^A-Za-z0-9_-]", "", sc["id"]) or f"s{i+1}"
            mp3 = aud / f"scene{i+1}_{sid}.mp3"; wav = aud / f"scene{i+1}_{sid}.wav"
            words, dur = await synth_scene(sc["text"], voice, rate, pitch, mp3, wav)
            try: mp3.unlink()
            except OSError: pass
            abs_words = [{"text": w["text"], "start": round(cursor + w["start"], 4), "end": round(cursor + w["start"] + (w["end"] - w["start"]), 4)} for w in words]
            speech_end = cursor + (words[-1]["end"] if words else dur)
            out_scenes.append({"id": sc["id"], "text": sc["text"], "file": os.path.relpath(wav, demo_dir),
                               "start": round(cursor, 4), "audio_dur": round(dur, 4), "speech_end": round(speech_end, 4), "words": abs_words})
            cursor += dur + gap
        last_end = out_scenes[-1]["speech_end"]
        hi = target - 1.1
        lo = target - 6.2
        print(f"[vo:{demo_dir.name}] rate {rate:+d}%  speech_end={last_end:.2f}s  (target window {lo:.1f}-{hi:.1f})")
        if last_end <= hi and last_end >= lo:
            break
        if last_end > hi:
            delta = max(2, int(round((last_end / hi - 1.0) * 100)) + 1)
            rate = min(40, rate + delta)
        else:
            delta = max(1, int(round((1.0 - last_end / (target - 4.5)) * 100)))
            rate = max(-12, rate - delta)
        if attempt == 5:
            print(f"[vo:{demo_dir.name}] warning: could not land inside window, using last={last_end:.2f}s")
    duration = target if last_end <= target - 0.7 else round(last_end + 0.9, 1)
    flat = [w for s in out_scenes for w in s["words"]]
    timings = {"title": scenes_src.get("title", demo_dir.name), "provider": "edge-tts", "voice": voice, "rate": f"{rate:+d}%",
               "pitch": pitch, "duration": duration, "fps": 30, "scenes": out_scenes, "words": flat,
               "total_audio": round(cursor, 4), "speech_end": round(last_end, 4)}
    (aud / "timings.json").write_text(json.dumps(timings, indent=2))
    print(f"[vo:{demo_dir.name}] wrote audio/timings.json  duration={duration}s  words={len(flat)}  speech_end={last_end:.2f}s")

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--dir", required=True)
    p.add_argument("--voice", default="en-US-AndrewNeural")
    p.add_argument("--rate", default="+10%")
    p.add_argument("--pitch", default="+0Hz")
    p.add_argument("--target", type=float, default=60.0)
    p.add_argument("--gap", type=float, default=0.16)
    a = p.parse_args()
    demo_dir = Path(a.dir).resolve()
    asyncio.run(build(demo_dir, a.voice, rate_pct(a.rate), a.pitch, a.target, a.gap, 0))

if __name__ == "__main__":
    main()
