"""Reviewed coastal-answer groups; regional fringe names count under one basin."""
import json,argparse,hashlib
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('marine');args=p.parse_args();marine=json.load(open(args.marine))['features'];water=json.loads(Path('dist/water-data.json').read_text())['features'];world=json.loads(Path('dist/countries.json').read_text())['countries']
ids={f['properties']['id'] for f in world};countries={i:{'coastalWaters':[],'coastalAlternatives':{}} for i in sorted(ids)};allwater={f['properties']['name']:f['properties']['id'] for f in water}
def body(name,cs):
 id=allwater.get(name,'oceans-'+name.lower().replace(' ','-'))
 for c in cs.split():
  if c not in ids:raise ValueError(c)
  countries[c]['coastalWaters'].append(id)
 return id
# Principal country/archipelago shorelines; distant dependencies do not add coastal answers.
body('Atlantic Ocean','USA CAN MEX BLZ GTM HND NIC CRI PAN COL VEN GUY SUR BRA URY ARG BHS ATG BRB DMA GRD KNA LCA VCT TTO DOM CUB HTI MAR ESH MRT SEN GMB GNB GIN SLE LBR CIV GHA TGO BEN NGA CMR GNQ GAB COG COD AGO NAM ZAF CPV STP PRT ESP FRA IRL GBR ISL NOR')
body('Pacific Ocean','USA CAN MEX GTM SLV HND NIC CRI PAN COL ECU PER CHL RUS CHN TWN JPN KOR PRK PHL VNM MYS BRN SGP IDN TLS AUS NZL FJI KIR MHL FSM NRU PLW PNG WSM SLB TON VUT TUV COK NIU')
body('Indian Ocean','IND PAK BGD LKA MMR THA MYS SGP IDN TLS AUS MDV OMN YEM IRN IRQ KWT QAT BHR ARE SAU DJI SOM KEN TZA MOZ ZAF COM MDG MUS SYC')
body('Arctic Ocean','CAN USA RUS NOR ISL')
body('Mediterranean Sea','ESP FRA MCO ITA MLT SVN HRV BIH MNE ALB GRC TUR CYP SYR LBN ISR PSE EGY LBY TUN DZA MAR')
body('Black Sea','TUR BGR ROU UKR RUS GEO')
body('Baltic Sea','DNK DEU POL LTU LVA EST RUS FIN SWE')
body('North Sea','GBR FRA BEL NLD DEU DNK NOR')
body('Caribbean Sea','CUB HTI DOM JAM BLZ GTM HND NIC CRI PAN COL VEN TTO GRD VCT LCA DMA ATG KNA')
body('Red Sea','EGY SDN ERI DJI SAU YEM ISR JOR')
body('Caspian Sea','RUS AZE KAZ TKM IRN')
def alternatives(parent,name,cs):
 key=allwater.get(name)
 if not key:raise ValueError(name)
 canonical=allwater.get(parent,'oceans-'+parent.lower().replace(' ','-'))
 for c in cs.split():
  if canonical not in countries[c]['coastalWaters']:raise ValueError((c,parent))
  countries[c]['coastalAlternatives'][key]=canonical
# Mediterranean subdivisions do not increase Italy's required count.
for name,cs in [('Adriatic Sea','ITA SVN HRV BIH MNE ALB'),('Tyrrhenian Sea','ITA FRA'),('Ionian Sea','ITA ALB GRC'),('Aegean Sea','GRC TUR'),('Ligurian Sea','ITA FRA MCO'),('Alboran Sea','ESP MAR DZA'),('Balearic Sea','ESP'),('Sea of Crete','GRC'),('Sea of Marmara','TUR'),('Gulf of Sidra','LBY'),('Gulf of Gabès','TUN')]:alternatives('Mediterranean Sea',name,cs)
for name,cs in [('Sea of Azov','UKR RUS')]:alternatives('Black Sea',name,cs)
for name,cs in [('Gulf of Bothnia','SWE FIN'),('Gulf of Finland','FIN EST RUS'),('Gulf of Riga','EST LVA')]:alternatives('Baltic Sea',name,cs)
for name,cs in [('Gulf of Suez','EGY'),('Gulf of Aqaba','EGY ISR JOR SAU')]:alternatives('Red Sea',name,cs)
for name,cs in [('Gulf of Honduras','BLZ GTM HND')]:alternatives('Caribbean Sea',name,cs)
for name,cs in [('Irish Sea','GBR IRL'),('Norwegian Sea','NOR ISL'),('Labrador Sea','CAN'),('Gulf of Mexico','USA MEX CUB'),('Gulf of Saint Lawrence','CAN'),('Gulf of Maine','USA CAN'),('Gulf of Guinea','GHA TGO BEN NGA CMR GNQ GAB STP')]:alternatives('Atlantic Ocean',name,cs)
for name,cs in [('Greenland Sea','NOR ISL'),('Beaufort Sea','USA CAN'),('Barents Sea','RUS NOR'),('Kara Sea','RUS'),('Laptev Sea','RUS'),('East Siberian Sea','RUS'),('Chukchi Sea','RUS USA'),('White Sea','RUS')]:alternatives('Arctic Ocean',name,cs)
for name,cs in [('Bering Sea','RUS USA'),('Sea of Okhotsk','RUS JPN'),('Sea of Japan','RUS JPN KOR PRK'),('Yellow Sea','CHN PRK KOR'),('East China Sea','CHN TWN JPN KOR'),('South China Sea','CHN TWN VNM MYS BRN PHL IDN'),('Philippine Sea','PHL TWN JPN'),('Sulu Sea','PHL MYS'),('Celebes Sea','PHL MYS IDN'),('Java Sea','IDN'),('Banda Sea','IDN TLS'),('Molucca Sea','IDN'),('Bismarck Sea','PNG'),('Solomon Sea','PNG SLB'),('Coral Sea','AUS PNG SLB VUT'),('Tasman Sea','AUS NZL'),('Gulf of California','MEX'),('Gulf of Alaska','USA'),('Gulf of Tonkin','CHN VNM'),('Gulf of Papua','PNG')]:alternatives('Pacific Ocean',name,cs)
for name,cs in [('Arabian Sea','IND PAK OMN YEM'),('Laccadive Sea','IND LKA MDV'),('Andaman Sea','IND MMR THA MYS IDN'),('Timor Sea','AUS TLS IDN'),('Persian Gulf','IRN IRQ KWT SAU BHR QAT ARE OMN'),('Gulf of Oman','IRN OMN ARE'),('Gulf of Aden','YEM SOM DJI'),('Gulf of Thailand','THA MYS'),('Gulf of Mannar','IND LKA'),('Gulf of Carpentaria','AUS')]:alternatives('Indian Ocean',name,cs)
# Denmark's principal coastline is Baltic/North Sea; Greenland does not add an ocean answer.
# Cambodia's only sea coast is the Gulf of Thailand; its basin answer is the Pacific.
body('Pacific Ocean','KHM');alternatives('Pacific Ocean','Gulf of Thailand','KHM')
for name,cs in [('Bay of Bengal','IND BGD LKA MMR'),('Bay of Biscay','FRA ESP'),('English Channel','FRA GBR')]:
 for c in cs.split():
  parent='oceans-indian-ocean' if name=='Bay of Bengal' else 'oceans-atlantic-ocean'
  aliases=[name]+[f['properties']['name_fr'] for f in marine if (f['properties']['name']==name or f['properties'].get('name_en')==name) and f['properties'].get('name_fr')]
  for alias in aliases:countries[c].setdefault('coastalTextAliases',{})[alias]=parent
# Remaining tiny island catalog members use their surrounding basin.
coastal_missing=[f['properties']['id'] for f in world if not countries[f['properties']['id']]['coastalWaters'] and not json.loads(Path('dist/mode-data.json').read_text())['countries'][f['properties']['id']]['borders']]
if coastal_missing:raise ValueError('Uncovered island questions: '+str(coastal_missing))
oceans=[]
for name,parts,point in [('Atlantic Ocean',['North Atlantic Ocean','South Atlantic Ocean'],[-30,0]),('Pacific Ocean',['North Pacific Ocean','South Pacific Ocean'],[-145,0]),('Indian Ocean',['Indian Ocean'],[75,-15]),('Arctic Ocean',['Arctic Ocean'],[0,85]),('Southern Ocean',['Southern Ocean'],[0,-70])]:
 polygons=[]
 for f in marine:
  if f['properties']['name'] in parts or f['properties'].get('name_en') in parts:
   g=f['geometry'];polygons.extend(g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']])
 if not polygons:raise ValueError(name)
 id='oceans-'+name.lower().replace(' ','-');oceans.append({'type':'Feature','properties':{'id':id,'name':name,'category':'oceans','aliases':[name,name.replace(' Ocean',''),{'Atlantic Ocean':'océan Atlantique','Pacific Ocean':'océan Pacifique','Indian Ocean':'océan Indien','Arctic Ocean':'océan Arctique','Southern Ocean':'océan Austral'}[name]],'point':point},'geometry':{'type':'MultiPolygon','coordinates':polygons}})
source={'retrieved':'2026-10-14','geometry':'Natural Earth 10m marine areas (public domain)','marine_sha256':hashlib.sha256(Path(args.marine).read_bytes()).hexdigest(),'references':['https://www.naturalearthdata.com/downloads/10m-physical-vectors/','https://www.cia.gov/the-world-factbook/about/archives/2021/','https://marineregions.org/gazetteer.php?id=2356&p=details'],'policy':'Reviewed main-country and main-archipelago coastlines. Distant overseas dependencies do not add coastal answers. Seven major enclosed/regional seas are separate answers; open-ocean fringe seas, gulfs and Mediterranean subdivisions are accepted under their listed basin, never counted twice. These are geographical coastal neighbours, not maritime boundaries or countries across the sea.'}
Path('dist/coastal-data.json').write_text(json.dumps({'source':source,'countries':countries,'oceans':oceans},ensure_ascii=False,separators=(',',':'))+'\n');print('Coastal data: 200 countries,',sum(bool(c['coastalWaters']) for c in countries.values()),'with water answers')
