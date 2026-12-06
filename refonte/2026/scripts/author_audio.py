"""Original SFX synthesis and sampled chamber-score rendering for Passage des noms.
Music uses the separately licensed GeneralUser GS bank via author_score.py.
Requires NumPy, FluidSynth and FFmpeg; sources and licences are retained.
"""
from pathlib import Path
import hashlib,json,math,subprocess,tempfile,wave
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
if (ROOT/'PUBLICATION.json').exists() and json.loads((ROOT/'PUBLICATION.json').read_text()).get('version')==(ROOT/'VERSION').read_text().strip():raise RuntimeError('Published version is frozen')
OUT=ROOT/'assets/audio';SCORE=json.loads((OUT/'score.json').read_text());SR=SCORE['sample_rate'];SEED=SCORE['seed']
rng=np.random.default_rng(SEED)
def midi(n):return 440*2**((n-69)/12)
def envelope(t,d,a=.025,r=.25):return np.minimum(1,t/max(a,.001))*np.minimum(1,np.maximum(0,(d-t))/max(r,.001))
def noise(n,lo=80,hi=4000):
 a=rng.normal(0,1,n);f=np.fft.rfftfreq(n,1/SR);s=np.fft.rfft(a);s[(f<lo)|(f>hi)]=0;a=np.fft.irfft(s,n);return a/(np.std(a)+1e-8)
def room(a,taps=((.071,.13),(.127,.07),(.231,.035))):
 b=a.copy()
 for delay,gain in taps:
  shift=int(delay*SR)
  if len(a)>shift:b[shift:]+=a[:-shift]*gain
 return b

def note(n,d,kind='bow',v=.1,pan=0):
 t=np.arange(int(d*SR))/SR;f=midi(n);a=np.zeros(len(t))
 if kind=='bow':
  for h in range(1,10):a+=np.sin(2*np.pi*f*h*t+np.sin(2*np.pi*(3.1+h*.17)*t)*(.0025*h)+h*.41)*np.exp(-h*.17)/(h**1.25)
  a+=.025*noise(len(t),220,5200);env=envelope(t,d,min(.9,d*.26),min(1.7,d*.45))*(.84+.13*np.sin(2*np.pi*.26*t))
 elif kind=='chime':
  for partial,g,decay in [(1,1,1.8),(2.003,.35,.8),(2.756,.18,.42),(4.07,.08,.28)]:a+=np.sin(2*np.pi*f*partial*t+partial)*g*np.exp(-t/decay)
  env=envelope(t,d,.008,min(.5,d*.25))
 else:
  for h in range(1,5):a+=np.sin(2*np.pi*f*h*t+.17*h)/(h*h)
  env=envelope(t,d,.1,.8)*np.exp(-t*.22)
 a=room(a*env*v)
 # Equal-power stereo image; no random panning of important warnings.
 return np.column_stack((a*math.sqrt((1-pan)/2),a*math.sqrt((1+pan)/2)))
def add_loop(buf,a,start):
 j=int(start*SR);indices=(np.arange(len(a))+j)%len(buf)
 np.add.at(buf,indices,a)
def render_synthetic_stems():
 n=int(SCORE['loop_seconds']*SR);explore=np.zeros((n,2));tense=explore.copy();drums=explore.copy()
 for i,chord in enumerate(SCORE['chords_midi']):
  for j,key in enumerate(chord):add_loop(explore,note(key,10.5,'bow',.066 if j<2 else .047,(j-1.5)*.23),i*8-.7+j*.19)
 for i,start in enumerate(SCORE['motif_starts_seconds']):
  for j,key in enumerate(SCORE['motif_midi']):add_loop(explore,note(key,3.8,'chime',.105 if j==0 else .072,(j-1)*.3),start+j*1.12)
 # Periodic wind/noise texture stays below the musical line.
 tex=noise(n,90,520);time=np.arange(n)/SR;air=tex*(.004+.003*np.sin(2*np.pi*time/48)**2)
 explore[:,0]+=air;explore[:,1]+=np.roll(air,int(.033*SR))
 for start,key in [(1,74),(9,76),(17,77),(25,74),(33,73),(41,69)]:
  add_loop(tense,note(key,5.6,'bow',.068,-.42 if start%3 else .42),start)
 for start in [5,14,22,29,38,45]:
  d=1.8;t=np.arange(int(d*SR))/SR;a=noise(len(t),700,4300)*np.sin(np.pi*t/d)**2*.012
  add_loop(tense,np.column_stack((a,np.roll(a,int(.011*SR)))),start)
 for bar in range(12):
  if bar in (3,7):continue
  for offset,amp in [(0,.18),(2.5,.075)]+([(3.25,.04)] if bar%2 else []):
   t=np.arange(int(.72*SR))/SR;fund=64-11*(1-np.exp(-t*18));phase=np.cumsum(fund)/SR*2*np.pi
   a=np.sin(phase)*np.exp(-t*9)+noise(len(t),100,1400)*np.exp(-t*31)*.17
   a=room(a*envelope(t,.72,.003,.19)*amp,((.047,.08),(.092,.04)))
   add_loop(drums,np.column_stack((a*.72,a*.72)),bar*4+offset)
 return {'exploration':explore,'tension':tense,'percussion':drums}
def sfx(kind,variant=0):
 d={'step-stone':.26,'step-wood':.29,'miss':.44,'metal-hit':.55,'stone-hit':.48,'block':.5,'dodge':.65,'hurt':.65,'warning':1.12,'release':3.7,'broken':1.7,'interact':.65,'victory':6.2,'power':1.1,'name-call':1.8,'door-refuse':1.7,'mechanism':4.8,'carillon-call':5.4}[kind]
 t=np.arange(int(d*SR))/SR;v=1+variant*.045;z=np.zeros(len(t))
 if kind in ('name-call','door-refuse','mechanism','carillon-call'):
  if kind=='name-call':
   for j,key in enumerate(SCORE['motif_midi']):
    at=int(j*.42*SR);a=note(key,.85,'chime',.13).mean(axis=1);end=min(len(z),at+len(a));z[at:end]+=a[:end-at]
   z*=np.minimum(1,np.maximum(0,(1.5-t))/.04)
  elif kind=='door-refuse':
   z=noise(len(t),90,1300)*np.exp(-t*3)*.10
   for f,g in [(73,.12),(121,.09),(248,.035)]:z+=np.sin(2*np.pi*f*t)*np.exp(-t*4)*g
  elif kind=='mechanism':
   grind=noise(len(t),75,1600)*np.sin(np.pi*t/d)**2*.12
   grind*=.65+.35*np.sin(2*np.pi*7.5*t)**2;z=grind
   for offset in [.1,1.35,3.8]:z+=noise(len(t),110,2800)*np.exp(-np.maximum(0,t-offset)*21)*(t>=offset)*.17
   a=note(74,2.7,'chime',.19).mean(axis=1);at=int(2*SR);z[at:at+len(a)]+=a
  else:
   for partial,g,decay in [(1,.23,3.3),(2.01,.12,2.1),(2.756,.07,1.7),(4.07,.04,.8)]:z+=np.sin(2*np.pi*98*partial*t)*g*np.exp(-t/decay)
   z+=noise(len(t),600,4000)*np.exp(-t*65)*.20
 elif kind.startswith('step'):
  z=noise(len(t),90 if kind=='step-stone' else 120,2400 if kind=='step-stone' else 1300)*np.exp(-t*(33 if kind=='step-stone' else 24))*.42
  z+=np.sin(2*np.pi*(138 if kind=='step-stone' else 190)*v*t)*np.exp(-t*39)*.18
 elif kind=='miss':
  z=noise(len(t),430,6500)*np.sin(np.pi*t/d)**3*(.27+variant*.02)
 elif kind in ('metal-hit','block'):
  freqs=[612,974,1633,2586] if kind=='metal-hit' else [308,521,871,1312]
  for j,f in enumerate(freqs):z+=np.sin(2*np.pi*f*v*t+j)*np.exp(-t*(9+j*4))*(.21/(j+1))
  z+=noise(len(t),1500,8000)*np.exp(-t*94)*.31
 elif kind=='stone-hit':
  z=noise(len(t),90,3600)*np.exp(-t*18)*.47+np.sin(2*np.pi*87*v*t)*np.exp(-t*30)*.22
 elif kind=='dodge':
  z=noise(len(t),250,3300)*np.sin(np.pi*t/d)**2*.18
  z+=noise(len(t),40,450)*np.exp(-((t-.05)/.045)**2)*.11
 elif kind=='power':
  chirp=2*np.pi*(170*t+380*t*t)
  z=(np.sin(chirp)*.10+noise(len(t),350,5500)*.20)*np.sin(np.pi*t/d)**2
 elif kind=='hurt':
  # Formant-shaped breath, intentionally synthetic and without spoken syllables.
  z=(noise(len(t),180,360)+noise(len(t),700,1300)*.35)*np.sin(np.pi*t/d)**2*.16
 elif kind=='warning':
  for offset,f in [(0,233),(.27,311),(.54,466)]:
   q=np.maximum(0,t-offset);active=(t>=offset)&(q<.24)
   z+=active*(np.sin(2*np.pi*f*q)+.24*np.sin(2*np.pi*f*2.7*q))*np.exp(-q*13)*.23
 elif kind in ('release','victory'):
  notes=SCORE['resolution_midi'] if kind=='victory' else SCORE['motif_midi']+[74]
  for j,key in enumerate(notes):
   a=note(key,2.1 if kind=='release' else 3.2,'chime',.22 if j==len(notes)-1 else .13,0).mean(axis=1);start=int(j*(.44 if kind=='release' else .65)*SR);end=min(len(z),start+len(a));z[start:end]+=a[:end-start]
 elif kind=='broken':
  z=noise(len(t),50,2500)*np.exp(-t*4)*.27
  for offset in [0,.08,.18,.31]:z+=noise(len(t),1500,7200)*np.exp(-np.maximum(0,t-offset)*55)*(t>=offset)*.11
 elif kind=='interact':z=note(76,d,'chime',.19).mean(axis=1)
 z=room(z*envelope(t,d,.003,min(d*.2,.2)))
 return z

def export(name,a,music=False):
 a=np.asarray(a);peak=float(np.max(np.abs(a)))
 # Offline headroom, not peak normalization of every event to full scale.
 if peak>.82:a=a*(.82/peak)
 channels=1 if a.ndim==1 else a.shape[1]
 with tempfile.TemporaryDirectory(prefix='passage-audio-') as tmp:
  wav=Path(tmp)/'source.wav'
  with wave.open(str(wav),'wb') as f:f.setnchannels(channels);f.setsampwidth(2);f.setframerate(SR);f.writeframes((np.clip(a,-1,1)*32767).astype('<i2').tobytes())
  formats=['ogg','mp3'] if music else ['mp3']
  files=[]
  for fmt in formats:
   path=OUT/(name+'.'+fmt)
   cmd=['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(wav),'-map_metadata','-1']
   if fmt=='ogg':cmd+=['-c:a','libvorbis','-q:a','0']
   else:cmd+=['-c:a','libmp3lame','-b:a','96k' if music else '64k']
   subprocess.run(cmd+['-fflags','+bitexact','-flags:a','+bitexact',str(path)],check=True)
   files.append({'file':path.name,'bytes':path.stat().st_size,'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'mime':'audio/ogg' if fmt=='ogg' else 'audio/mpeg'})
 return {'duration':round(len(a)/SR,5),'channels':channels,'peak':float(np.max(np.abs(a))),'rms':float(np.sqrt(np.mean(a*a))),'seam_step':float(np.max(np.abs(a[-1]-a[0]))) if music else None,'files':files}
def main():
 OUT.mkdir(parents=True,exist_ok=True);items={}
 from author_score import render_orchestra
 for name,a in render_orchestra(SCORE).items():items[name]=export(name,a,True)
 for kind,count in [('step-stone',2),('step-wood',2),('miss',2),('metal-hit',2),('stone-hit',2),('block',2),('dodge',2),('hurt',1),('power',1),('warning',1),('release',1),('broken',1),('interact',1),('victory',1)]:
  for i in range(count):items[f'{kind}-{i+1}']=export(f'{kind}-{i+1}',sfx(kind,i))
 for kind in ['name-call','door-refuse','mechanism','carillon-call']:items[kind+'-1']=export(kind+'-1',sfx(kind))
 manifest={'schemaVersion':1,'title':SCORE['title'],'license':'Original composition and SFX CC0-1.0; recorded instrument samples under GeneralUser GS 2.0 licence (GENERALUSER-LICENSE.txt)','source':'score.json + source/audio/partition.json + scripts/author_score.py + scripts/author_audio.py','production':SCORE['production'],'loopSeconds':SCORE['loop_seconds'],'stems':{k:items[k] for k in ('exploration','tension','percussion')},'effects':{k:v for k,v in items.items() if k not in ('exploration','tension','percussion')},'totalBytes':sum(f['bytes'] for item in items.values() for f in item['files'])}
 (OUT/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
 prov={'license':manifest['license'],'copyright':'Original project score and SFX; music rendered offline with GeneralUser GS sampled instruments by S. Christian Collins and credited authors. Source and licence retained in source/audio.','authors':'Les Royaumes de l’Éclipse project; instrument samples credited separately','seed':SEED,'score_sha256':hashlib.sha256((OUT/'score.json').read_bytes()).hexdigest(),'generator_sha256':hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),'orchestration_sha256':hashlib.sha256(Path(__file__).with_name('author_score.py').read_bytes()).hexdigest(),'ffmpeg':subprocess.check_output(['ffmpeg','-version'],text=True).splitlines()[0],'sampleRate':SR,'totalExportedBytes':manifest['totalBytes'],'scope':'Offline instrument rendering and original synthesis; decoded media analysis. No live orchestra, voice acting, physical-device mix or AAA acceptance claimed.'}
 (OUT/'PROVENANCE.json').write_text(json.dumps(prov,ensure_ascii=False,indent=2)+'\n');print(json.dumps({'files':len(items),'bytes':manifest['totalBytes'],'peak':max(i['peak'] for i in items.values()),'music_seam_steps':{k:items[k]['seam_step'] for k in ('exploration','tension','percussion')}},indent=2))
if __name__=='__main__':main()
