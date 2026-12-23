import subprocess, sys, concurrent.futures
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
MIX = {"zackd_films_explainer":"wellness","vox_style_explainer":"editorial","cgp-grey-style":"deadpan","3d-map-explainer":"editorial","all_answers_science":"diagram","engineered_within_3d":"mech","fern_3d_documentary":"noir","minutephysics_explainer":"whimsical","paint_explainer":"comic","rick_clips_3d_explainer":"whimsical","roblox_style_3d":"blocky","zelva_parallax_story":"story","chat_flow_explainer":"chat"}
def run(skill):
    d = ROOT/"demos"/skill
    r = subprocess.run([sys.executable, str(ROOT/"lib/mix.py"), "--dir", str(d), "--style", MIX[skill], "--energy", "0.9"], capture_output=True, text=True)
    return skill, r.returncode, (r.stdout + r.stderr).strip().splitlines()[-1] if (r.stdout+r.stderr).strip() else ""
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
    for skill, code, tail in ex.map(run, list(MIX.keys())):
        print(skill, code, tail, flush=True)
