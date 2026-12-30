#!/usr/bin/env python3
import json, subprocess, sys, concurrent.futures
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
MIX = {
 "zackd_films_explainer":"wellness","vox_style_explainer":"editorial","cgp-grey-style":"deadpan",
 "3d-map-explainer":"editorial","all_answers_science":"diagram","engineered_within_3d":"mech",
 "fern_3d_documentary":"noir","minutephysics_explainer":"whimsical","paint_explainer":"comic",
 "rick_clips_3d_explainer":"whimsical","roblox_style_3d":"blocky","zelva_parallax_story":"story",
 "chat_flow_explainer":"chat",
 "chapter_listicle_explainer":"editorial",
 "desktop_workflow_explainer":"diagram",
 "flat_stage_story":"editorial",
}
def run(skill):
    d = ROOT / "demos" / skill
    sc = json.loads((d / "script.json").read_text())
    voice = sc.get("voice", "en-US-AndrewNeural")
    log = []
    r1 = subprocess.run([sys.executable, str(ROOT/"lib/gen_vo.py"), "--dir", str(d), "--voice", voice, "--rate", "+10%"], capture_output=True, text=True)
    log.append(r1.stdout + r1.stderr)
    if r1.returncode != 0:
        # fallback voice
        log.append("!! voice failed, retry with Andrew")
        r1 = subprocess.run([sys.executable, str(ROOT/"lib/gen_vo.py"), "--dir", str(d), "--voice", "en-US-AndrewNeural", "--rate", "+10%"], capture_output=True, text=True)
        log.append(r1.stdout + r1.stderr)
    r2 = subprocess.run([sys.executable, str(ROOT/"lib/mix.py"), "--dir", str(d), "--style", MIX.get(skill, "editorial"), "--energy", "0.9"], capture_output=True, text=True)
    log.append(r2.stdout + r2.stderr)
    (d / "audio.log").write_text("\n".join(log))
    status = "OK" if (r1.returncode == 0 and r2.returncode == 0) else "FAIL"
    return skill, status, "\n".join(log[-3:])
if __name__ == "__main__":
    skills = sys.argv[1:] or list(MIX.keys())
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
        for skill, status, tail in ex.map(run, skills):
            print(f"== {skill}: {status}\n{tail.strip()}\n", flush=True)
