"""Run the relevant current-game regressions serially (one WebGL at a time)."""
from pathlib import Path
import datetime,json,subprocess,sys,time
ROOT=Path(__file__).resolve().parents[1]
SUITES=['complete_campaign','session_actors','lan_game','input_settings','interaction_visibility','hero_preview','lame_reference','combat_feedback_integration']
rows=[];logs=Path('/tmp/production-v19-checks');logs.mkdir(exist_ok=True)
for name in SUITES:
 started=time.monotonic();result=subprocess.run([sys.executable,str(ROOT/'tests'/f'{name}.py')],cwd=ROOT,text=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
 (logs/f'{name}.log').write_text(result.stdout)
 row={'suite':name,'command':f'python tests/{name}.py','status':'PASS' if result.returncode==0 else 'FAIL','exit_code':result.returncode,'seconds':round(time.monotonic()-started,2),'log':str(logs/f'{name}.log')};rows.append(row)
 print(name,row['status'],result.stdout[-650:].strip(),flush=True)
 Path('/tmp/production-v19-regressions.json').write_text(json.dumps({'version':(ROOT/'VERSION').read_text().strip(),'date_utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'scope':'Software Chromium; no human art grade, device FPS, playtime or native LAN proof','checks':rows},indent=2)+'\n')
sys.exit(any(row['exit_code']!=0 for row in rows))
