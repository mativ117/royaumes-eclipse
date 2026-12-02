"""Stage public web files while keeping editable sources and ZIPs in GitHub.

Existing game, studio, review and historical HTML addresses stay identical.
No network access, third-party dependency or deletion is performed.
"""
from pathlib import Path
import argparse,hashlib,json

ROOT=Path(__file__).resolve().parents[1]

def prepare_pages(destination,root=ROOT):
 root=Path(root).resolve();destination=Path(destination).resolve()
 if destination==root or root in destination.parents and destination!=root/'.pages-site':
  raise ValueError('Publication output must not overwrite source directories')
 destination.mkdir(parents=True,exist_ok=False)
 files=[]
 for folder in ['docs','design']:
  base=root/folder
  if base.is_dir():files.extend(p for p in base.rglob('*') if p.is_file() or p.is_symlink())
 for name in ['index.html','cathedrale-v03.html','.nojekyll']:
  if (root/name).exists():files.append(root/name)
 files.extend((root/'historique').rglob('*.html'))
 if not (root/'docs/index.html').is_file() or not (root/'index.html').is_file():
  raise ValueError('Build and root game redirect are required')
 total=0;rows=[]
 for source in sorted(set(files)):
  relative=source.relative_to(root)
  if source.is_symlink() or any(parent.is_symlink() for parent in source.parents if parent!=root):
   raise ValueError('Symlinks are not allowed in public artifacts: '+str(relative))
  data=source.read_bytes();total+=len(data)
  if total>650_000_000:raise ValueError('Public artifact exceeds its 650 MB headroom')
  target=destination/relative;target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(data)
  rows.append({'file':relative.as_posix(),'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()})
 version=json.loads((root/'docs/version.json').read_text())['version']
 report={'version':version,'bytes':total,'files':rows,'scope':'Public site plus unchanged historical HTML; editable sources and all ZIPs stay in GitHub','historical_downloads':'https://github.com/mativ117/royaumes-eclipse/tree/main/historique/livraisons-zip'}
 (destination/'publication.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
 return report

if __name__=='__main__':
 parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--output',type=Path,default=ROOT/'.pages-site');args=parser.parse_args()
 result=prepare_pages(args.output);print(f"Public site: {result['version']}, {len(result['files'])} files, {result['bytes']:,} bytes; ZIP history preserved in GitHub.")
