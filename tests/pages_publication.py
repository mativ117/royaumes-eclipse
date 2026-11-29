"""Public allowlist, unchanged URLs/bytes, no source/ZIP or symlink leakage."""
from pathlib import Path
import tempfile,sys,json,hashlib
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from prepare_pages import prepare_pages

with tempfile.TemporaryDirectory() as tmp:
 base=Path(tmp);root=base/'repo';root.mkdir()
 files={'docs/index.html':'game','docs/assets/hero.glb':'model','docs/version.json':json.dumps({'version':'fixture'}),'design/notes.md':'notes','index.html':'redirect','historique/old.html':'old game','historique/nested/old.html':'older game','historique/huge.zip':'zip','assets/source.blend':'source','.env':'private','src/game.js':'source'}
 for name,value in files.items():
  p=root/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(value)
 output=base/'public';report=prepare_pages(output,root)
 expected={'docs/index.html','docs/assets/hero.glb','docs/version.json','design/notes.md','index.html','historique/old.html','historique/nested/old.html'}
 assert {row['file'] for row in report['files']}==expected
 for row in report['files']:
  data=(output/row['file']).read_bytes();assert data==(root/row['file']).read_bytes();assert hashlib.sha256(data).hexdigest()==row['sha256']
 assert report['bytes']==sum((root/name).stat().st_size for name in expected)
 assert (root/'historique/huge.zip').read_text()=='zip'
 try:prepare_pages(output,root);raise AssertionError('Must refuse overwrite')
 except FileExistsError:pass
 try:prepare_pages(root/'docs'/'bad',root);raise AssertionError('Must refuse source output')
 except ValueError:pass
 (root/'docs/link').symlink_to(root/'.env')
 try:prepare_pages(base/'unsafe',root);raise AssertionError('Must refuse symlink')
 except ValueError:pass
 assert not (base/'unsafe/docs/link').exists()
print('PASS public publication: web allowlist, byte hashes, stable historical URLs, immutable source/ZIP history, no symlink leakage or overwrite.')
