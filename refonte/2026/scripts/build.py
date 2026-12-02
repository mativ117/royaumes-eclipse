"""Build the independent Passage des noms route. Never rebuild frozen 1.10."""
from pathlib import Path
import hashlib,json,shutil,sys,re
from urllib.parse import quote
ROOT=Path(__file__).resolve().parents[3];SOURCE=ROOT/'refonte/2026';OUT=ROOT/'docs/passage-des-noms'
sys.path.insert(0,str(ROOT/'scripts'));from html_security import secure_html
version=(SOURCE/'VERSION').read_text().strip()
publication=SOURCE/'PUBLICATION.json'
if publication.exists() and json.loads(publication.read_text()).get('version')==version:
 raise RuntimeError('Published version is frozen. Increment refonte/2026/VERSION before rebuilding.')
if OUT.exists():shutil.rmtree(OUT)
OUT.mkdir(parents=True,exist_ok=True)
for p in (SOURCE/'web').glob('*'):
 if p.suffix not in ('.mjs','.css'):continue
 data=p.read_text().replace("'../vendor/rapier/", "'./vendor/rapier/")
 if p.suffix=='.mjs':data=re.sub(r'''(from\s*['"])(\.[^'"]+\.mjs)(['"])''',lambda m:m[1]+m[2]+'?v='+quote(version)+m[3],data)
 (OUT/p.name).write_text(data)
for folder in ('core','vendor','assets'):
 shutil.copytree(SOURCE/folder,OUT/folder,dirs_exist_ok=True,ignore=shutil.ignore_patterns('__pycache__','*.pyc','*.blend1','verify-world.mjs'))
if (SOURCE/'preuves/media').exists():shutil.copytree(SOURCE/'preuves/media',OUT/'previews',dirs_exist_ok=True)
engine=(ROOT/'vendor/three.min.js').read_text()+'\n'+(ROOT/'vendor/three-addons.js').read_text()
html=(SOURCE/'web/index.html').read_text().replace('<!-- ENGINE -->','<script>'+engine+'</script>').replace('<!-- CSP -->','')
html=html.replace('./app.mjs"','./app.mjs?v='+quote(version)+'"').replace('./style.css"','./style.css?v='+quote(version)+'"')
html=secure_html(html).replace("script-src 'self' ","script-src 'self' 'wasm-unsafe-eval' ",1)
(OUT/'index.html').write_text(html)
for p in (SOURCE/'web').glob('*.html'):
 if p.name!='index.html':(OUT/p.name).write_text(secure_html(p.read_text()))
manifest={'version':(SOURCE/'VERSION').read_text().strip(),'route':'docs/passage-des-noms/','legacy_version':(ROOT/'VERSION').read_text().strip(),'files':{p.relative_to(OUT).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(OUT.rglob('*')) if p.is_file() and p.name!='version.json'}}
(OUT/'version.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
print('Built independent route',manifest['version'],len(manifest['files']),'files; legacy untouched.')
