const fs=require('fs'),path=require('path');
const [,,dataDir,neuItems,outDir]=process.argv;
const bz=JSON.parse(fs.readFileSync(path.join(dataDir,'bazaar.json'),'utf8'));
const items=JSON.parse(fs.readFileSync(path.join(dataDir,'items.json'),'utf8')).items;
const colls=JSON.parse(fs.readFileSync(path.join(dataDir,'collections.json'),'utf8')).collections;
const skills=JSON.parse(fs.readFileSync(path.join(dataDir,'skills.json'),'utf8')).skills;
const strip=s=>String(s||'').replace(/§./g,'').trim();
const info={};for(const it of items)info[it.id]={n:it.name,npc:it.npc_sell_price||0};
const P=bz.products;const ids=Object.keys(P);
// names: items resource, else NEU displayname
const neuName=id=>{try{return strip(JSON.parse(fs.readFileSync(path.join(neuItems,id+'.json'),'utf8')).displayname)}catch{return null}};
const names={},npc={};
for(const id of ids){names[id]=strip(info[id]?.n)||neuName(id)||id;if(info[id]?.npc)npc[id]=info[id].npc;}
// collections by display name
const collByName={};
for(const cat of Object.keys(colls))for(const [cid,c] of Object.entries(colls[cat].items))collByName[c.name.toLowerCase()]={cid,cat,tiers:c.tiers.map(t=>t.amountRequired)};
const roman={I:1,II:2,III:3,IV:4,V:5,VI:6,VII:7,VIII:8,IX:9,X:10,XI:11,XII:12};
const recipes=[];const unresolved=new Set();
for(const id of ids){
  let j;try{j=JSON.parse(fs.readFileSync(path.join(neuItems,id+'.json'),'utf8'))}catch{continue}
  const list=[];if(j.recipe)list.push({...j.recipe,count:j.recipe.count||1,type:'crafting'});
  for(const r of j.recipes||[])if((r.type||'crafting')==='crafting')list.push(r);
  let req=[];const ct=strip(j.crafttext);
  if(ct){const body=ct.replace(/^Requires:\s*/,'');
   for(const part of body.split('&').map(x=>x.trim())){
    let m;
    if((m=part.match(/^HotM\s+(\d+)$/i)))req.push({k:'h',l:+m[1]});
    else if((m=part.match(/^(\w+) Slayer\s+(\d+)$/)))req.push({k:'s',s:m[1].toLowerCase(),l:+m[2]});
    else if((m=part.match(/^(.+?)\s+([IVX]+)$/))&&collByName[m[1].toLowerCase()]&&roman[m[2]]){const c=collByName[m[1].toLowerCase()];req.push({k:'c',c:c.cid,t:roman[m[2]],a:c.tiers[roman[m[2]]-1]});}
    else unresolved.add(part);
   }}
  const seen=new Set();
  for(const r of list){
    const inp={};let ok=true;
    for(const k of ['A1','A2','A3','B1','B2','B3','C1','C2','C3']){const v=r[k];if(!v)continue;const [iid,q]=v.split(':');if(!P[iid]){ok=false;break}inp[iid]=(inp[iid]||0)+(+q||1);}
    if(!ok||!Object.keys(inp).length)continue;
    const key=JSON.stringify(inp)+r.count;if(seen.has(key))continue;seen.add(key);
    if(inp[id])continue;
    recipes.push({o:id,q:+r.count||1,i:inp,r:req,rt:ct||''});
  }
}
// compact bazaar
const bzc={t:bz.lastUpdated,p:{}};
for(const id of ids){const p=P[id],q=p.quick_status;const bo=p.sell_summary[0]?.pricePerUnit||0,so=p.buy_summary[0]?.pricePerUnit||0;
 if(!bo&&!so&&!q.buyMovingWeek&&!q.sellMovingWeek)continue;
 bzc.p[id]=[+bo.toFixed(1),+so.toFixed(1),q.buyMovingWeek,q.sellMovingWeek,q.buyOrders,q.sellOrders,q.buyVolume,q.sellVolume];}
const sk={};for(const [k,v] of Object.entries(skills))sk[k]=v.levels.map(l=>l.totalExpRequired);
const collMeta={};for(const cat of Object.keys(colls))for(const [cid,c] of Object.entries(colls[cat].items))collMeta[cid]=[c.name,cat,c.tiers.map(t=>t.amountRequired)];
const neededNames={};for(const r of recipes){neededNames[r.o]=names[r.o];for(const k in r.i)neededNames[k]=names[k];}
fs.writeFileSync(path.join(outDir,'bazaar-snapshot.json'),JSON.stringify(bzc));
fs.writeFileSync(path.join(outDir,'static.json'),JSON.stringify({names,npc,recipes,skills:sk,colls:collMeta}));
console.log('products',Object.keys(bzc.p).length,'recipes',recipes.length,'unresolved',[...unresolved].slice(0,25));
console.log('sizes',fs.statSync(path.join(outDir,'bazaar-snapshot.json')).size,fs.statSync(path.join(outDir,'static.json')).size);
