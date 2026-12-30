import subprocess, sys, concurrent.futures, time
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
SKILLS = ["zackd_films_explainer","vox_style_explainer","cgp-grey-style","3d-map-explainer","all_answers_science","engineered_within_3d","fern_3d_documentary","minutephysics_explainer","paint_explainer","rick_clips_3d_explainer","roblox_style_3d","zelva_parallax_story","chat_flow_explainer","chapter_listicle_explainer","desktop_workflow_explainer","flat_stage_story"]
def run(skill):
    t0 = time.time()
    log = ROOT / "out" / f"{skill}.log"; log.parent.mkdir(exist_ok=True)
    with open(log, "w") as f:
        r = subprocess.run(["node", str(ROOT/"lib/render.mjs"), skill], cwd=str(ROOT), stdout=f, stderr=subprocess.STDOUT)
    return skill, r.returncode, round(time.time()-t0, 1)
if __name__ == "__main__":
    skills = sys.argv[1:] or SKILLS
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
        for skill, code, dt in ex.map(run, skills):
            print(f"{skill:28s} exit={code} {dt}s", flush=True)
