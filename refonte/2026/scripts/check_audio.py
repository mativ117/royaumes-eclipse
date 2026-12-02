"""Decode the real exports with FFmpeg and inspect headroom, duration and hashes.
This does not certify playback latency or artistic acceptance on a physical device.
"""
from pathlib import Path
import hashlib,json,subprocess
import numpy as np
ROOT=Path(__file__).resolve().parents[1];ASSETS=ROOT/'assets/audio'
manifest=json.loads((ASSETS/'manifest.json').read_text());rows=[]
for name,item in {**manifest['stems'],**manifest['effects']}.items():
 for entry in item['files']:
  path=ASSETS/entry['file'];assert path.stat().st_size==entry['bytes'];assert hashlib.sha256(path.read_bytes()).hexdigest()==entry['sha256']
  raw=subprocess.check_output(['ffmpeg','-hide_banner','-loglevel','error','-i',str(path),'-f','f32le','-acodec','pcm_f32le','-ar','24000','-ac',str(item['channels']),'-'])
  samples=np.frombuffer(raw,dtype='<f4').reshape(-1,item['channels']);assert np.all(np.isfinite(samples));peak=float(np.max(np.abs(samples)));assert peak<1,'Encoded clipping: '+name
  duration=len(samples)/24000;assert abs(duration-item['duration'])<.09,(name,duration,item['duration'])
  rows.append({'file':entry['file'],'bytes':entry['bytes'],'duration_decoded':duration,'peak_decoded':peak,'rms_decoded':float(np.sqrt(np.mean(samples*samples))),'sha256':entry['sha256']})
assert manifest['totalBytes']==sum(r['bytes'] for r in rows)
report={'scope':'FFmpeg decoded local audio exports; no physical listening/latency/AAA review','files':rows,'totalBytes':sum(r['bytes'] for r in rows),'peakDecoded':max(r['peak_decoded'] for r in rows),'sourceProduction':manifest['production']}
(ASSETS/'VALIDATION.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print('PASS encoded audio:',len(rows),'files,',report['totalBytes'],'bytes, max decoded peak',report['peakDecoded'])
