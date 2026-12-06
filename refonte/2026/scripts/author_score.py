"""Original chamber score, rendered offline with FluidSynth + GeneralUser GS.
No synth library, MIDI, SoundFont, network or API is used by the browser.
The SoundFont's own licence remains in source/audio; it is not claimed CC0.
"""
from pathlib import Path
import ctypes as C,ctypes.util,hashlib,json
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
SOUNDFONT=ROOT/'source/audio/GeneralUser-GS.sf2'
EXPECTED='9575028c7a1f589f5770fccc8cff2734566af40cd26ed836944e9a5152688cfe'
def library():
 lib=C.CDLL(ctypes.util.find_library('fluidsynth'))
 signatures={
  'new_fluid_settings':([],C.c_void_p),'fluid_settings_setnum':([C.c_void_p,C.c_char_p,C.c_double],C.c_int),
  'fluid_settings_setint':([C.c_void_p,C.c_char_p,C.c_int],C.c_int),'new_fluid_synth':([C.c_void_p],C.c_void_p),
  'fluid_synth_sfload':([C.c_void_p,C.c_char_p,C.c_int],C.c_int),
  'fluid_synth_program_change':([C.c_void_p,C.c_int,C.c_int],C.c_int),
  'fluid_synth_cc':([C.c_void_p,C.c_int,C.c_int,C.c_int],C.c_int),
  'fluid_synth_noteon':([C.c_void_p,C.c_int,C.c_int,C.c_int],C.c_int),
  'fluid_synth_noteoff':([C.c_void_p,C.c_int,C.c_int],C.c_int),
  'fluid_synth_write_float':([C.c_void_p,C.c_int,C.c_void_p,C.c_int,C.c_int,C.c_void_p,C.c_int,C.c_int],C.c_int),
  'delete_fluid_synth':([C.c_void_p],None),'delete_fluid_settings':([C.c_void_p],None),
 }
 for name,(args,result) in signatures.items():getattr(lib,name).argtypes=args;getattr(lib,name).restype=result
 return lib
def render(score,events,instruments):
 assert hashlib.sha256(SOUNDFONT.read_bytes()).hexdigest()==EXPECTED,'Unverified SoundFont'
 lib=library();settings=lib.new_fluid_settings();lib.fluid_settings_setnum(settings,b'synth.sample-rate',score['sample_rate']);lib.fluid_settings_setnum(settings,b'synth.gain',.4)
 lib.fluid_settings_setnum(settings,b'synth.reverb.room-size',.70);lib.fluid_settings_setnum(settings,b'synth.reverb.damp',.35);lib.fluid_settings_setnum(settings,b'synth.reverb.level',.23)
 lib.fluid_settings_setint(settings,b'synth.chorus.active',0);synth=lib.new_fluid_synth(settings)
 try:
  assert lib.fluid_synth_sfload(synth,str(SOUNDFONT).encode(),1)>=0
  for ch,program,pan,level in instruments:
   lib.fluid_synth_program_change(synth,ch,program);lib.fluid_synth_cc(synth,ch,10,pan);lib.fluid_synth_cc(synth,ch,7,level)
  sr=score['sample_rate'];length=int(score['loop_seconds']*sr);schedule=[]
  # Render three cycles, then take the middle: sustained releases and room tails
  # already cross the loop seam, rather than fading the music to zero each lap.
  for cycle in range(3):
   for at,dur,ch,note,vel in events:
    start=int((at+cycle*score['loop_seconds'])*sr);end=start+int(dur*sr)
    schedule.extend([(start,1,ch,note,vel),(end,0,ch,note,0)])
  schedule.sort();output=np.zeros((length*3,2),dtype=np.float32);cursor=0
  def block(end):
   nonlocal cursor
   while cursor<end:
    count=min(2048,end-cursor);left=np.empty(count,dtype=np.float32);right=np.empty(count,dtype=np.float32)
    assert lib.fluid_synth_write_float(synth,count,left.ctypes.data,0,1,right.ctypes.data,0,1)==0
    output[cursor:cursor+count,0]=left;output[cursor:cursor+count,1]=right;cursor+=count
  for frame,on,ch,note,vel in schedule:
   if frame>=len(output):break
   block(frame)
   if on:lib.fluid_synth_noteon(synth,ch,note,vel)
   else:lib.fluid_synth_noteoff(synth,ch,note)
  block(len(output));return output[length:2*length].astype(np.float64)
 finally:lib.delete_fluid_synth(synth);lib.delete_fluid_settings(settings)
def render_orchestra(score):
 events=[];tension=[];percussion=[];written={}
 # Slow adult chamber ensemble: cello + inner strings, plucked harp and a
 # sparse piano/name phrase. Lower voices move by common tones, not block pads.
 for bar,chord in enumerate(score['chords_midi']):
  start=bar*8
  events.append((start,7.3,0,chord[0]-12,48))
  for i,key in enumerate(chord[1:]):events.append((start+.15+i*.08,6.8,1,key,34+i*3))
  for i,key in enumerate([chord[0]+12,chord[1]+12,chord[2]+12,chord[1]+12]):events.append((start+.4+i*1.35,2.7,2,key,47 if i==0 else 34))
  # A separate, dynamically mixed bowing/low horn line. Its four-note
  # subdivisions build pressure while leaving all attack warnings uncovered.
  for beat in range(8):
   key=chord[beat%2]+12;tension.append((start+beat,.60 if beat%2 else .82,0,key,37 if beat%2 else 52))
  tension.append((start+4.4,2.8,1,chord[0],42))
  if bar in (1,3,5):tension.append((start+5.0,2.5,2,chord[2]+19,36))
  # Real sampled timpani / muted drum. Avoid a continuous martial loop.
  for at,vel in [(0,57),(3.0,34),(5.5,43)]:percussion.append((start+at,.8,0,38 if bar%2==0 else 45,vel))
  for at,vel in [(1.5,33),(6.75,28)]:percussion.append((start+at,.3,9,41,vel))
 for start in [2.4,18.4,34.4]:
  for i,key in enumerate(score['motif_midi']):events.append((start+i*1.16,2.1,3,key+12,57-i*6))
 # Original reply remains incomplete until resolution, which is an event cue.
 instruments={
  'exploration':[(0,42,45,95),(1,48,80,74),(2,46,74,79),(3,0,56,80)],
  'tension':[(0,45,76,86),(1,60,44,74),(2,40,82,72)],
  'percussion':[(0,47,60,82),(9,0,70,62)],
 }
 data={}
 for name,notes in [('exploration',events),('tension',tension),('percussion',percussion)]:
  data[name]=render(score,notes,instruments[name]);written[name]={'instruments':[{'channel':ch,'gm_program_zero_based':p,'pan':pan,'level':vol} for ch,p,pan,vol in instruments[name]],'notes':[{'at':at,'seconds':dur,'channel':ch,'midi':key,'velocity':vel} for at,dur,ch,key,vel in notes]}
 (ROOT/'source/audio/partition.json').write_text(json.dumps({'title':score['title'],'composition_license':'CC0-1.0','sample_license':'GeneralUser GS 2.0; see GeneralUser-GS-LICENSE.txt','sample_rate':score['sample_rate'],'seconds':score['loop_seconds'],'stems':written},ensure_ascii=False,indent=2)+'\n')
 return data
