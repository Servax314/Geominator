"""Refresh the initial landmark collection from Wikimedia structured metadata.
Requires Python 3 and Pillow. Existing original downloads are cached outside the repo.
Photo membership is explicit in the seed below; no runtime third-party requests.
"""
import concurrent.futures,hashlib,html,io,json,pathlib,re,time,urllib.parse,urllib.request
from PIL import Image,ImageOps
ROOT=pathlib.Path(__file__).resolve().parents[1]
CACHE=pathlib.Path('/tmp/geominator-landmark-asset-cache');CACHE.mkdir(exist_ok=True)
UA='GeominatorEducationalLandmarks/1.0 (Wikimedia attribution and reusable photo research)'
# Stable numeric IDs are independent of answer names. Never reorder this seed; append new entries.
# Titles only locate source metadata.
SEED=[
('Eiffel Tower','Eiffel Tower','FRA','Europe','built',['Tour Eiffel','La tour Eiffel']),
('Colosseum','Colosseum','ITA','Europe','built',['Coliseum','Colisée','Colosseo','Roman Colosseum']),
('Taj Mahal','Taj Mahal','IND','Asia','built',['Taj-Mahal','Le Taj Mahal']),
('Great Wall of China','Great Wall of China','CHN','Asia','built',['Great Wall','Grande Muraille','Grande Muraille de Chine']),
('Giza pyramid complex','Pyramids of Giza','EGY','Africa','built',['Giza pyramids','Pyramides de Gizeh','Pyramides de Giza','Great Pyramids']),
('Al-Khazneh','Petra','JOR','Asia','built',['Pétra','Treasury of Petra','The Treasury','Al Khazneh']),
('Machu Picchu','Machu Picchu','PER','South America','built',['Machu-Picchu']),
('Christ the Redeemer (statue)','Christ the Redeemer','BRA','South America','built',['Cristo Redentor','Christ Rédempteur','Le Christ Rédempteur','Christ of Rio']),
('Statue of Liberty','Statue of Liberty','USA','North America','built',['Statue de la Liberté','Liberty Enlightening the World']),
('Sydney Opera House','Sydney Opera House','AUS','Oceania','built',['Sydney Opera','Opéra de Sydney','Opera de Sydney']),
('Sagrada Família','Sagrada Família','ESP','Europe','built',['Sagrada Familia','La Sagrada Familia','Basilica of the Sagrada Familia']),
('Big Ben','Big Ben','GBR','Europe','built',['Elizabeth Tower','Tour Elizabeth','Clock Tower of Westminster']),
('Acropolis of Athens','Acropolis of Athens','GRC','Europe','built',['Acropolis','Acropole','Acropole d’Athènes','Athenian Acropolis','Parthenon','Parthénon']),
('Angkor Wat','Angkor Wat','KHM','Asia','built',['Angkor Vat','Angkor-Wat','Angkor']),
('Burj Khalifa','Burj Khalifa','ARE','Asia','built',['Burj Dubai','Burj Khalifah']),
('Golden Gate Bridge','Golden Gate Bridge','USA','North America','built',['Golden Gate','Pont du Golden Gate']),
('Mount Rushmore','Mount Rushmore','USA','North America','built',['Mont Rushmore','Mount Rushmore National Memorial']),
('Chichen Itza','Chichén Itzá','MEX','North America','built',['Chichen Itza','Chichén Itza','Chichen-Itza','El Castillo','Temple of Kukulcan']),
('Ahu Tongariki','Moai of Easter Island','CHL','Oceania','built',['Moai','Moaï','Moais','Moaïs','Easter Island statues','Statues de l’île de Pâques','Ahu Tongariki','Rapa Nui statues']),
('Stonehenge','Stonehenge','GBR','Europe','built',[]),
('Niagara Falls','Niagara Falls','CAN,USA','North America','natural',['Chutes du Niagara','Chutes de Niagara','Niagara']),
('Grand Canyon','Grand Canyon','USA','North America','natural',['Grand Canyon du Colorado','Grand Canyon of the Colorado']),
('Victoria Falls','Victoria Falls','ZMB,ZWE','Africa','natural',['Chutes Victoria','Mosi-oa-Tunya','Mosi oa Tunya']),
('Iguazu Falls','Iguazu Falls','ARG,BRA','South America','natural',['Iguazú Falls','Iguaçu Falls','Chutes d’Iguazú','Chutes d’Iguaçu','Chutes d’Iguazu','Iguazu','Iguacu','Cataratas del Iguazú']),
('Mount Everest','Mount Everest','NPL,CHN','Asia','natural',['Everest','Mont Everest','Sagarmatha','Sagarmāthā','Chomolungma','Qomolangma']),
('Mount Fuji','Mount Fuji','JPN','Asia','natural',['Fuji','Mont Fuji','Fujiyama','Fuji-san','Fujisan']),
('Uluru','Uluru','AUS','Oceania','natural',['Ayers Rock','Uluru Ayers Rock']),
('Great Barrier Reef','Great Barrier Reef','AUS','Oceania','natural',['Grande Barrière de corail','Grande Barrière','The Great Barrier Reef']),
('Table Mountain','Table Mountain','ZAF','Africa','natural',['Montagne de la Table','Tafelberg']),
('Mount Kilimanjaro','Mount Kilimanjaro','TZA','Africa','natural',['Kilimanjaro','Kilimandjaro','Mont Kilimandjaro']),
('Matterhorn','Matterhorn','CHE,ITA','Europe','natural',['Mont Cervin','Cervin','Monte Cervino','Cervino']),
('Mount Vesuvius','Mount Vesuvius','ITA','Europe','natural',['Vesuvius','Vésuve','Mont Vésuve','Vesuvio']),
('Ha Long Bay','Ha Long Bay','VNM','Asia','natural',['Halong Bay','Hạ Long Bay','Baie d’Ha Long','Baie de Ha Long','Baie d’Halong','Halong']),
('Tianzi Mountain','Zhangjiajie','CHN','Asia','natural',['Tianzi Mountain','Tianzi Mountains','Monts Tianzi','Mont Tianzi','Zhangjiajie mountains','Wulingyuan']),
("Giant's Causeway","Giant’s Causeway",'GBR','Europe','natural',["Giant's Causeway",'Chaussée des Géants','Giant Causeway']),
('Salar de Uyuni','Salar de Uyuni','BOL','South America','natural',['Uyuni Salt Flat','Uyuni Salt Flats','Salar d’Uyuni','Désert de sel d’Uyuni','Uyuni']),
('Lake Baikal','Lake Baikal','RUS','Asia','natural',['Baikal','Baïkal','Lac Baïkal','Lac Baikal']),
('Serengeti National Park','Serengeti','TZA','Africa','natural',['Serengeti National Park','Parc national du Serengeti','Sérengéti']),
('Perito Moreno Glacier','Perito Moreno Glacier','ARG','South America','natural',['Perito Moreno','Glacier Perito Moreno','Glaciar Perito Moreno']),
('Mount Bromo','Mount Bromo','IDN','Asia','natural',['Bromo','Mont Bromo','Gunung Bromo'])
]

def get(url):
 key=hashlib.sha256(url.encode()).hexdigest();p=CACHE/key
 if p.exists():return p.read_bytes()
 for attempt in range(3):
  try:
   data=urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':UA}),timeout=60).read();p.write_bytes(data);return data
  except Exception:
   if attempt==2:raise
   time.sleep(1+attempt)
def api(host,**kwargs):return json.loads(get('https://'+host+'/w/api.php?'+urllib.parse.urlencode(dict(format='json',**kwargs))))
def clean(value):return html.unescape(re.sub('<[^>]+>','',value or '')).strip()
def batch(seq,n=15):
 for i in range(0,len(seq),n):yield seq[i:i+n]
def main():
 pages={}
 for group in batch(SEED):
  res=api('en.wikipedia.org',action='query',titles='|'.join(x[0] for x in group),prop='pageprops|pageimages|coordinates',piprop='name',coprimary='primary',redirects=1)
  for p in res['query']['pages'].values():pages[p['title']]=p
  for red in res['query'].get('redirects',[]):pages[red['from']]=pages[red['to']]
 entities={}
 for group in batch(list(pages.values()),20):
  ids=list(dict.fromkeys(p['pageprops']['wikibase_item'] for p in group))
  entities.update(api('www.wikidata.org',action='wbgetentities',ids='|'.join(ids),props='claims')['entities'])
 pages['Great Barrier Reef']['pageimage']='Heart Reef and Lagoon Great Barrier Reef.jpg'
 pages['Tianzi Mountain']['pageimage']='1 tianzishan wulingyuan zhangjiajie 2012.jpg'
 pages['Lake Baikal']['pageimage']='Panorama of lake Baikal.jpg'
 imageinfo={}
 for group in batch(list(pages.values())):
  names=list(dict.fromkeys('File:'+p['pageimage'] for p in group))
  for p in api('commons.wikimedia.org',action='query',titles='|'.join(names),prop='imageinfo',iiprop='url|extmetadata|size',iiurlwidth=960)['query']['pages'].values():
   imageinfo[p['title']]=p['imageinfo'][0]
 result=[];audit=[]
 for i,(title,name,country,region,kind,aliases) in enumerate(SEED,1):
  p=pages[title];qid=p['pageprops']['wikibase_item'];claims=entities[qid]['claims'];coords=claims.get('P625',[])
  chosen=next((x for x in coords if x.get('rank')=='preferred'),coords[0] if coords else None)
  coordinate=chosen['mainsnak']['datavalue']['value'] if chosen else p['coordinates'][0]
  point=[coordinate.get('longitude',coordinate.get('lon')),coordinate.get('latitude',coordinate.get('lat'))]
  info=imageinfo['File:'+p['pageimage'].replace('_',' ')];meta=info['extmetadata']
  license=clean(meta.get('LicenseShortName',{}).get('value'));licenseUrl=clean(meta.get('LicenseUrl',{}).get('value')).replace('http://creativecommons.org/','https://creativecommons.org/').replace('http://artlibre.org/','https://artlibre.org/')
  if license in ['Public domain','CC0']:licenseUrl=licenseUrl or ('https://creativecommons.org/publicdomain/zero/1.0/' if license=='CC0' else 'https://commons.wikimedia.org/wiki/Commons:Licensing')
  assert license and licenseUrl,(name,license,meta.keys())
  assert any(x in license.lower() for x in ['cc by','cc0','public domain','fal']), (name,license)
  author=clean(meta.get('Artist',{}).get('value'));assert author,name
  url=info.get('thumburl') or info['url'];data=get(url)
  image=ImageOps.exif_transpose(Image.open(io.BytesIO(data)));image.thumbnail((900,700))
  if image.mode!='RGB':image=image.convert('RGB')
  src=f'landmarks/photos/{i:04d}.webp';out=ROOT/'site'/src;image.save(out,'WEBP',quality=76,method=6)
  for quality in [70,64,58]:
   if out.stat().st_size<=100000:break
   image.save(out,'WEBP',quality=quality,method=6)
  while out.stat().st_size>100000:
   image.thumbnail((int(image.width*.9),int(image.height*.9)))
   image.save(out,'WEBP',quality=70,method=6)
  record={'id':f'lm:{i:04d}','name':name,'aliases':list(dict.fromkeys([name,*aliases])),'point':point,'countryIds':country.split(','),'region':region,'kind':kind,'image':{'src':src,'author':author,'license':license,'licenseUrl':licenseUrl,'sourceUrl':info['descriptionurl'],'width':image.width,'height':image.height,'changes':'Resized and converted to WebP; no content alterations.'},'locationSource':'https://www.wikidata.org/wiki/'+qid}
  if name=='Great Barrier Reef':record['note']='The photo shows Heart Reef, part of the Great Barrier Reef. The map uses a representative point in the reef system.'
  if name=='Great Wall of China':record['note']='The map marker identifies a representative section near Beijing.'
  if name=='Moai of Easter Island':record['note']='The map marker and photo show Ahu Tongariki on Rapa Nui (Easter Island).'
  if name=='Zhangjiajie':record['note']='The map marker and photo show the Tianzi Mountain area of Wulingyuan.'
  record['image']['version']=hashlib.sha256(out.read_bytes()).hexdigest()[:12]
  result.append(record);audit.append({'id':record['id'],'wikidata':qid,'wikipediaTitle':p['title'],'fileTitle':p['pageimage'],'imageUrl':info['url'],'thumbnailUrl':url,'downloadSha256':hashlib.sha256(data).hexdigest(),'webpSha256':hashlib.sha256(out.read_bytes()).hexdigest(),'commonsMetadata':meta})
  print(i,name,license,point,out.stat().st_size,flush=True)
 source={'selection':'landmarks-v1','retrieved':'2026-12-07','policy':'An initial handpicked world collection of 20 built landmarks and 20 natural places. It is a learning selection, not an exhaustive inventory or population ranking. Multi-country landmarks accept all listed countries as context. Map points identify a representative named site for extensive features.','coordinates':'Wikidata P625 structured coordinates (CC0), with Wikipedia primary article coordinates as fallback.','photos':'Bundled Wikimedia Commons photographs with per-image author, source, reuse license and conversion notice. No runtime image search or generated photos.','references':['https://www.wikidata.org/wiki/Wikidata:Licensing','https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia','https://whc.unesco.org/en/list/509/','https://whc.unesco.org/en/list/303/','https://whc.unesco.org/en/list/640/','https://whc.unesco.org/en/list/154/']}
 (ROOT/'site/landmark-data.json').write_text(json.dumps({'source':source,'landmarks':result},ensure_ascii=False,indent=2)+'\n')
 (ROOT/'data/landmark-image-provenance.json').write_text(json.dumps({'retrieved':source['retrieved'],'images':audit},ensure_ascii=False,indent=2)+'\n')
 print('COMPLETE',len(result),'landmarks',sum((ROOT/'site'/x['image']['src']).stat().st_size for x in result),'photo bytes')
if __name__=='__main__':main()
