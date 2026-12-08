"""Append/resume the explicit 200-landmark photo collection.

Edit data/landmark-expansion-manifest.json; stable IDs are explicit and must not be
reassigned. Existing runtime records/photos are retained verbatim (apart from the
new tier label). Downloads use a /tmp cache; each successfully completed new
record checkpoints independently, so a failed source never discards other work.
Requires Python 3 and Pillow. No network access is needed during site builds.
"""
import argparse,concurrent.futures,hashlib,html,io,json,pathlib,re,time,urllib.parse,urllib.request
from PIL import Image,ImageOps
ROOT=pathlib.Path(__file__).resolve().parents[1]
CACHE=pathlib.Path('/tmp/geominator-landmark-asset-cache');CACHE.mkdir(exist_ok=True)
UA='GeominatorEducationalLandmarks/2.0 (Wikimedia reusable photo attribution research)'

def get(url):
 p=CACHE/hashlib.sha256(url.encode()).hexdigest()
 if p.exists():return p.read_bytes()
 for attempt in range(3):
  try:
   data=urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':UA}),timeout=45).read();p.write_bytes(data);return data
  except Exception:
   if attempt==2:raise
   time.sleep(2+attempt*3)
def api(host,**kwargs):return json.loads(get('https://'+host+'/w/api.php?'+urllib.parse.urlencode(dict(format='json',**kwargs))))
def clean(value):return html.unescape(re.sub('<[^>]+>','',value or '')).strip()
def batches(seq,n=15):
 for i in range(0,len(seq),n):yield seq[i:i+n]
def read(file,default):
 p=ROOT/file;return json.loads(p.read_text()) if p.exists() else default
def atomic(file,value):
 p=ROOT/file;tmp=p.with_suffix(p.suffix+'.tmp');tmp.write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n');tmp.replace(p)

# Additional common names beyond article/Wikidata English and French labels.
ALIASES={
 'lm:0041':['Mont Saint Michel','Le Mont Saint Michel','Mont-Saint-Michel Abbey','Abbaye du Mont-Saint-Michel'],
 'lm:0042':['Versailles','Château de Versailles'], 'lm:0043':['The Louvre','Musée du Louvre','Louvre Museum'],
 'lm:0044':['Notre Dame','Notre-Dame','Notre Dame Cathedral','Notre-Dame Cathedral'],
 'lm:0045':['Arc de Triomphe de l’Étoile','Triumphal Arch'],
 'lm:0046':['Tower of Pisa','Tour de Pise','Torre di Pisa'], 'lm:0047':['Saint Peter’s Basilica','Basilique Saint-Pierre','St Peters Basilica','Basilica San Pietro'],
 'lm:0048':['Saint Mark’s Basilica','Basilique Saint-Marc','San Marco Basilica'],
 'lm:0049':['Duomo di Milano','Duomo of Milan','Dôme de Milan','Cathédrale de Milan'],
 'lm:0050':['Alhambra Palace','Alhambra de Grenade'], 'lm:0051':['Buckingham','Palais de Buckingham'],
 'lm:0052':['Pont de la Tour'], 'lm:0053':['Château d’Édimbourg'], 'lm:0054':['Neuschwanstein','Château de Neuschwanstein'],
 'lm:0055':['Porte de Brandebourg','Brandenburger Tor'], 'lm:0056':['Kölner Dom','Cathédrale de Cologne'],
 'lm:0058':['Château de Prague','Pražský hrad'], 'lm:0059':['St Basil’s Cathedral','Saint Basil Cathedral','Cathédrale Saint-Basile','Saint-Basile-le-Bienheureux'],
 'lm:0060':['Sainte-Sophie','Aya Sofya','Ayasofya'], 'lm:0061':['Sultan Ahmed Mosque','Mosquée bleue','Sultanahmet Mosque'],
 'lm:0062':['Abu Simbel Temples','Abou Simbel','Abou-Simbel'], 'lm:0063':['Karnak Temple','Temple de Karnak'],
 'lm:0064':['Mosquée Hassan II','Grande Mosquée Hassan II'], 'lm:0065':['Mosquée de Djenné','Grande mosquée de Djenné'],
 'lm:0067':['Seattle Space Needle'], 'lm:0068':['St Louis Arch','Saint Louis Arch','Arche de Saint-Louis'],
 'lm:0069':['Maison Blanche','The White House'], 'lm:0070':['US Capitol','Capitol','Capitole des États-Unis','Capitole de Washington'],
 'lm:0071':['Hollywood','Panneau Hollywood','Hollywood letters'], 'lm:0072':['Tour CN','CN Tower Toronto'],
 'lm:0073':['Teotihuacán','Pyramides de Teotihuacan'], 'lm:0074':['Temple de Borobudur'],
 'lm:0077':['Petronas Twin Towers','Tours Petronas','Tours jumelles Petronas'],
 'lm:0078':['Cité interdite','Palais impérial de Pékin','Imperial Palace Beijing'],
 'lm:0079':['Temple du Ciel','Tiantan'], 'lm:0080':['Terracotta Warriors','Armée de terre cuite','Guerriers de terre cuite','Terracotta Army of Qin Shi Huang'],
 'lm:0081':['Cappadoce'], 'lm:0082':['Grand Prismatic','Source Grand Prismatic'],
 'lm:0083':['Demi-dôme','Half-Dome'], 'lm:0084':['Vallée des Monuments'], 'lm:0085':['Antelope','Canyon Antelope'],
 'lm:0087':['Falaises de Moher'], 'lm:0088':['Falaises de Douvres','Dover cliffs'],
 'lm:0089':['Monte Bianco','Mont-Blanc'], 'lm:0090':['Salto Angel','Salto Ángel','Chutes Angel','Chute Angel','Kerepakupai Merú'],
 'lm:0091':['Tours de Paine','Torres del Paine National Park'], 'lm:0092':['Lencois Maranhenses','Parc national des Lençóis Maranhenses'],
 'lm:0093':['Mer Morte'], 'lm:0094':['Travertines of Pamukkale','Cotton Castle'],
 'lm:0095':['Météores','Monastères des Météores','Meteora Monasteries'], 'lm:0096':['Collines de chocolat'],
 'lm:0098':['Mount Aconcagua','Mont Aconcagua'], 'lm:0099':['Roraima','Monte Roraima'], 'lm:0100':['Mount McKinley','Mont McKinley','Mount Denali'],
 'lm:0101':['Potala','Palais du Potala'], 'lm:0102':['Osaka-jo','Château d’Osaka'], 'lm:0103':['Château de Himeji','White Heron Castle'],
 'lm:0104':['Fushimi Inari','Fushimi Inari Taisha','Sanctuaire Fushimi Inari'],
 'lm:0105':['Itsukushima','Miyajima Shrine','Miyajima Torii','Sanctuaire d’Itsukushima'],
 'lm:0106':['Gyeongbokgung','Palais Gyeongbokgung','Gyeongbok Palace'], 'lm:0107':['Dôme du Rocher','Qubbat al-Sakhra'],
 'lm:0108':['Sheikh Zayed Mosque','Grande Mosquée Cheikh Zayed','Mosquée Cheikh Zayed'], 'lm:0109':['Mosquée du Sultan Qaboos','Grande mosquée du Sultan Qabus'],
 'lm:0110':['Persépolis','Takht-e Jamshid'], 'lm:0111':['Naqsh e Jahan','Place Naghsh-e Jahan','Place de l’Imam','Imam Square'],
 'lm:0112':['Blue Mosque of Mazar-i-Sharif','Mosquée bleue de Mazar-e-Charif','Rawza-e-Sharif'],
 'lm:0113':['Badshahi','Mosquée Badshahi','Mosquée royale de Lahore'], 'lm:0114':['Temple d’Or','Harmandir Sahib','Darbar Sahib'],
 'lm:0115':['Palace of Winds','Palais des Vents'], 'lm:0116':['Amer Fort','Fort d’Amber','Fort d’Amer'],
 'lm:0117':['Fort Rouge','Lal Qila'], 'lm:0118':['Qutub Minar','Qutb Minaret'], 'lm:0119':['Temple du Lotus','Bahai Temple Delhi'],
 'lm:0120':['Bodnath','Bouddhanath','Boudha Stupa'], 'lm:0121':['Paro Taktsang','Taktsang','Tiger’s Nest','Nid du Tigre','Monastère de Taktsang'],
 'lm:0122':['Shwedagon','Pagode Shwedagon'], 'lm:0123':['Temple de l’Aube','Temple of Dawn'],
 'lm:0124':['Wat Rong Khun','Temple blanc','White Temple Chiang Rai'], 'lm:0125':['That Luang','Grand Stupa de Vientiane'],
 'lm:0126':['Grottes de Batu','Batu Cave'], 'lm:0127':['Temple de Prambanan','Candi Prambanan'],
 'lm:0128':['Daibutsu of Kamakura','Grand Bouddha de Kamakura','Kotoku-in','Kōtoku-in'],
 'lm:0130':['Régistan','Registan Square','Place du Régistan'], 'lm:0131':['Ruins of Carthage','Ruines de Carthage'],
 'lm:0132':['Ait Benhaddou','Aït-Ben-Haddou','Ksar Ait Ben Haddou'],
 'lm:0133':['Lalibela','Churches of Lalibela','Églises de Lalibela','Églises rupestres de Lalibela'],
 'lm:0134':['Grand Zimbabwe','Great Zimbabwe Ruins'], 'lm:0135':['Monument de la Renaissance africaine'],
 'lm:0136':['Notre-Dame de la Paix','Basilique Notre-Dame de la Paix','Yamoussoukro Basilica'],
 'lm:0137':['Île de Robben','Robben Island Prison'], 'lm:0139':['Cité de Carcassonne','Citadelle de Carcassonne'],
 'lm:0140':['Chambord','Chateau de Chambord'], 'lm:0141':['Guggenheim Bilbao','Musée Guggenheim de Bilbao'],
 'lm:0142':['Mezquita','Mezquita de Cordoba','Mosquée-cathédrale de Cordoue','Grande Mosquée de Cordoue'],
 'lm:0143':['Aqueduc de Ségovie','Aqueduc de Segovia'], 'lm:0144':['Torre de Belem','Tour de Belém','Tour de Belem'],
 'lm:0145':['Palais de Pena','Palácio da Pena'], 'lm:0146':['Tour de Londres'],
 'lm:0147':['Abbaye de Westminster'], 'lm:0148':['Cathédrale Saint-Paul','Saint Paul’s Cathedral'],
 'lm:0149':['Schönbrunn','Schonbrunn Palace','Château de Schönbrunn'], 'lm:0150':['Budapest Parliament','Parlement hongrois','Parlement de Budapest','Országház'],
 'lm:0151':['Barrage Hoover'], 'lm:0152':['Mémorial de Lincoln'], 'lm:0153':['Pont de Brooklyn'],
 'lm:0154':['Chateau Frontenac','Fairmont Le Château Frontenac'], 'lm:0155':['Canal de Panama'],
 'lm:0157':['Sanctuaire de Las Lajas','Las Lajas Shrine'], 'lm:0158':['Pink House','Maison Rose'],
 'lm:0159':['Cathédrale de Brasilia','Catedral de Brasília'], 'lm:0160':['Harbour Bridge','Pont du port de Sydney'],
 'lm:0161':['Pulpit Rock','Prekestolen','Chaire du Prêcheur'], 'lm:0162':['Geiranger Fjord','Fjord de Geiranger'],
 'lm:0163':['Jokulsarlon','Jökulsárlón Glacier Lagoon','Lagune de Jökulsárlón'], 'lm:0164':['Skogafoss','Chute de Skógafoss'],
 'lm:0165':['Plitvice','Lacs de Plitvice','Plitvice Lakes National Park'], 'lm:0166':['Gorges du Verdon','Grand Canyon du Verdon'],
 'lm:0167':['Étretat','Etretat','Falaises d’Étretat'], 'lm:0168':['Dune du Pilat','Dune du Pyla','Grande dune du Pilat'],
 'lm:0169':['Lac de Bled','Blejsko jezero'], 'lm:0170':['Three Peaks of Lavaredo','Drei Zinnen','Trois Cimes de Lavaredo'],
 'lm:0171':['Etna','Mont Etna','Mongibello'], 'lm:0172':['Grand Trou Bleu','Blue Hole Belize'],
 'lm:0173':['Arenal','Volcan Arenal'], 'lm:0174':['Chutes Havasu','Chute Havasu'], 'lm:0175':['Bryce Canyon National Park','Canyon de Bryce'],
 'lm:0176':['Fer à cheval du Colorado','Horseshoe Bend Arizona'], 'lm:0177':['Mont Rainier','Rainier','Tahoma'],
 'lm:0178':['Lac Moraine'], 'lm:0179':['Baie de Fundy'], 'lm:0180':['Volcan Cotopaxi'],
 'lm:0181':['Fitz Roy','Fitz-Roy','Mont Fitz Roy','Cerro Chaltén'], 'lm:0182':['Cano Cristales','Rivière aux cinq couleurs','River of Five Colors'],
 'lm:0183':['Cavernes de marbre','Cathédrale de marbre','Catedral de Marmol','Capillas de Mármol','Marble Cathedral'],
 'lm:0184':['Vinicunca','Montagne des sept couleurs','Montagne arc-en-ciel','Rainbow Mountain Peru'],
 'lm:0185':['Chutes Kaieteur','Chute Kaieteur'], 'lm:0186':['Canyon de la Fish River','Canyon de la rivière Fish'],
 'lm:0187':['Canyon de la Blyde River','Blyde Canyon','Motlatse Canyon'], 'lm:0188':['Allée des Baobabs','Baobab Avenue'],
 'lm:0189':['Tsingy de Bemaraha National Park','Tsingy du Bemaraha'], 'lm:0190':['Delta de l’Okavango','Okavango'],
 'lm:0191':['Ngorongoro','Cratère du Ngorongoro'], 'lm:0192':['Grottes de Jeita','Grotte de Jeita'],
 'lm:0193':['Wadi-Rum','Ouadi Rum','Vallée de la Lune'], 'lm:0194':['Komodo','Île de Komodo'],
 'lm:0195':['Vallée de Jiuzhaigou','Jiuzhai Valley'], 'lm:0196':['Rivière Li','Lijiang River','Li Jiang','Rivière Lijiang'],
 'lm:0197':['Piopiotahi','Fjord de Milford','Milford Fjord'], 'lm:0198':['Aoraki','Mount Cook','Mont Cook','Aoraki Mount Cook'],
 'lm:0199':['The Twelve Apostles','Douze Apôtres','12 Apostles','Twelve Apostles Australia'], 'lm:0200':['Bora-Bora']
}
# Explicit photo overrides are added here following visual review.
PHOTO_OVERRIDES={'lm:0078': 'Beijing Forbidden City Hall of Central Harmony terraces-20071018-RM-143613.jpg', 'lm:0108': 'Sheikh Zayed Mosque Silhouette.jpg', 'lm:0109': 'Sultan Qaboos Grand Mosque (19889998133).jpg', 'lm:0135': 'African Renaissance Monument Dakar 2025.jpg', 'lm:0136': 'Basilique notre Dame de la Paix de Yamoussoukro 1.jpg', 'lm:0200': 'Bora Bora (16542797633).jpg'}
# Extensive areas use representative points, not arbitrary photographs' camera locations.
NOTES={
 'lm:0062':'The map marker identifies the two Abu Simbel temples.',
 'lm:0081':'The map marker identifies the Göreme area of Cappadocia.',
 'lm:0091':'The map marker identifies the Torres del Paine mountain group.',
 'lm:0093':'The Dead Sea borders Jordan, Israel and the Palestinian West Bank.',
 'lm:0107':'The Dome of the Rock is in East Jerusalem; the country context follows the existing Palestine entry.',
 'lm:0131':'The map marker identifies the ancient archaeological site of Carthage.',
 'lm:0133':'The map marker identifies the rock-hewn church complex in Lalibela.',
 'lm:0139':'The map marker and photo identify the medieval fortified Cité de Carcassonne.',
 'lm:0155':'The map marker identifies the Miraflores Locks of the Panama Canal.',
 'lm:0175':'The map marker identifies the main Bryce Amphitheater.',
 'lm:0179':'The map marker identifies Hopewell Rocks on the Bay of Fundy.',
 'lm:0191':'The map marker identifies Ngorongoro Crater, within the wider conservation area.',
 'lm:0200':'Bora Bora is in French Polynesia; country context uses France.'
}
# Article title choices for a specific subject inside a larger named site.
TITLE_OVERRIDES={'lm:0081':'Göreme','lm:0139':'Cité de Carcassonne','lm:0155':'Miraflores (Panama)','lm:0179':'Hopewell Rocks','lm:0191':'Ngorongoro Crater'}

def main():
 parser=argparse.ArgumentParser();parser.add_argument('--ids',help='Comma-separated numeric IDs or lm: IDs to process');parser.add_argument('--refresh-new',action='store_true',help='Refresh selected records after visual/photo corrections; never refresh IDs1–40');args=parser.parse_args()
 manifest=read('data/landmark-expansion-manifest.json',{})['landmarks']
 runtime=read('site/landmark-data.json',{'source':{},'landmarks':[]});audit=read('data/landmark-image-provenance.json',{'retrieved':'2026-12-07','images':[]})
 records={r['id']:r for r in runtime['landmarks']};provenance={r['id']:r for r in audit['images']}
 selected=set('lm:'+v.removeprefix('lm:').zfill(4) for v in args.ids.split(',')) if args.ids else None
 todo=[r for r in manifest if int(r['id'].split(':')[1])>40 and (not selected or r['id'] in selected) and (args.refresh_new or r['id'] not in records)]
 for r in manifest:
  if r['id'] in records:records[r['id']]['tier']=r['tier']
 def checkpoint():
  runtime['landmarks']=[records[r['id']] for r in manifest if r['id'] in records]
  if len(runtime['landmarks'])==200:
   runtime['source'].update(selection='landmarks-200-v1',expansionSelection='landmarks-200-v1',expanded='2026-12-08',policy='A handpicked world collection of 200 landmarks: 100 Essential and 100 Further discoveries; 120 built landmarks and 80 natural places. Selected for recognition, geographic usefulness and distinctive photographs, not an exhaustive inventory. Extensive features use representative named sites. Multi-country contexts follow the listed countries.')
  atomic('site/landmark-data.json',runtime);audit['images']=[provenance[r['id']] for r in manifest if r['id'] in provenance];audit['expanded']='2026-12-08';atomic('data/landmark-image-provenance.json',audit)
 pages={};errors={}
 entityOverrides={'lm:0183':'Q5758501'}
 for group in batches([r for r in todo if r['id'] not in entityOverrides]):
  try:
   res=api('en.wikipedia.org',action='query',titles='|'.join(TITLE_OVERRIDES.get(r['id'],r['title']) for r in group),prop='pageprops|pageimages|coordinates',piprop='name',coprimary='primary',redirects=1)
   current={p['title']:p for p in res['query']['pages'].values()};redirect={r['from']:r['to'] for r in res['query'].get('redirects',[])};redirect.update({r['from']:r['to'] for r in res['query'].get('normalized',[])})
   for r in group:
    title=TITLE_OVERRIDES.get(r['id'],r['title']);seen=set()
    while title in redirect and title not in seen:seen.add(title);title=redirect[title]
    p=current.get(title)
    if not p or 'missing' in p or not p.get('pageprops',{}).get('wikibase_item'):errors[r['id']]='Missing page or entity: '+title;continue
    if r['id'] in PHOTO_OVERRIDES:p['pageimage']=PHOTO_OVERRIDES[r['id']]
    pages[r['id']]=p
   print('PAGES',len(pages),'errors',len(errors),flush=True)
  except Exception as e:
   for r in group:errors[r['id']]='Page batch: '+str(e)
 for r in todo:
  if r['id'] in entityOverrides:pages[r['id']]={'title':r['name'],'pageprops':{'wikibase_item':entityOverrides[r['id']]}}
 entities={}
 for group in batches(list(pages.values()),20):
  try:entities.update(api('www.wikidata.org',action='wbgetentities',ids='|'.join(dict.fromkeys(p['pageprops']['wikibase_item'] for p in group)),props='claims|labels',languages='en|fr')['entities'])
  except Exception as e:print('ENTITY ERROR',str(e),flush=True)
 for id,p in pages.items():
  claims=entities.get(p['pageprops']['wikibase_item'],{}).get('claims',{});pictures=[c['mainsnak'].get('datavalue',{}).get('value') for c in claims.get('P18',[])];pictures=[v for v in pictures if v]
  if pictures and (id in ['lm:0072','lm:0076','lm:0077','lm:0129','lm:0183'] or not p.get('pageimage') or p.get('pageimage','').lower().endswith('.svg')):p['pageimage']=pictures[0]
 infos={}
 for group in batches(list(pages.values())):
  try:
   res=api('commons.wikimedia.org',action='query',titles='|'.join(dict.fromkeys('File:'+p['pageimage'] for p in group if p.get('pageimage'))),redirects=1,prop='imageinfo',iiprop='url|extmetadata|size',iiurlwidth=960)
   for p in res['query']['pages'].values():
    if p.get('imageinfo'):infos[p['title']]=p['imageinfo'][0]
   for redirect in res['query'].get('redirects',[]):
    if redirect['to'] in infos:infos[redirect['from']]=infos[redirect['to']]
   print('PHOTOS METADATA',len(infos),flush=True)
  except Exception as e:print('PHOTO METADATA ERROR',str(e),flush=True)
 def fallbackPhoto(seed):
  query=seed['name']+' filetype:bitmap'
  if seed['id']=='lm:0155':query='Miraflores locks Panama filetype:bitmap'
  res=api('commons.wikimedia.org',action='query',generator='search',gsrsearch=query,gsrnamespace=6,gsrlimit=8,prop='imageinfo',iiprop='url|extmetadata|size',iiurlwidth=960)
  for candidate in sorted(res.get('query',{}).get('pages',{}).values(),key=lambda c:c.get('index',999)):
   title=candidate['title']
   if re.search(r'logo|map\b|diagram|flag|coat.of.arms|\.svg$',title,re.I):continue
   if not candidate.get('imageinfo'):continue
   info=candidate['imageinfo'][0];meta=info['extmetadata'];lic=clean(meta.get('LicenseShortName',{}).get('value'))
   if any(v in lic.lower() for v in ['cc by','cc0','public domain','fal']):return title.removeprefix('File:'),info
  raise ValueError('No suitable reusable photograph: '+seed['name'])
 def build(seed):
  id=seed['id'];p=pages[id];qid=p['pageprops']['wikibase_item'];entity=entities[qid];claims=entity['claims'];coords=claims.get('P625',[])
  chosen=next((x for x in coords if x.get('rank')=='preferred' and x['mainsnak'].get('snaktype')=='value'),next((x for x in coords if x['mainsnak'].get('snaktype')=='value'),None))
  coordinate=chosen['mainsnak']['datavalue']['value'] if chosen else p['coordinates'][0]
  point=[coordinate.get('longitude',coordinate.get('lon')),coordinate.get('latitude',coordinate.get('lat'))]
  assert all(isinstance(v,(float,int)) for v in point),(id,'invalid coordinates')
  fileTitle=p.get('pageimage','');info=infos.get('File:'+fileTitle.replace('_',' '))
  lic=clean((info or {}).get('extmetadata',{}).get('LicenseShortName',{}).get('value'))
  if not info or not any(v in lic.lower() for v in ['cc by','cc0','public domain','fal']) or re.search(r'logo|\.svg$',fileTitle,re.I):
   fileTitle,info=fallbackPhoto(seed)
  meta=info['extmetadata']
  license=clean(meta.get('LicenseShortName',{}).get('value'));licenseUrl=clean(meta.get('LicenseUrl',{}).get('value')).replace('http://creativecommons.org/','https://creativecommons.org/').replace('http://artlibre.org/','https://artlibre.org/')
  if license in ['Public domain','CC0']:licenseUrl=licenseUrl or ('https://creativecommons.org/publicdomain/zero/1.0/' if license=='CC0' else 'https://commons.wikimedia.org/wiki/Commons:Licensing')
  assert license and licenseUrl,(seed['name'],'license missing')
  assert any(x in license.lower() for x in ['cc by','cc0','public domain','fal']), (seed['name'],license)
  author=clean(meta.get('Artist',{}).get('value'));assert author,(seed['name'],'author missing')
  url=info.get('thumburl') or info['url'];data=get(url)
  image=ImageOps.exif_transpose(Image.open(io.BytesIO(data)));image.thumbnail((900,700))
  if image.mode!='RGB':image=image.convert('RGB')
  src=f'landmarks/photos/{int(id.split(":")[1]):04d}.webp';out=ROOT/'site'/src;image.save(out,'WEBP',quality=76,method=6)
  for quality in [70,64,58]:
   if out.stat().st_size<=100000:break
   image.save(out,'WEBP',quality=quality,method=6)
  while out.stat().st_size>100000:
   image.thumbnail((int(image.width*.9),int(image.height*.9)));image.save(out,'WEBP',quality=70,method=6)
  aliases=[seed['name'],seed['title'],p['title'],*[v['value'] for v in entity.get('labels',{}).values()],*ALIASES.get(id,[])]
  record={'id':id,'name':seed['name'],'aliases':list(dict.fromkeys(aliases)),'point':point,'countryIds':seed['countryIds'],'region':seed['region'],'kind':seed['kind'],'tier':seed['tier'],'image':{'src':src,'author':author,'license':license,'licenseUrl':licenseUrl,'sourceUrl':info['descriptionurl'],'width':image.width,'height':image.height,'changes':'Resized and converted to WebP; no content alterations.','version':hashlib.sha256(out.read_bytes()).hexdigest()[:12]},'locationSource':'https://www.wikidata.org/wiki/'+qid}
  if id in NOTES:record['note']=NOTES[id]
  audit={'id':id,'wikidata':qid,'wikipediaTitle':p['title'],'fileTitle':fileTitle,'imageUrl':info['url'],'thumbnailUrl':url,'downloadSha256':hashlib.sha256(data).hexdigest(),'webpSha256':hashlib.sha256(out.read_bytes()).hexdigest(),'commonsMetadata':meta}
  return record,audit
 eligible=[r for r in todo if r['id'] in pages and r['id'] not in errors]
 with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
  futures={pool.submit(build,r):r for r in eligible}
  for future in concurrent.futures.as_completed(futures):
   seed=futures[future]
   try:
    record,photo=future.result();records[record['id']]=record;provenance[record['id']]=photo;checkpoint();print('OK',record['id'],record['name'],(ROOT/'site'/record['image']['src']).stat().st_size,flush=True)
   except Exception as e:errors[seed['id']]=str(e);print('FAILED',seed['id'],seed['name'],str(e),flush=True)
 checkpoint()
 if errors:atomic('data/landmark-asset-build-errors.json',errors)
 else:(ROOT/'data/landmark-asset-build-errors.json').unlink(missing_ok=True)
 # Add newly resolved coordinates to the review manifest for locality research.
 for r in manifest:
  if r['id'] in records:r['point']=records[r['id']]['point']
 atomic('data/landmark-expansion-manifest.json',{'selection':'landmarks-200-v1','landmarks':manifest})
 print('COMPLETE',len(records),'records;',len(errors),'isolated errors',json.dumps(errors),flush=True)
 if errors:raise SystemExit(1)
if __name__=='__main__':main()
