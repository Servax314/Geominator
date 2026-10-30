"""Rebuild spaced displays of separate actual flags (not combined territorial flags).
Sources are retained in site/vendor/constituent-flags. Rasterise at 384px and
refresh the WebP manifest and reviewed audit fingerprints after reviewing changes.
"""
import pathlib,re,xml.etree.ElementTree as ET
root=pathlib.Path(__file__).resolve().parents[1]
ET.register_namespace('','http://www.w3.org/2000/svg')
for code,parts in [('sh',['sh-hl','sh-ac','sh-ta']),('bq',['bq-bo','bq-se','bq-sa'])]:
 if code=='sh':
  (root/'site/vendor/flags/sh.svg').write_bytes((root/'site/vendor/constituent-flags/sh-hl.svg').read_bytes())
  continue
 display=ET.Element('{http://www.w3.org/2000/svg}svg',{'viewBox':'0 0 640 480'})
 for i,part in enumerate(parts):
  node=ET.parse(root/f'site/vendor/constituent-flags/{part}.svg').getroot()
  if 'viewBox' not in node.attrib:node.set('viewBox','0 0 '+node.get('width')+' '+node.get('height'))
  node.set('x',str(i*216));node.set('y','162');node.set('width','208');node.set('height','156')
  for e in node.iter():
   for key,val in list(e.attrib.items()):
    if key=='id':e.set(key,part+'-'+val)
    elif 'url(' in val or key.endswith('href'):e.set(key,re.sub(r'#([A-Za-z_][\w.-]*)',lambda m:'#'+part+'-'+m[1],val))
  display.append(node)
 (root/f'site/vendor/flags/{code}.svg').write_text(ET.tostring(display,encoding='unicode')+'\n')
