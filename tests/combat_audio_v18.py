"""Real OfflineAudio PCM for contact materials, voice ownership and silence."""
from pathlib import Path
import ast,json
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
tree=ast.parse((ROOT/'tests/encounter_presentation_v16.py').read_text())
bootstrap=next(ast.literal_eval(node.value) for node in tree.body if isinstance(node,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='bootstrap' for t in node.targets))
html='<script>'+bootstrap+"let hero='lame';"+'</script>'
for name in ['story-audio.js','encounter-presentation-v16.js','combat-audio-v18.js']:
 html+='<script>'+(ROOT/'src'/name).read_text()+'</script>'
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-gpu','--disable-software-rasterizer'])
 page=browser.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(html)
 page.evaluate('''window.renderContact=async function(type,volume=1,count=1){
  audio=new OfflineAudioContext(2,48000*1.2,48000);soundscape=null;soundOn=true;state='playing';localProfile.settings={volume,music:0};
  const s=initSoundscape(),target={x:8,z:0,hp:75,type:type==='guard'?'sentinel':type.startsWith('boss-')?'boss':type,...(type.startsWith('boss-')?{authoredBoss:{role:type.slice(5)}}:{})},before=JSON.stringify(target);let voice=null;
  for(let i=0;i<count;i++)voice=playCombatContactSoundV18(target,30,type==='guard')||voice;
  const atStart=s.sfxVoices.size,kind=voice?.contactMaterial,rendered=await audio.startRendering();let peak=0,crossings=0;const energy=[0,0];
  for(let c=0;c<2;c++){const data=rendered.getChannelData(c);for(let i=0;i<data.length;i++){peak=Math.max(peak,Math.abs(data[i]));energy[c]+=data[i]*data[i];if(c===0&&i&&data[i]*data[i-1]<0)crossings++;}}
  return{kind,peak,crossings,energy,atStart,created:s.sfxCreated,disposed:s.sfxDisposed,remaining:s.sfxVoices.size,dropped:s.sfxDropped,unchanged:JSON.stringify(target)===before};
 };void 0;''')
 results=[page.evaluate('(type)=>renderContact(type)',kind) for kind in ['warden','sentinel','porter','duelist','shade','guard']]
 assert {r['kind'] for r in results}=={'ceramic','metal','stone','cloth','void','guard'},results
 for row in results:
  assert .0001<row['peak']<.5 and row['energy'][1]>row['energy'][0]*15,row
  assert row['created']==row['disposed']==1 and row['remaining']==0 and row['unchanged'],row
 assert len({r['crossings'] for r in results})==6,results
 bosses=[page.evaluate('(type)=>renderContact(type)',kind) for kind in ['boss-bell','boss-root','boss-abyss']]
 assert [r['kind'] for r in bosses]==['metal','stone','void'] and all(r['created']==r['disposed']==1 and r['unchanged'] for r in bosses),bosses
 guard=page.evaluate('renderContact("guard",1,100)');assert guard['created']==1,guard
 dense=page.evaluate('renderContact("sentinel",1,100)');assert dense['atStart']==16 and dense['dropped']==84 and dense['created']==dense['disposed']==16,dense
 mute=page.evaluate('renderContact("warden",0)');assert mute['peak']==0 and mute['created']==0,mute
 page.evaluate('audio=new OfflineAudioContext(2,48000,48000);soundscape=null;localProfile.settings={volume:1,music:0};')
 assert page.evaluate("playCombatContactSoundV18({x:0,z:0},0)===null&&playCombatContactSoundV18({x:0,z:0},NaN)===null")
 page.evaluate("state='paused'");assert page.evaluate("playCombatContactSoundV18({x:0,z:0},20)===null")
 assert not errors,errors;browser.close()
Path('/tmp/combat-audio-v18-report.json').write_text(json.dumps({'materials':results,'bosses':bosses,'dense':dense,'guard':guard,'mute':mute,'scope':'PCM/CPU only, not physical listening'},indent=2)+'\n')
print('PASS contact audio: six actual PCM timbres, one voice per contact, directional stereo, guard throttle,16-voice cap, expiry, silence, pause and immutable gameplay.')
