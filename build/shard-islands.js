// Adds `isl` (islands where a shard can be farmed) to static.json's shard list.
// Sources: {{Zone|..}} and {{MobSprite|..}} in each shard page's Obtaining section,
// mob pages' spawn_location, and zone pages' `location` (walked up to the island).
const fs=require('fs'),path=require('path');
const [,,wiki,staticFile]=process.argv;
const st=JSON.parse(fs.readFileSync(staticFile,'utf8'));
const mobZones=JSON.parse(fs.readFileSync(path.join(__dirname,'mobzones.json'),'utf8'));
const ISLANDS=['Hub','The Park','Galatea','The Barn','Mushroom Desert','Garden','Gold Mine','Deep Caverns','Dwarven Mines','Crystal Hollows','Glacite Mineshafts','Spider\'s Den','The End','Crimson Isle','Kuudra','Dungeons','Jerry\'s Workshop','The Rift','Backwater Bayou','Lotus Atoll','Private Island'];
const ALIAS={'The Catacombs':'Dungeons','Catacombs':'Dungeons','Hub Crypts':'Hub','Glacite Mineshaft':'Glacite Mineshafts','Glacite Tunnels':'Dwarven Mines','Critter Safari':'Galatea','Farming Islands':'The Barn','The Farming Islands':'The Barn','Dungeon Hub':'Dungeons','Winter Island':'Jerry\'s Workshop',
  'Hub Island':'Hub','Dwarven Village':'Dwarven Mines','Griffin Burrows':'Hub','Any Water Source':'Fischen (überall)','Water':'Fischen (überall)','Chocolate Shop':'Shop / Menü','Chocolate Factory':'Shop / Menü'};
ISLANDS.push('Fischen (überall)','Shop / Menü');
// boss drops ({{Drop Sources}} on the wiki): where the boss is fought
const BOSS={'Arachne':'Spider\'s Den','Inferno Demonlord':'Crimson Isle','Revenant':'Hub'};
// mob page fields beyond spawn_location: sea creatures and event mobs
const mobExtra={};
for(const f of fs.readdirSync(path.join(wiki,'mobs'))){
  const raw=fs.readFileSync(path.join(wiki,'mobs',f),'utf8');const name=f.replace(/\.raw$/,'').replace(/_/g,' ');const z=[];
  for(const key of ['sc_location','spawn_condition']){const m=raw.match(new RegExp('\\|\\s*'+key+'\\s*=\\s*([^\\n]*)'));if(m)m[1].split(/,|<br\s*\/?>/).forEach(v=>{v=v.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g,'$1').replace(/\{\{[^|}]*\|([^|}]+)[^}]*\}\}/g,'$1').replace(/^\*/,'').trim();if(v)z.push(v)})}
  mobExtra[name]=z;
}
const npcLoc={};
try{for(const f of fs.readdirSync(path.join(wiki,'npcs'))){const raw=fs.readFileSync(path.join(wiki,'npcs',f),'utf8');const m=raw.match(/\|\s*location\s*=\s*([^\n|]*)/);if(m)npcLoc[f.replace(/\.raw$/,'').replace(/_/g,' ')]=m[1].replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g,'$1').trim()}}catch{}
const zoneParent={};
for(const f of fs.readdirSync(path.join(wiki,'zones'))){
  const raw=fs.readFileSync(path.join(wiki,'zones',f),'utf8');const name=f.replace(/\.raw$/,'').replace(/_/g,' ');
  const m=raw.match(/\|\s*location\s*=\s*([^\n|]*)/)||raw.match(/\|\s*prev_location\s*=\s*([^\n|]*)/);
  if(m){const v=m[1].replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g,'$1').replace(/\{\{[^|}]*\|([^|}]+)[^}]*\}\}/g,'$1').trim();if(v)zoneParent[name]=v}
}
function island(z,depth=0){
  if(!z)return null;z=z.replace(/^\*/,'').replace(/ - (Floor.*|Entrance)$/,'').trim();
  if(ALIAS[z])return ALIAS[z];
  if(ISLANDS.includes(z))return z;
  if(depth>6)return null;
  return island(zoneParent[z],depth+1);
}
const unresolved=new Map();
for(const s of st.shards.list){
  const page=s.n.replace(/ /g,'_')+'_Shard';let raw='';try{raw=fs.readFileSync(path.join(wiki,'shards',page+'.raw'),'utf8')}catch{}
  const i=raw.search(/^==\s*Obtaining\s*==/m);let ob=i<0?'':raw.slice(i);const j=ob.slice(3).search(/^==[^=]/m);if(j>0)ob=ob.slice(0,j+3);
  const isl=new Set();
  const add=(z,why)=>{const x=island(z);if(x)isl.add(x);else if(z)unresolved.set(z,(unresolved.get(z)||0)+1)};
  for(const m of ob.matchAll(/\{\{Zone\|([^|}]+)/g))add(m[1].trim());
  for(const m of ob.matchAll(/\{\{MobSprite\|([^|}]+)/g)){const mob=m[1].trim();(mobZones[mob]||[]).forEach(z=>add(z));(mobExtra[mob]||[]).forEach(z=>add(z))}
  for(const m of ob.matchAll(/\{\{NPCSprite\|([^|}]+)/g)){const loc=npcLoc[m[1].trim().replace(/^"|"$/g,'')];if(loc)add(loc)}
  if(/Chocolate (Shop|Factory)/.test(ob))isl.add('Shop / Menü');
  if(BOSS[s.n])isl.add(BOSS[s.n]);
  const heads=[...ob.matchAll(/^===\s*(.+?)\s*===/gm)].map(m=>m[1]);
  if(heads.some(h=>/Kuudra/i.test(h))||/\[\[Kuudra/.test(ob))isl.add('Kuudra');
  if(heads.some(h=>/Dungeon/i.test(h))||/\[\[(Dungeons|The Catacombs)/.test(ob))isl.add('Dungeons');
  if(heads.some(h=>/Tree Gift/i.test(h))||/Tree Gifts/.test(ob))isl.add('Galatea');
  if(/Agatha/.test(ob))isl.add('Galatea');
  const methods=heads.map(h=>h.replace(/\[\[|\]\]/g,''));
  s.isl=[...isl];
  s.only=!s.isl.length&&methods.length&&methods.every(m=>/Fusion/i.test(m))?'fusion':(!s.isl.length?'other':null);
}
fs.writeFileSync(staticFile,JSON.stringify(st));
const count={};st.shards.list.forEach(s=>s.isl.forEach(x=>count[x]=(count[x]||0)+1));
console.log('islands',count);
console.log('fusion only',st.shards.list.filter(s=>s.only==='fusion').length,'other',st.shards.list.filter(s=>s.only==='other').map(s=>s.n).join(', '));
console.log('unresolved zones',[...unresolved].map(([k,v])=>k+'('+v+')').join(', '));
