"""Static proof-page links and responsive layout, without a GPU."""
from pathlib import Path
from html.parser import HTMLParser
import json
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[3];page=ROOT/'docs/passage-des-noms/fabrication.html';links=[]
class Links(HTMLParser):
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  for field in ('src','href'):
   v=a.get(field,'')
   if v.startswith(('./','../')):links.append(v)
Links().feed(page.read_text())
for v in links:assert (page.parent/v.split('?')[0]).exists(),v
rows=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-gpu','--disable-software-rasterizer'])
 for w,h in [(320,568),(390,844),(1366,768)]:
  p=b.new_page(viewport={'width':w,'height':h});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.goto('http://127.0.0.1:8765/passage-des-noms/fabrication.html');assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
  assert not errors,errors;rows.append({'viewport':[w,h],'status':'PASS'});p.close()
 b.close()
(ROOT/'refonte/2026/preuves/comparison-dom.json').write_text(json.dumps({'version':(ROOT/'refonte/2026/VERSION').read_text().strip(),'status':'PASS','local_links':links,'viewports':rows,'scope':'Local file targets and DOM layout only; historical and current media scope identified in captions.'},ensure_ascii=False,indent=2)+'\n')
print('PASS comparison page:',len(links),'local targets, 3 viewports without GPU')
