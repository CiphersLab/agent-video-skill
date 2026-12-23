#!/usr/bin/env python3
"""Synthesise light underscore + UI foley, mix with edge-tts VO, master to -14 LUFS.
Usage: python3 lib/mix.py --dir demos/<skill> [--style editorial] [--energy 0.8]
Reads audio/timings.json + audio/scene*.wav (+ optional audio/sfx.json cues) -> audio/mix.wav
"""
import argparse, json, math, re, subprocess, wave
from pathlib import Path
import numpy as np

SR = 48000

STYLES = {
    "wellness":  dict(root=110.0, chords=[[130.8,164.8,196.0],[110.0,146.8,174.6],[98.0,130.8,155.6],[130.8,164.8,196.0]], bpm=96, pad=0.05, drone=0.10, pluck=0.045, pulse=0.03, shimmer=0.012, air=0.03),
    "editorial": dict(root=98.0,  chords=[[146.8,185.0,220.0,261.6],[130.8,164.8,196.0,246.9],[110.0,138.6,164.8,220.0],[130.8,164.8,196.0,246.9]], bpm=104, pad=0.055, drone=0.05, pluck=0.055, pulse=0.035, shimmer=0.008, air=0.025),
    "deadpan":   dict(root=110.0, chords=[[110.0,164.8,196.0],[110.0,146.8,174.6],[98.0,146.8,185.0],[110.0,164.8,220.0]], bpm=112, pad=0.035, drone=0.04, pluck=0.06, pulse=0.04, shimmer=0.0, air=0.015),
    "tech":      dict(root=82.4,  chords=[[123.5,146.8,185.0],[110.0,138.6,164.8],[98.0,123.5,146.8],[123.5,155.6,185.0]], bpm=110, pad=0.045, drone=0.08, pluck=0.05, pulse=0.045, shimmer=0.01, air=0.02),
    "noir":      dict(root=73.4,  chords=[[110.0,130.8,146.8,164.8],[98.0,116.5,138.6,146.8],[87.3,110.0,130.8,138.6],[98.0,123.5,146.8,155.6]], bpm=72, pad=0.07, drone=0.13, pluck=0.03, pulse=0.045, shimmer=0.0, air=0.035),
    "whimsical": dict(root=130.8, chords=[[164.8,207.7,246.9],[146.8,185.0,220.0],[130.8,164.8,196.0],[146.8,185.0,220.0]], bpm=124, pad=0.03, drone=0.02, pluck=0.075, pulse=0.025, shimmer=0.012, air=0.03),
    "comic":     dict(root=98.0,  chords=[[130.8,164.8,196.0],[123.5,155.6,185.0],[110.0,138.6,164.8],[130.8,164.8,196.0]], bpm=128, pad=0.025, drone=0.03, pluck=0.075, pulse=0.055, shimmer=0.006, air=0.025),
    "chat":      dict(root=130.8, chords=[[164.8,207.7,246.9,329.6],[146.8,185.0,220.0,293.7],[130.8,164.8,196.0,261.6],[146.8,185.0,220.0,293.7]], bpm=118, pad=0.035, drone=0.035, pluck=0.06, pulse=0.04, shimmer=0.008, air=0.02),
    "blocky":    dict(root=98.0,  chords=[[130.8,164.8,196.0],[146.8,185.0,220.0],[130.8,164.8,196.0],[110.0,138.6,164.8]], bpm=122, pad=0.035, drone=0.04, pluck=0.065, pulse=0.05, shimmer=0.006, air=0.02),
    "story":     dict(root=110.0, chords=[[130.8,164.8,196.0,246.9],[110.0,138.6,164.8,220.0],[98.0,123.5,146.8,196.0],[110.0,130.8,164.8,220.0]], bpm=84, pad=0.065, drone=0.09, pluck=0.04, pulse=0.02, shimmer=0.01, air=0.04),
    "diagram":   dict(root=146.8, chords=[[196.0,246.9,293.7],[185.0,220.0,277.2],[164.8,207.7,246.9],[185.0,220.0,293.7]], bpm=100, pad=0.035, drone=0.03, pluck=0.06, pulse=0.03, shimmer=0.0, air=0.02),
    "mech":      dict(root=98.0,  chords=[[123.5,146.8,185.0],[110.0,138.6,164.8],[98.0,123.5,155.6],[110.0,138.6,185.0]], bpm=106, pad=0.045, drone=0.07, pluck=0.06, pulse=0.045, shimmer=0.008, air=0.02),
}

def tone(freq, dur, attack=0.005, decay=0.2, amp=1.0, harm=0.0):
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.sin(2*np.pi*freq*t) + harm * np.sin(4*np.pi*freq*t)
    return amp * s * np.minimum(t / max(attack, 1e-4), 1.0) * np.exp(-t / max(decay, 1e-4))

def mixsum(*arrs):
    m = max(len(a) for a in arrs); out = np.zeros(m)
    for a in arrs: out[:len(a)] += a
    return out

def sfx_make(kind, rng):
    if kind == "pop":
        n = int(0.14*SR); t = np.arange(n)/SR; f = 520 + 480*np.exp(-t/0.03)
        return np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-t/0.055) * 0.7
    if kind == "tick": return mixsum(tone(1250, 0.05, 0.001, 0.01, 0.5), tone(2400, 0.035, 0.001, 0.006, 0.25))
    if kind == "click": return tone(900, 0.04, 0.001, 0.008, 0.45)
    if kind == "ding": return mixsum(tone(880, 0.6, 0.004, 0.18, 0.5), tone(1320, 0.6, 0.004, 0.14, 0.28))
    if kind == "chime":
        out = np.zeros(int(1.1*SR))
        for i, f in enumerate([659.25, 830.6, 987.8]):
            s = tone(f, 0.8, 0.004, 0.24, 0.45); k = int(i*0.07*SR); out[k:k+len(s)] += s[:len(out)-k]
        return out * 0.75
    if kind == "thud": return mixsum(tone(90, 0.3, 0.004, 0.1, 0.8), tone(50, 0.4, 0.004, 0.16, 0.6))
    if kind == "boom":
        n = int(0.9*SR); t = np.arange(n)/SR; f = 48 + 65*np.exp(-t/0.05)
        return np.tanh((np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-t/0.28) + rng.standard_normal(n)*np.exp(-t/0.012)*0.3) * 1.5) * 0.8
    if kind == "whoosh":
        dur = 0.42; n = int(dur*SR); x = rng.standard_normal(n); y = np.zeros(n); low = band = 0.0
        for i in range(n):
            u = i / max(n-1, 1); fc = 350 * (5200/350) ** u; f = 2*math.sin(math.pi*fc/SR)
            high = x[i] - low - 0.8*band; band += f*high; low += f*band; y[i] = band
        y /= (np.max(np.abs(y)) + 1e-9)
        return 0.5 * y * (np.sin(np.pi * np.arange(n)/n) ** 1.4)
    if kind == "boing":
        n = int(0.32*SR); t = np.arange(n)/SR; f = 240 + 160*np.sin(2*np.pi*6*t) * np.exp(-t/0.12)
        return np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-t/0.11) * 0.6
    if kind == "stamp": return mixsum(tone(70, 0.3, 0.002, 0.08, 0.85), tone(180, 0.1, 0.001, 0.025, 0.5))
    if kind == "rise":
        dur = 0.42; n = int(dur*SR); t = np.arange(n)/SR
        return np.sin(2*np.pi*(180 + 620*t/dur)*t) * (t/dur)**2 * 0.32
    return tone(440, 0.1)

def build_bed(N, dur, style, energy, rng):
    st = STYLES.get(style, STYLES["editorial"])
    bed = np.zeros(N)
    T = np.arange(N) / SR
    # pad chords segmented by sections
    seg = 3.6
    nseg = int(math.ceil(dur / seg))
    for k in range(nseg):
        t0 = k * seg; t1 = min(dur, t0 + seg + 0.8)
        i0 = int(t0 * SR); i1 = min(N, int(t1 * SR))
        if i1 <= i0: continue
        tt = T[i0:i1]
        m = np.clip((tt - t0) / 0.5, 0, 1) * np.clip((t1 - tt) / 0.6, 0, 1)
        ch = st["chords"][k % len(st["chords"])]
        s = np.zeros(len(tt))
        for j, f in enumerate(ch):
            det = 1 + (j - 1.5) * 0.0012
            s += np.sin(2*np.pi*f*det*tt + j) + 0.25*np.sin(4*np.pi*f*det*tt + j*0.7)
        s *= 0.85 + 0.15*np.sin(2*np.pi*0.09*tt)
        bed[i0:i1] += s * m * st["pad"] * 0.55
    # drone
    if st["drone"] > 0:
        d = np.sin(2*np.pi*st["root"]*T) + 0.5*np.sin(2*np.pi*st["root"]*1.5*T + 0.4)
        env = np.clip(T / 1.2, 0, 1) * np.clip((dur - T) / 1.8, 0, 1)
        bed += d * env * st["drone"]
    # plucked arpeggio
    beat = 60.0 / st["bpm"] / 2.0
    k = 0; tt0 = 0.35
    notes = []
    for ch in st["chords"]:
        notes.extend([ch[0]*2, ch[1]*2, ch[2]*2, ch[1]*2, ch[0]*2, ch[-1]*2, ch[1]*2, ch[2]*2])
    while tt0 < dur - 0.4:
        ch = st["chords"][int(tt0 / seg) % len(st["chords"])]
        f = [ch[0]*2, ch[1]*2, ch[2]*2, ch[1]*2, ch[-1]*2, ch[0]*2, ch[2]*2, ch[1]*2][k % 8]
        s = tone(f, 0.26, 0.004, 0.075, st["pluck"] * (0.75 + 0.35 * (k % 4 == 0)))
        i0 = int(tt0 * SR); n = min(len(s), N - i0)
        if n > 0: bed[i0:i0+n] += s[:n]
        tt0 += beat; k += 1
    # pulse / kick
    if st["pulse"] > 0:
        b2 = 60.0 / st["bpm"]; tt0 = 0.0
        while tt0 < dur - 0.2:
            s = tone(58, 0.22, 0.003, 0.055, st["pulse"] * 2.2)
            nz = rng.standard_normal(int(0.02*SR)) * np.linspace(0.05, 0, int(0.02*SR)) * st["pulse"] * 2
            s[:len(nz)] += nz
            i0 = int(tt0 * SR); n = min(len(s), N - i0)
            if n > 0: bed[i0:i0+n] += s[:n]
            tt0 += b2 * 2 if st["bpm"] < 100 else b2
    # shimmer high sine pad
    if st["shimmer"] > 0:
        for j, f in enumerate([ch[-1]*4 for ch in st["chords"][:2]]):
            bed += np.sin(2*np.pi*f*T + 0.3*j) * (0.5 + 0.5*np.sin(2*np.pi*0.11*T + j)) * st["shimmer"] * np.clip(T/2,0,1) * np.clip((dur-T)/2,0,1)
    # air noise
    if st["air"] > 0:
        a = rng.standard_normal(N); k2 = 1600; sm = np.convolve(a, np.ones(k2)/k2, mode="same"); sm /= (np.max(np.abs(sm)) + 1e-9)
        bed += sm * st["air"] * energy * 0.6
    return bed * energy

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--dir", required=True)
    p.add_argument("--style", default="editorial")
    p.add_argument("--energy", type=float, default=1.0)
    p.add_argument("--sfx-scale", type=float, default=1.0)
    a = p.parse_args()
    root = Path(a.dir).resolve()
    aud = root / "audio"
    tl = json.loads((aud / "timings.json").read_text())
    dur = float(tl["duration"])
    N = int((dur + 0.3) * SR)
    rng = np.random.default_rng(11)
    # VO
    vo = np.zeros((N, 2), dtype=np.float32)
    for s in tl["scenes"]:
        wav = aud / Path(s["file"]).name
        with wave.open(str(wav), "rb") as w:
            sr = w.getframerate(); ch = w.getnchannels(); nf = w.getnframes()
            data = np.frombuffer(w.readframes(nf), dtype=np.int16).astype(np.float32) / 32768.0
            data = data.reshape(-1, ch)
            if ch == 1: data = np.repeat(data, 2, axis=1)
            if ch > 2: data = data[:, :2]
        i0 = int(s["start"] * SR); n = min(len(data), N - i0)
        vo[i0:i0+n] += data[:n]
    bed = build_bed(N, dur, a.style, a.energy, rng)
    # SFX bus: auto cues at scene boundaries + optional audio/sfx.json
    sfx = np.zeros((N, 2), dtype=np.float32)
    def place(sig, t, gain=1.0, pan=0.0):
        i0 = int(t * SR); n = min(len(sig), N - i0)
        if n <= 0: return
        l = gain * math.sqrt((1 - pan) / 2); r = gain * math.sqrt((1 + pan) / 2)
        sfx[i0:i0+n, 0] += sig[:n] * l; sfx[i0:i0+n, 1] += sig[:n] * r
    scene_sfx = ["pop", "whoosh", "tick", "pop"]
    for i, s in enumerate(tl["scenes"]):
        place(sfx_make(scene_sfx[i % len(scene_sfx)], rng), max(0.0, s["start"] - 0.05), 0.35 * a.sfx_scale, 0)
    cues_path = aud / "sfx.json"
    if cues_path.is_file():
        for c in json.loads(cues_path.read_text()):
            place(sfx_make(c.get("type", "pop"), rng), float(c["t"]), float(c.get("gain", 0.4)) * a.sfx_scale, float(c.get("pan", 0)))
    # ducking envelope from decimated VO energy
    env = np.abs(vo).max(axis=1)
    step = 240
    env_d = env[:N // step * step].reshape(-1, step).max(axis=1)
    ed = np.zeros(len(env_d)); c = 0.0
    ka = math.exp(-step / (0.04 * SR)); kr = math.exp(-step / (0.26 * SR))
    for i, v in enumerate(env_d):
        c = max(v, c * ka if v > c else c * kr); ed[i] = c
    duck = np.interp(np.arange(N), np.arange(len(ed)) * step, ed)
    duck = np.clip(duck / (np.percentile(ed, 95) + 1e-6), 0, 1)
    bed_st = np.stack([bed, bed], axis=1)
    mix = vo * 1.0 + bed_st * (1 - 0.44 * duck)[:, None] * 0.9 + sfx * (1 - 0.22 * duck)[:, None] * 0.9
    mix = np.tanh(mix / max(1.0, float(np.max(np.abs(mix))) * 0.98)) * 0.98
    pre = aud / "mix_pre.wav"; outwav = aud / "mix.wav"
    def write_wav(path, arr):
        arr = np.clip(arr, -1, 1)
        with wave.open(str(path), "wb") as w:
            w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
            w.writeframes((arr.astype(np.float32) * 32767).astype(np.int16).tobytes())
    write_wav(pre, mix)
    pr = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(pre), "-af", "loudnorm=I=-14:TP=-1.5:LRA=7:print_format=json", "-f", "null", "-"], capture_output=True, text=True)
    m = re.search(r"\{[^{}]+\}", pr.stderr, re.S); stats = json.loads(m.group(0))
    af = (f"loudnorm=I=-14:TP=-1.5:LRA=7:measured_I={stats['input_i']}:measured_TP={stats['input_tp']}:"
          f"measured_LRA={stats['input_lra']}:measured_thresh={stats['input_thresh']}:offset={stats['target_offset']}:linear=true")
    subprocess.check_call(["ffmpeg", "-y", "-v", "error", "-i", str(pre), "-af", af, "-ar", "48000", "-ac", "2", str(outwav)])
    try: pre.unlink()
    except OSError: pass
    print(f"[mix:{root.name}] style={a.style}  in={stats['input_i']} LUFS  -> {outwav}")

if __name__ == "__main__":
    main()
