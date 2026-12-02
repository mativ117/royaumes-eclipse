"""Deterministic full-frame draw workload; software WebGL, not device FPS."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
import argparse
import hashlib
import json
import statistics
import time
from playwright.sync_api import sync_playwright
from browser_checks import install_csp_wait

install_csp_wait()
ROOT = Path(__file__).resolve().parents[1]
SEED = 1010
VIEWPORT = {"width": 960, "height": 540}
SAMPLES = 18


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--label", choices=["before", "after"], required=True)
    args = parser.parse_args()
    server = ThreadingHTTPServer(
        ("127.0.0.1", 0), partial(Quiet, directory=str(ROOT / "docs"))
    )
    Thread(target=server.serve_forever, daemon=True).start()
    scenes = []
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(
                executable_path="/usr/bin/chromium",
                args=["--no-sandbox", "--enable-unsafe-swiftshader"],
            )
            try:
                for name, position in [("atrium_initial", None), ("nef", [0, -55])]:
                    # A fresh isolated context gives each scene the same seed,
                    # campaign origin and empty local storage; no prior sample leaks.
                    page = browser.new_page(viewport=VIEWPORT, device_scale_factor=1)
                    page.set_default_timeout(120000)
                    errors = []
                    page.on("pageerror", lambda e: errors.append(str(e)))
                    page.add_init_script(
                        "requestAnimationFrame=()=>0;"
                        "Math.random=(()=>{let s=1010;return()=>"
                        "((s=(s*1664525+1013904223)>>>0)/4294967296)})();"
                    )
                    page.goto(
                        f"http://127.0.0.1:{server.server_port}/index.html?hero=rempart"
                    )
                    page.wait_for_function(
                        'avatarRuntime.status==="ready"', polling=50, timeout=60000
                    )
                    page.select_option("#quality", "standard", force=True)
                    page.click("#start")
                    page.evaluate("""position => {
                        soundOn=false;
                        clearInputs();
                        renderer.setPixelRatio(1);
                        renderer.setSize(innerWidth,innerHeight);
                        if(typeof skipOpeningNarrativeV19==='function')skipOpeningNarrativeV19();
                        if(position)resetHeroAt(position[0],position[1]);
                        if(typeof setRenderBudgetReviewV110==='function')setRenderBudgetReviewV110(true);
                        // Camera settling deliberately does not advance simulation.
                        for(let i=0;i<90;i++)updateCameraDirectionV16(1/60);
                        for(let i=0;i<2;i++)frame(last+1000/60);
                    }""", position)
                    result = page.evaluate("""count => {
                        const samples=[],oldAutoReset=renderer.info.autoReset;
                        try{
                            renderer.info.autoReset=false;
                            for(let i=0;i<count;i++){
                                renderer.info.reset();
                                const previousTime=t,previousLast=last;
                                frame(last+1000/60);
                                const r=renderer.info.render;
                                samples.push({frame:i,calls:r.calls,triangles:r.triangles,
                                    lines:r.lines,points:r.points,pixelRatio:renderer.getPixelRatio(),
                                    deltaTimestampMs:last-previousLast,gameTime:t,gameDelta:t-previousTime});
                            }
                        }finally{renderer.info.autoReset=oldAutoReset;}
                        const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
                        return {samples,state,hero,quality,pixelRatio:renderer.getPixelRatio(),
                            position:{x:p.x,z:p.z},camera:camera.position.toArray(),
                            actualViewport:[innerWidth,innerHeight],
                            graphics:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
                            reviewMode:typeof setRenderBudgetReviewV110==='function',
                            renderBudget:typeof renderBudgetSnapshotV110==='function'?renderBudgetSnapshotV110():null};
                    }""", SAMPLES)
                    assert not errors, {"scene": name, "page_errors": errors}
                    assert result["state"] == "playing", result
                    assert result["quality"] == "standard", result
                    assert result["pixelRatio"] == 1, result
                    assert len(result["samples"]) == SAMPLES
                    assert all(s["calls"] > 0 and s["triangles"] > 0 for s in result["samples"]), result
                    assert all(abs(s["deltaTimestampMs"] - 1000 / 60) < .001 for s in result["samples"]), result
                    result["scene"] = name
                    result["statistics"] = {
                        key: {
                            "mean": statistics.mean(s[key] for s in result["samples"]),
                            "min": min(s[key] for s in result["samples"]),
                            "max": max(s[key] for s in result["samples"]),
                        }
                        for key in ["calls", "triangles", "lines", "points"]
                    }
                    scenes.append(result)
                    print(name, result["statistics"], flush=True)
                    page.close()
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
    report = {
        "label": args.label,
        "version": json.loads((ROOT / "docs/version.json").read_text())["version"],
        "captured_at_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "html_sha256": hashlib.sha256((ROOT / "docs/index.html").read_bytes()).hexdigest(),
        "conditions": {
            "seed": SEED, "viewport": VIEWPORT, "device_scale_factor": 1,
            "quality": "standard", "hero": "rempart", "sound": False,
            "automatic_requestAnimationFrame": False,
            "camera_only_settling_steps": 90, "full_frame_warmups": 2,
            "measured_full_frames": SAMPLES, "frame_timestamp_delta_ms": 1000 / 60,
            "measurement": "renderer.info.autoReset=false; reset/read around each actual frame(last+1000/60), including reflection/shadows/presentation passes",
            "isolated_scene_contexts": True,
        },
        "scope": "Software Chromium/SwiftShader rendered work; draw-call and triangle counts, not hardware GPU time, frame rate or real-device performance. Fixed timestamps are not measured FPS. Native RAF startup is validated separately.",
        "scenes": scenes,
    }
    output = ROOT / f"design/RENDER-WORK-1.10-{args.label}.json"
    output.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
    print("Saved", output.relative_to(ROOT).as_posix(), flush=True)


if __name__ == "__main__":
    main()
