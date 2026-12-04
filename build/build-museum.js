const fs=require('fs'),path=require('path');
const [,,neuRoot,dataDir,staticFile,idsOut]=process.argv;
const M=JSON.parse(fs.readFileSync(path.join(neuRoot,'constants','museum.json'),'utf8'));
const lb=JSON.parse(fs.readFileSync(path.join(dataDir,'lowestbin.json'),'utf8'));
const st=JSON.parse(fs.readFileSync(staticFile,'utf8'));
const strip=s=>String(s||'').replace(/§./g,'').trim();
const neu=id=>{try{return JSON.parse(fs.readFileSync(path.join(neuRoot,'items',id.replace(':','-')+'.json'),'utf8'))}catch{return null}};
const title=k=>k.toLowerCase().split('_').map((w,i)=>i&&/^(of|the|and)$/.test(w)?w:w[0].toUpperCase()+w.slice(1)).join(' ');
const items={};const need=new Set();
for(const [cat,list] of Object.entries(M.items)){
  for(const key of list){
    const pieces=M.sets_to_items[key];
    let n,icon,price=null,wiki=null,r='';
    if(pieces){
      icon=M.armor_to_id[key]||pieces.find(p=>/CHESTPLATE/.test(p))||pieces[0];
      const chest=neu(pieces.find(p=>/CHESTPLATE/.test(p))||icon);
      n=title(key);
      const ps=pieces.map(p=>lb[p]);price=ps.every(v=>v!=null)?ps.reduce((a,b)=>a+b,0):null;
      const j=neu(icon);wiki=j&&(j.info||[]).find(u=>/^https:\/\//.test(u))||null;
      const lore=j?(j.lore||[]).map(strip).filter(Boolean):[];r=(lore[lore.length-1]||'').split(' ')[0];
    }else{
      const j=neu(key);icon=key;n=j?strip(j.displayname).replace(/^\[Lvl \{LVL\}\]\s*/,''):title(key);price=lb[key]??null;
      wiki=j&&(j.info||[]).find(u=>/^https:\/\//.test(u))||null;
      const lore=j?(j.lore||[]).map(strip).filter(Boolean):[];r=(lore[lore.length-1]||'').split(' ')[0];
    }
    need.add(icon);
    items[key]={c:cat,n,icon,xp:M.itemToXp[key]||0,p:price,set:pieces||null,wiki,r,stage:M.itemToStage[key]||''};
  }
}
st.museum={items,children:M.children,mapped:M.mapped_ids,max:M.max_values};
fs.writeFileSync(staticFile,JSON.stringify(st));
fs.writeFileSync(idsOut,[...need].join('\n'));
const cats={};Object.values(items).forEach(i=>cats[i.c]=(cats[i.c]||0)+1);
console.log('museum items',Object.keys(items).length,cats,'priced',Object.values(items).filter(i=>i.p!=null).length,'static',fs.statSync(staticFile).size);
console.log(JSON.stringify(items.ARMOR_OF_YOG),JSON.stringify(items.ASPECT_OF_THE_END));
