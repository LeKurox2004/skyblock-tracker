const fs=require('fs'),path=require('path');
const [,,neuRoot,dataDir,staticFile,idsOut]=process.argv;
const items=path.join(neuRoot,'items');
const G=require('./gear-list.js');
const lb=JSON.parse(fs.readFileSync(path.join(dataDir,'lowestbin.json'),'utf8'));
const colls=JSON.parse(fs.readFileSync(path.join(dataDir,'collections.json'),'utf8')).collections;
const parents=JSON.parse(fs.readFileSync(path.join(neuRoot,'constants','parents.json'),'utf8'));
const st=JSON.parse(fs.readFileSync(staticFile,'utf8'));
const strip=s=>String(s||'').replace(/§./g,'').trim();
const collByName={};for(const cat of Object.keys(colls))for(const [cid,c] of Object.entries(colls[cat].items))collByName[c.name.toLowerCase()]={cid,tiers:c.tiers.map(t=>t.amountRequired)};
const roman={I:1,II:2,III:3,IV:4,V:5,VI:6,VII:7,VIII:8,IX:9,X:10,XI:11,XII:12};
const cache={};
function neu(id){if(id in cache)return cache[id];let j=null;try{j=JSON.parse(fs.readFileSync(path.join(items,id.replace(':','-')+'.json'),'utf8'))}catch{}return cache[id]=j}
function parseReq(ct){const req=[];if(!ct)return req;const body=ct.replace(/^Requires:\s*/,'');
  for(const part of body.split('&').map(x=>x.trim())){let m;
    if((m=part.match(/^HotM\s+(\d+)$/i)))req.push({k:'h',l:+m[1]});
    else if((m=part.match(/^(\w+) Slayer\s+(\d+)$/)))req.push({k:'s',s:m[1].toLowerCase(),l:+m[2]});
    else if((m=part.match(/^(.+?)\s+([IVX]+)$/))&&collByName[m[1].toLowerCase()]&&roman[m[2]]){const c=collByName[m[1].toLowerCase()];req.push({k:'c',c:c.cid,t:roman[m[2]],a:c.tiers[roman[m[2]]-1]});}
    else req.push({k:'x',t:part});}
  return req;}
function recipeOf(j){
  const list=[];if(j.recipe)list.push({...j.recipe,type:'crafting',count:j.recipe.count||1});
  for(const r of j.recipes||[])list.push(r);
  for(const r of list){
    const t=r.type||'crafting';const inp={};let g=null;
    if(t==='crafting'){g=[];for(const k of ['A1','A2','A3','B1','B2','B3','C1','C2','C3']){const v=r[k];if(!v){g.push(0);continue}const [iid,q]=v.split(':');inp[iid]=(inp[iid]||0)+(+q||1);g.push([iid,+q||1])}}
    else if(t==='forge'){g=[];for(const v of r.inputs||[]){const [iid,q]=v.split(':');inp[iid]=(inp[iid]||0)+(+q||1);g.push([iid,+q||1])}}
    else continue;
    if(Object.keys(inp).length)return {i:inp,g,q:+r.count||1,f:t==='forge'?1:0,d:r.duration||0};
  }
  return null;
}
const MP={COMMON:3,UNCOMMON:5,RARE:8,EPIC:12,LEGENDARY:16,MYTHIC:22,DIVINE:22,SPECIAL:3,VERY:5};
function info(id){
  const j=neu(id);if(!j)return null;
  const lore=(j.lore||[]).map(strip).filter(Boolean);const last=lore[lore.length-1]||'';
  const rar=last.startsWith('VERY SPECIAL')?'VERY':last.split(' ')[0];
  const ty=last.replace(/^VERY SPECIAL\s*|^\w+\s*/,'');
  let n=strip(j.displayname).replace(/^\[Lvl \{LVL\}\]\s*/,'');
  const wiki=(j.info||[]).find(u=>/^https:\/\//.test(u))||null;
  const ct=strip(j.crafttext);
  return {id,n,r:rar,ty,rec:recipeOf(j),req:parseReq(ct),rt:ct,wiki,bin:lb[id]??null};
}
const need=new Set();
// ---- gear
const gear={};
for(const [k,g] of Object.entries(G)){
  gear[k]={l:g.l,groups:{}};
  for(const [gn,list] of Object.entries(g.groups)){
    gear[k].groups[gn]=list.map(e=>{
      if(Array.isArray(e)){const pieces=['HELMET','CHESTPLATE','LEGGINGS','BOOTS'].map(s=>e[1]+'_'+s).filter(id=>neu(id)).map(info);
        if(!pieces.length)return null;pieces.forEach(p=>need.add(p.id));
        const chest=pieces.find(p=>p.id.endsWith('CHESTPLATE'))||pieces[0];
        return {set:1,n:e[0],icon:chest.id,r:chest.r,pieces};}
      const it=info(e);if(!it)return null;need.add(e);return it;
    }).filter(Boolean);
  }
}
// ---- accessories
const famOf={};for(const [base,ups] of Object.entries(parents)){const chain=[base,...ups];chain.forEach((id,i)=>famOf[id]={f:base,i})}
const acc=[];
for(const f of fs.readdirSync(items)){
  let j;try{j=JSON.parse(fs.readFileSync(path.join(items,f),'utf8'))}catch{continue}
  const lore=(j.lore||[]).map(strip).filter(Boolean);const last=lore[lore.length-1]||'';
  if(!/ACCESSORY/.test(last)||/§8Rift/i.test((j.lore||[]).join('')))continue;
  const it=info(j.internalname);if(!it)continue;
  it.mp=MP[it.r]||0;const fm=famOf[it.id];if(fm){it.fam=fm.f;it.fi=fm.i}
  acc.push(it);need.add(it.id);
}
// names for every referenced id (recipe inputs too)
const names=st.names;
const addName=id=>{if(names[id])return;const j=neu(id);names[id]=j?strip(j.displayname).replace(/^\[Lvl \{LVL\}\]\s*/,''):id};
const walk=it=>{if(!it)return;if(it.pieces)return it.pieces.forEach(walk);addName(it.id);if(it.rec)for(const iid of Object.keys(it.rec.i)){addName(iid);need.add(iid)}};
Object.values(gear).forEach(g=>Object.values(g.groups).forEach(l=>l.forEach(walk)));acc.forEach(walk);
st.gear=gear;st.acc=acc;st.lbin=lb;st.lbinT=fs.statSync(path.join(dataDir,'lowestbin.json')).mtimeMs;
fs.writeFileSync(staticFile,JSON.stringify(st));
fs.writeFileSync(idsOut,[...need].join('\n'));
console.log('gear groups',Object.keys(gear).length,'acc',acc.length,'need icons',need.size,'static bytes',fs.statSync(staticFile).size);
console.log(JSON.stringify(gear.mining.groups['Werkzeuge'].find(x=>x.id==='TITANIUM_DRILL_1')).slice(0,400));
