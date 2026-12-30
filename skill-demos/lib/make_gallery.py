#!/usr/bin/env python3
"""Rebuild demo poster thumbnails, out/manifest.json and out/gallery.html from demos/*."""
import glob, html, json, os, subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "out"
(OUT / "posters").mkdir(parents=True, exist_ok=True)
(OUT / "previews").mkdir(parents=True, exist_ok=True)

DESCS = {
 "zackd_films_explainer": ("9:16 · 60s", "Clean 3D PBR studio, macro push-ins, pop-in 1–3 word captions, tactile foley."),
 "vox_style_explainer": ("16:9 · 60s", "Editorial collage on paper texture, Vox-yellow highlighter swipes, animated chart, serif/sans hierarchy."),
 "cgp-grey-style": ("16:9 · 60s", "Deadpan flat-vector host with glasses, pull-down lecture screen, code cards & silly airport codes."),
 "3d-map-explainer": ("9:16 · 60s", "Satellite relief map of Nauru, cobalt blueprint desk, hand-lettered markers, stamps, telemetry."),
 "all_answers_science": ("9:16 · 60s", "Blueprint vector probability proof with live counters, naive-trap vs proof cards, 100-door grid."),
 "engineered_within_3d": ("9:16 · 60s", "Dark studio X-ray cutaway of a ballpoint pen: spring, cam & ball-tip mechanics with callouts."),
 "fern_3d_documentary": ("16:9 · 60s", "Noir ops-room diorama, HUD dossier, tactical map with transfer arcs, serif closing quote."),
 "minutephysics_explainer": ("16:9 · 60s", "Warm paper canvas, live marker doodles, fuses burning from both ends, 30+15=45 proof."),
 "paint_explainer": ("16:9 · 60s", "Crude MS-Paint comic listicle: meme heads, outlined callouts, 3 heists ruined by tiny mistakes."),
 "rick_clips_3d_explainer": ("9:16 · 60s", "Hand-painted Roman alley with ink contours, 2D comic characters, speech bubbles & night noise."),
 "roblox_style_3d": ("9:16 · 60s", "Blocky articulated 3D characters, rich-vs-poor split screen, lock-in twist, bright game-like palette."),
 "zelva_parallax_story": ("9:16 · 60s", "2.5D ink-wash parallax layers, stormy lighthouse, keeper fire, dawn resolution, book-like captions."),
 "chat_flow_explainer": ("9:16 · 60s", "NEW generic chat-UI style: lime brand-kit studio, floating phone mockup, live calendar & deposit flow, karaoke captions, Comment READY CTA."),
 "chapter_listicle_explainer": ("9:16 · 60s", "NEW lime-studio listicle: giant numbered badges, 2-line headlines, white card scenes with flat mascots, chip-boxed captions, 6-dot progress bar, Comment JOBS CTA."),
 "desktop_workflow_explainer": ("9:16 · 60s", "NEW dark navy SaaS walkthrough: tilted red NEVER stamp, 5-chip stepper, laptop window with maps, audits, role-play score, price calculator & proposal, inline boxed captions."),
 "flat_stage_story": ("9:16 · 60s", "NEW flat-vector sky-and-road story: drifting clouds, looping moving truck, pop-up comic cards (house, calendar, movers, 4-node map, quote), inline boxed captions, Comment MOVING CTA."),
}
POSTER_T = {"zackd_films_explainer": 7.0, "vox_style_explainer": 37.0, "cgp-grey-style": 15.0, "3d-map-explainer": 16.0, "all_answers_science": 33.0,
 "engineered_within_3d": 18.0, "fern_3d_documentary": 31.0, "minutephysics_explainer": 34.0, "paint_explainer": 22.0,
 "rick_clips_3d_explainer": 42.0, "roblox_style_3d": 33.0, "zelva_parallax_story": 44.0, "chat_flow_explainer": 30.5,
 "chapter_listicle_explainer": 23.0, "desktop_workflow_explainer": 27.0, "flat_stage_story": 34.5}
# Inline autoplay GIF previews (README-embeddable): per-skill clip start (5 s @ 10 fps).
PREVIEW_T = {
 "zackd_films_explainer": 23.5, "vox_style_explainer": 28.0, "cgp-grey-style": 34.5, "3d-map-explainer": 12.0,
 "all_answers_science": 28.2, "engineered_within_3d": 17.0, "fern_3d_documentary": 26.5, "minutephysics_explainer": 36.0,
 "paint_explainer": 33.0, "rick_clips_3d_explainer": 25.5, "roblox_style_3d": 28.2, "zelva_parallax_story": 24.5,
 "chat_flow_explainer": 25.5, "chapter_listicle_explainer": 21.0, "desktop_workflow_explainer": 26.0, "flat_stage_story": 40.2,
}
PREVIEW_SEC = 5

def build_preview(skill, mp4, gif):
    """5 s muted autoplay loop (GIF) for inline README/gallery embeds (kept ~0.1–1.2 MB)."""
    width = 480 if "16:9" in DESCS.get(skill, ("", ""))[0] else 360
    def render(fps, colors):
        vf = (f"fps={fps},scale={width}:-2:flags=lanczos,split[s0][s1];"
              f"[s0]palettegen=max_colors={colors}:stats_mode=diff[p];"
              f"[s1][p]paletteuse=dither=bayer:bayer_scale=3:diff_mode=rectangle")
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", str(PREVIEW_T.get(skill, 28.0)),
                        "-t", str(PREVIEW_SEC), "-i", str(mp4), "-vf", vf, "-loop", "0", str(gif)], check=True)
    render(10, 160)
    if gif.stat().st_size > 1_200_000:
        render(8, 96)

def main():
    manifest = []
    for d in sorted(glob.glob(str(ROOT / "demos/*/script.json"))):
        skill = Path(d).parent.name
        sc = json.loads(Path(d).read_text())
        tl = json.loads((Path(d).parent / "audio" / "timings.json").read_text())
        mp4 = OUT / f"{skill}-60s.mp4"
        poster = OUT / "posters" / f"{skill}.jpg"
        preview = OUT / "previews" / f"{skill}.gif"
        has_mp4 = mp4.is_file()
        if has_mp4:
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", str(POSTER_T.get(skill, 30)), "-i", str(mp4), "-frames:v", "1", "-q:v", "3", str(poster)], check=True)
            build_preview(skill, mp4, preview)
        fmt, desc = DESCS.get(skill, ("", ""))
        manifest.append({"skill": skill, "title": sc["title"], "format": fmt, "description": desc, "duration": tl["duration"],
                         "voice": tl["voice"], "video": f"{skill}-60s.mp4", "poster": f"posters/{skill}.jpg",
                         "preview": f"previews/{skill}.gif", "has_video": has_mp4,
                         "script": [{"id": s["id"], "text": s["text"]} for s in sc["scenes"]]})
    (OUT / "manifest.json").write_text(json.dumps(manifest, indent=2))
    cards = []
    for m in manifest:
        script_html = "".join(f'<p><span class="sid">{html.escape(s["id"])}</span> {html.escape(s["text"])}</p>' for s in m["script"])
        if m.get("has_video"):
            media = f'<video controls preload="metadata" poster="{m["poster"]}" src="{m["video"]}"></video>'
        else:
            media = f'<img class="preview" src="{m["preview"]}" alt="{html.escape(m["title"])} preview">'
        cards.append(f'''
    <article class="card">
      {media}
      <div class="meta">
        <div class="tag">{html.escape(m['skill'])} <span>{html.escape(m['format'])}</span></div>
        <h2>{html.escape(m['title'])}</h2>
        <p class="desc">{html.escape(m['description'])}</p>
        <details><summary>View script (edge-tts voice: {html.escape(m['voice'])})</summary>{script_html}</details>
        <a class="dl" href="{m['video']}" download>Download MP4</a>
      </div>
    </article>''')
    doc = f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Skill Demos — 16 styles, 60 seconds each</title>
<style>
:root{{--bg:#07110d;--card:#0e1b16;--ink:#eaf6f0;--mut:#8fab9e;--acc:#2be3a4;}}
*{{box-sizing:border-box}} body{{margin:0;background:radial-gradient(90% 60% at 50% 0%,#0f3a2d,#07110d 60%);color:var(--ink);font-family:Inter,system-ui,-apple-system,sans-serif;padding:40px 28px 80px}}
header{{max-width:1220px;margin:0 auto 34px}} .kicker{{color:var(--acc);font-weight:700;letter-spacing:2px;font-size:12px}}
h1{{font-size:38px;margin:8px 0 10px;letter-spacing:-1px}} header p{{color:var(--mut);max-width:820px;line-height:1.55;margin:0}}
.grid{{max-width:1220px;margin:0 auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:20px}}
.card{{background:var(--card);border:1px solid rgba(255,255,255,.09);border-radius:18px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 20px 50px rgba(0,0,0,.35)}}
.card video,.card img.preview{{width:100%;aspect-ratio:9/16;object-fit:contain;background:#020706;display:block}}
.meta{{padding:16px 16px 18px}} .tag{{color:var(--acc);font-weight:700;font-size:12px;letter-spacing:.4px}} .tag span{{color:var(--mut);font-weight:500;margin-left:6px}}
h2{{font-size:19px;line-height:1.25;margin:8px 0 8px}} .desc{{color:#bcd2c7;font-size:13.5px;line-height:1.5;margin:0 0 12px}}
details{{font-size:12.5px;color:var(--mut);background:rgba(255,255,255,.04);border-radius:10px;padding:10px 12px;margin-bottom:12px}} summary{{cursor:pointer;font-weight:600;color:#cfe4da}}
details p{{margin:8px 0 0;line-height:1.5}} .sid{{display:inline-block;background:rgba(43,227,164,.16);color:var(--acc);border-radius:6px;padding:1px 6px;font-size:10.5px;font-weight:700;text-transform:uppercase;margin-right:4px}}
.dl{{display:inline-block;color:#04261c;background:var(--acc);font-weight:700;font-size:12.5px;text-decoration:none;padding:8px 12px;border-radius:9px}}
footer{{max-width:1220px;margin:38px auto 0;color:var(--mut);font-size:12.5px;line-height:1.6}}
</style></head><body>
<header><div class="kicker">SKILL SHOWCASE · 16 STYLES</div><h1>16 skills. 16 videos. 60 seconds each.</h1>
<p>One demo per video-production skill in this repo — titles and scripts generated for each style, voiceover by edge-tts, deterministic frame capture and −14 LUFS AAC audio. Watch them side by side to see what each skill produces.</p></header>
<main class="grid">{''.join(cards)}</main>
<footer>Generated demos · each MP4: 30 fps, H.264 High + AAC 192k, −14 LUFS · see <code>skill-demos/out/manifest.json</code> for titles &amp; scripts.</footer>
</body></html>'''
    (OUT / "gallery.html").write_text(doc)
    print("gallery + manifest rebuilt:", len(manifest), "demos")

if __name__ == "__main__":
    main()
