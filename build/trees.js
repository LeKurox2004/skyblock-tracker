const fs=require('fs'),path=require('path');const [,,consts,staticFile]=process.argv;
const strip=s=>String(s).replace(/§./g,'').replace(/\s+/g,' ').trim();
const out={};
for(const [key,file,tiers] of [['hotm','hotmlayout.json',10],['hotf','hotflayout.json',8]]){
  const j=JSON.parse(fs.readFileSync(path.join(consts,file),'utf8'));const t=j.hotm||j.hotf;const perks=[];
  for(const [id,p] of Object.entries(t.perks)){
    let lore=(p.lore||[]).map(x=>typeof x==='string'?x:(x&&x.text)||'').map(strip).filter(Boolean).join(' ');
    lore=lore.replace(/\{[a-zA-Z]+\}/g,'X');
    let cost=null;const m=String(p.cost||'').match(/^\(pow \(\+ level (\d+)\) ([\d.]+)\)$/);if(m)cost=[+m[1],+m[2]];
    const lm=String(p.cost||'').match(/^\(list\.at \(list\.new ([\d ]+)\) level\)$/);if(lm)cost=lm[1].trim().split(/\s+/).map(Number);
    let powder=String(p.powder||'');if(powder.startsWith('('))powder='MIXED';
    perks.push({id,n:p.name,tier:tiers-p.y,x:p.x,max:p.maxLevel||1,pw:powder,c:cost,l:lore});
  }
  out[key]=perks;
}
const st=JSON.parse(fs.readFileSync(staticFile,'utf8'));st.trees=out;fs.writeFileSync(staticFile,JSON.stringify(st));
console.log(out.hotm.length,out.hotf.length,JSON.stringify(out.hotm.find(p=>p.id==='core_of_the_mountain')).slice(0,300),JSON.stringify(out.hotf[0]));
