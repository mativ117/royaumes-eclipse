"""Current editable package, autonomous snapshot and untouched older archives."""
from pathlib import Path
import base64,hashlib,json,re,subprocess,zipfile
from playwright.sync_api import sync_playwright
import sys as _check_sys
from pathlib import Path as _CheckPath
_check_sys.path.insert(0,str(_CheckPath(__file__).resolve().parents[1]/'scripts'))
from browser_checks import install_csp_wait
install_csp_wait()
ROOT=Path(__file__).resolve().parents[1];version=(ROOT/'VERSION').read_text().strip()
old=json.loads((ROOT/'historique/INVENTAIRE.json').read_text())
omitted_paths=sorted(set((ROOT/'docs/previews').glob('r191-*.png'))|set((ROOT/'design/preuves/1.9.1').rglob('*.png')))
omitted_before={f.relative_to(ROOT).as_posix():hashlib.sha256(f.read_bytes()).hexdigest() for f in omitted_paths if f.is_file()}
for entry in old:
 if entry['file']=='historique/README.md' or f'v{version}' in entry['file'] or f'-{version}' in entry['file']:continue
 assert hashlib.sha256((ROOT/entry['file']).read_bytes()).hexdigest()==entry['sha256'],entry['file']
subprocess.run(['python',str(ROOT/'scripts/package_release.py')],check=True)
path=ROOT/f'historique/livraisons-zip/royaumes-eclipse-{version}-projet.zip';first=hashlib.sha256(path.read_bytes()).hexdigest()
subprocess.run(['python',str(ROOT/'scripts/package_release.py')],check=True)
assert hashlib.sha256(path.read_bytes()).hexdigest()==first,'Same checkout must yield identical ZIP bytes'
with zipfile.ZipFile(path) as z:
 assert path.stat().st_size<=104_000_000<104_857_600,'Keep headroom below GitHub 100 MiB per-file limit'
 assert not any(name.startswith('historique/') for name in z.namelist()),'History remains in repository, without archive nesting'
 assert not any(name.endswith(('.blend1','.blend2','.pyc')) for name in z.namelist()),'No editor backup/cache files'
 manifest=json.loads(z.read('PAQUET.json'));assert manifest['version']==version;assert len(manifest['asset_storage']['copies'])==20
 assert manifest['history']=='https://github.com/mativ117/royaumes-eclipse/archive/refs/heads/main.zip'
 omissions=manifest['omissions'];assert {row['file'] for row in omissions}==set(omitted_before),'Only precisely scoped 1.9.1 startup PNGs are externalized'
 for row in omissions:
  name=row['file'];assert name not in z.namelist(),name
  original=ROOT/name;assert original.is_file() and original.stat().st_size==row['bytes']
  assert hashlib.sha256(original.read_bytes()).hexdigest()==row['sha256']==omitted_before[name],name
  assert row['source_url']=='https://raw.githubusercontent.com/mativ117/royaumes-eclipse/main/'+name
  assert row['pages_url']=='https://mativ117.github.io/royaumes-eclipse/'+name
 assert {row['file'] for row in manifest['files']}==set(z.namelist())-{'PAQUET.json'}
 for row in manifest['files']:assert hashlib.sha256(z.read(row['file'])).hexdigest()==row['sha256'],row['file']
 for group in ['characters','creatures']:
  for model in (ROOT/'assets'/group).glob('*.glb'):assert z.read('docs/assets/'+group+'/'+model.name)==model.read_bytes()
 if (ROOT/'assets/source/lame-reference.blend').exists():
  for name in ['assets/source/lame-reference.blend','src/input-settings.js','src/character-review.html','design/personnages/lame-eclipse/recherche-01.png']:assert name in z.namelist(),name
 for name in ['src/local-party.js','src/journey.js','src/lan-peer.js','src/tactical-bot.js','src/action-fx-v110.js','src/enemy-families-v110.js','src/render-budget-v110.js','assets/source/roster/rempart.blend','.github/workflows/pages.yml','scripts/prepare_pages.py','scripts/materialize_assets.py','assets/source/bosses/boss-veilleur-v19.blend']:
  assert name in z.namelist(),name
 for role in ['oracle','sentinel','porter']:
  for name in [f'assets/source/enemies-v110/{role}-v110.blend',f'assets/creatures/{role}-v110-PROVENANCE.json']:
   assert name in z.namelist(),name
 for f in (ROOT/'design/preuves/1.10').rglob('*'):
  if f.is_file():assert f.relative_to(ROOT).as_posix() in z.namelist(),f
 for f in (ROOT/'assets/source').rglob('*.blend'):assert f.relative_to(ROOT).as_posix() in z.namelist(),f
 for f in (ROOT/'assets').rglob('*'):
  if f.is_file() and (f.name.endswith('-PROVENANCE.json') or 'LICENSE' in f.name.upper()):assert f.relative_to(ROOT).as_posix() in z.namelist(),f
 for media in re.findall(r'(?:src|poster)="\./([^"?#]+)',(ROOT/'docs/gestes-et-creatures.html').read_text()):
  assert 'docs/'+media in z.namelist(),('Review gallery media must remain playable offline',media)
snapshot=(ROOT/f'historique/royaumes-v{version}.html').read_text()
families,_=json.JSONDecoder().raw_decode(snapshot.split('const ROYAUMES_FAMILY_DATA=',1)[1])
assert set(families)=={'oracle','sentinel','porter'}
for role,encoded in families.items():assert base64.b64decode(encoded,validate=True)==(ROOT/f'assets/creatures/{role}-v110.glb').read_bytes(),role
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader']);p=b.new_page();errors=[];requests=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:requests.append(r.url));p.set_content('<script>requestAnimationFrame=()=>0</script>'+snapshot);p.wait_for_function('avatarRuntime.status==="ready"',polling=50);p.evaluate('ensureHeroModel("eclipse")')
 assert p.evaluate('Object.keys(ROYAUMES_CHARACTER_DATA).length')==11
 assert p.evaluate('Object.keys(ROYAUMES_ENEMY_DIRECTION_DATA).length===2&&enemyDirectionV16.status==="ready"')
 assert p.evaluate('Object.keys(ROYAUMES_BOSS_DATA).length===3&&bossProductionV19.status==="ready"')
 assert p.evaluate('Object.keys(ROYAUMES_FAMILY_DATA).length===3&&enemyFamiliesV110.status==="ready"&&Object.keys(enemyFamiliesV110.templates).sort().join(",")==="oracle,porter,sentinel"')
 assert p.evaluate('typeof initActionFxV110==="function"&&typeof initRenderBudgetV110==="function"')
 assert not [r for r in requests if '.glb' in r],requests;assert not errors,errors;b.close()
print('PASS: old archives unchanged; deterministic current-project ZIP includes editable sources, all models and a checked manifest below GitHub size limit; history stays in repository; standalone loads secret model without model requests.')
