"""Recapture only the real 1.8/1.9 first menu screen, including its rendered 3D studio.

Run serially with other GPU work. The old HTML, studio HTML and GLBs are served
unchanged from the historical commit/archive; the current files are served normally.
RAF is frozen for deterministic stills, then each real studio is rendered explicitly.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import unquote, urlsplit
from zipfile import ZipFile

from playwright.sync_api import sync_playwright

from browser_checks import install_csp_wait

ROOT = Path(__file__).resolve().parents[1]
WIDTH, HEIGHT = 1000, 700
install_csp_wait()


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def git_bytes(revision: str, path: str) -> bytes:
    return subprocess.check_output(['git', 'show', f'{revision}:{path}'], cwd=ROOT)


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


def update_report(label: str, record: dict, source: dict, phone: bool = False) -> None:
    """Replace this menu's record, retaining every other production capture verbatim."""
    report_path = ROOT / f'design/CAPTURES-PRODUCTION-1.9-{label}.json'
    report = json.loads(report_path.read_text())
    expected = record['file']
    matches = [i for i, item in enumerate(report['outputs']) if item['file'] == expected]
    if len(matches) > 1 or not matches and not phone:
        raise RuntimeError(f'Expected one existing menu record in {report_path}')
    if matches:
        report['outputs'][matches[0]] = record
    else:
        report['outputs'].append(record)
    report['menu_phone_capture' if phone else 'menu_capture'] = source
    # html_sha256 describes the existing full set of views. Never silently change
    # it when recapturing only this menu; its exact source is recorded per item.
    temporary = report_path.with_suffix('.json.tmp')
    temporary.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    temporary.replace(report_path)


def capture(label: str, browser, url: str, revision: str, archive_path: Path, phone: bool = False) -> dict:
    width, height = (390, 844) if phone else (WIDTH, HEIGHT)
    context = browser.new_context(viewport={'width': width, 'height': height}, device_scale_factor=1, is_mobile=phone, has_touch=phone)
    page = context.new_page()
    page.add_init_script('requestAnimationFrame=()=>0;Math.random=(()=>{let s=1919;return()=>((s=(s*1664525+1013904223)>>>0)/4294967296)})();')
    errors, missing, historical_requests = [], [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('response', lambda response: missing.append({'url': response.url, 'status': response.status}) if response.status >= 400 else None)
    source = {'label': label, 'viewport': {'width': width, 'height': height}, 'hero': 'lame', 'mobile_emulation': phone}
    archive = None
    try:
        if label == 'before':
            historical_index = git_bytes(revision, 'docs/index.html')
            historical_studio = git_bytes(revision, 'docs/atelier-lame.html')
            historical_version_bytes = git_bytes(revision, 'docs/version.json')
            historical_version = json.loads(historical_version_bytes)
            archive = ZipFile(archive_path)
            asset_cache = {}
            source.update({
                'git_revision': subprocess.check_output(['git', 'rev-parse', revision], cwd=ROOT, text=True).strip(),
                'html_sha256': sha(historical_index),
                'studio_html_sha256': sha(historical_studio),
                'version': historical_version['version'],
                'archive': archive_path.relative_to(ROOT).as_posix() if archive_path.is_relative_to(ROOT) else str(archive_path),
                'archive_sha256': sha(archive_path.read_bytes()),
            })

            def serve_historical(route):
                path = unquote(urlsplit(route.request.url).path)
                if path == '/index.html':
                    route.fulfill(status=200, content_type='text/html; charset=utf-8', body=historical_index)
                elif path == '/atelier-lame.html':
                    route.fulfill(status=200, content_type='text/html; charset=utf-8', body=historical_studio)
                elif path == '/version.json':
                    route.fulfill(status=200, content_type='application/json', body=historical_version_bytes)
                elif path.startswith('/assets/') and path.endswith('.glb'):
                    # These old bytes include the actual Lame and the creature
                    # references loaded by 1.8 initialization. Never borrow 1.9 GLBs.
                    if path not in asset_cache:
                        data = archive.read('docs' + path)
                        role = 'models' if '/characters/' in path else 'creatures'
                        expected = historical_version.get(role, {}).get(Path(path).name)
                        if not expected or sha(data) != expected:
                            raise RuntimeError(f'Historical GLB hash mismatch: {path}')
                        asset_cache[path] = data
                    data = asset_cache[path]
                    historical_requests.append({'file': 'docs' + path, 'sha256': sha(data)})
                    route.fulfill(status=200, content_type='model/gltf-binary', body=data)
                else:
                    route.continue_()

            page.route('**/*', serve_historical)
        else:
            source.update({
                'html_sha256': sha((ROOT / 'docs/index.html').read_bytes()),
                'studio_html_sha256': sha((ROOT / 'docs/atelier-lame.html').read_bytes()),
                'version': json.loads((ROOT / 'docs/version.json').read_text())['version'],
                'model_sha256': sha((ROOT / 'docs/assets/characters/lame.glb').read_bytes()),
                'source': 'Current built docs, served normally without response substitutions',
            })

        response = page.goto(url + '/index.html?hero=lame')
        if response is None or sha(response.body()) != source['html_sha256']:
            raise RuntimeError('Loaded menu HTML differs from the recorded source')
        page.wait_for_function('avatarRuntime.status==="ready"&&hero==="lame"', polling=50, timeout=120000)
        # 1.8 puts the studio below the first screen. Visit it only to make the
        # existing IntersectionObserver load the real iframe, then restore top.
        page.locator('#heroPreviewStage').scroll_into_view_if_needed()
        page.wait_for_function('heroPreviewRuntime.readyHero==="lame"', polling=50, timeout=120000)
        child = page.locator('.hero-preview-frame').element_handle().content_frame()
        if child is None:
            raise RuntimeError('The real embedded studio iframe is unavailable')
        child.wait_for_function('window.reviewReady===true&&reviewHero==="lame"&&reviewActive===true', polling=50, timeout=120000)
        child.evaluate('frame(performance.now())')
        studio = child.evaluate('''()=>({ready:window.reviewReady,hero:reviewHero,active:reviewActive,draw_calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,render_frames:renderer.info.render.frame,model_children:model.children.length,canvas:{width:renderer.domElement.width,height:renderer.domElement.height}})''')
        if studio['draw_calls'] <= 0 or studio['triangles'] <= 0:
            raise RuntimeError('The studio did not draw the actual model')
        if phone:
            page.locator('#heroPreviewStage').evaluate('element=>element.scrollIntoView({block:"center"})')
            page.evaluate('frame(last)')
        else:
            page.evaluate('document.getElementById("menu").scrollTop=0;frame(last)')
        page.wait_for_timeout(80)  # compositor/observer delivery, no simulation clock
        first_screen = page.evaluate('''()=>{const menu=document.getElementById('menu'),r=document.getElementById('heroPreviewStage').getBoundingClientRect();return {scroll_top:menu.scrollTop,studio:{left:r.left,right:r.right,top:r.top,bottom:r.bottom},studio_intersects_first_screen:r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth,selected:heroPreviewRuntime.selected,state};}''')
        if (not phone and first_screen['scroll_top'] != 0) or first_screen['selected'] != 'lame' or first_screen['state'] != 'menu':
            raise RuntimeError(f'Unexpected first menu screen: {first_screen}')
        if label == 'after' and not first_screen['studio_intersects_first_screen']:
            raise RuntimeError('The current first menu screen does not contain its real studio')
        # Render once more if still active at scrollTop=0, then screenshot the
        # production DOM and actual studio without changing their visual content.
        if first_screen['studio_intersects_first_screen']:
            child.wait_for_function('reviewActive===true', polling=50)
            child.evaluate('frame(performance.now())')
        page.evaluate('frame(last)')
        if label == 'after':
            framing = child.evaluate('''()=>{model.updateMatrixWorld(true);model.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.update()});const box=new THREE.Box3().setFromObject(model,true),xs=[],ys=[];for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){const point=new THREE.Vector3(x,y,z).project(camera);xs.push(point.x);ys.push(point.y)}const R=el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}};return {projected_bounds:{left:Math.min(...xs),right:Math.max(...xs),bottom:Math.min(...ys),top:Math.max(...ys)},camera_distance:distance,canvas:R(renderer.domElement),controls:['motion','quality','replay','rotate'].map(id=>({id,...R(document.getElementById(id))})),overflow:document.documentElement.scrollWidth>innerWidth}}''')
            b = framing['projected_bounds']
            if min(b['left'], b['bottom']) < -1.02 or max(b['right'], b['top']) > 1.02:
                raise RuntimeError(f'The actual model is clipped by the studio camera: {framing}')
            if framing['overflow'] or any(control['width'] < 44 or control['height'] < 44 for control in framing['controls']):
                raise RuntimeError(f'Embedded controls are too small or overflow: {framing}')
            studio['framing'] = framing
        target = ROOT / (f'docs/previews/r9-menu-phone-{label}.jpg' if phone else f'docs/previews/r9-menu-{label}.jpg')
        page.screenshot(path=str(target), type='jpeg', quality=88)
        if errors or missing:
            raise RuntimeError(f'Browser errors: {errors}; missing responses: {missing}')
        source.update({
            'captured_at_utc': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
            'harness': 'RAF suppressed in parent and iframe; waited for actual heroPreviewRuntime.readyHero and studio reviewReady; manually rendered real iframe frame(performance.now()) and parent frame(last).',
            'scroll': 'Phone selection view: scrolled to center the actual 3D studio; this is not the first screen.' if phone else 'Studio visited briefly to trigger normal lazy loading; menu restored to scrollTop=0 before capture. Same actual first screen viewport for both versions; the old studio may remain below the fold.',
            'correction': 'Additional phone selection view; actual studio and 44px controls checked after the source framing improvement.' if phone else 'Replaces the initial menu still whose frozen iframe RAF had left its studio canvas black; the capture harness does not substitute visual content.',
            'studio_render': studio,
            ('selection_view' if phone else 'first_screen'): first_screen,
            'historical_glb_responses': historical_requests,
            'browser': browser.version,
            'scope': 'Actual built menu DOM plus actual rendered 3D studio still. Software WebGL capture; no physical-device FPS, interaction, listening or human aesthetic claim.',
        })
        record = {'file': target.relative_to(ROOT).as_posix(), 'sha256': sha(target.read_bytes()), 'width': width, 'height': height, 'html_sha256': source['html_sha256'], 'studio_html_sha256': source['studio_html_sha256'], 'kind': 'Actual phone hero selection after scrolling to the real studio' if phone else 'Actual first menu screen with explicitly rendered real studio', 'captured_at_utc': source['captured_at_utc']}
        update_report(label, record, source, phone)
        return record
    finally:
        if archive is not None:
            archive.close()
        context.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--label', choices=['before', 'after', 'both'], default='both')
    parser.add_argument('--before-rev', default='df7dd95')
    parser.add_argument('--phone-after', action='store_true', help='Also capture the actual current phone selection view at 390x844; explicitly scrolled to its real studio')
    parser.add_argument('--archive', type=Path, default=ROOT / 'historique/livraisons-zip/royaumes-eclipse-1.8-rc1-projet.zip')
    args = parser.parse_args()
    labels = ['before', 'after'] if args.label == 'both' else [args.label]
    for label in set(labels + (['after'] if args.phone_after else [])):
        report = ROOT / f'design/CAPTURES-PRODUCTION-1.9-{label}.json'
        if not report.exists():
            raise FileNotFoundError(f'Finish the serial production capture before recapturing its menu: {report}')
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(ROOT / 'docs')))
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox', '--enable-unsafe-swiftshader'])
            try:
                for label in labels:
                    record = capture(label, browser, f'http://127.0.0.1:{server.server_port}', args.before_rev, args.archive.resolve())
                    print(json.dumps(record, ensure_ascii=False), flush=True)
                if args.phone_after:
                    record = capture('after', browser, f'http://127.0.0.1:{server.server_port}', args.before_rev, args.archive.resolve(), phone=True)
                    print(json.dumps(record, ensure_ascii=False), flush=True)
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == '__main__':
    main()
