const fs=require('fs'),path=require('path');
const [,,neuRoot,wikiDir,staticFile]=process.argv;
const A=JSON.parse(fs.readFileSync(path.join(neuRoot,'constants','attribute_shards.json'),'utf8'));
const st=JSON.parse(fs.readFileSync(staticFile,'utf8'));
const RAR=['COMMON','UNCOMMON','RARE','EPIC','LEGENDARY','MYTHIC'];
// wiki markup -> plain text
function plain(s){
  let prev;
  do{prev=s;s=s.replace(/\{\{([^{}]*)\}\}/g,(m,inner)=>{
    const parts=inner.split('|').map(x=>x.trim());const name=parts[0];
    if(/Obtaining Table|Usage Table|^Nav\//i.test(name))return '';
    if(RAR.includes(name.toUpperCase()))return name;
    if(/^(Stat)$/i.test(name))return parts[2]?parts[2]+' '+parts[1]:parts[1]||'';
    if(/^(romnum)$/i.test(name))return parts[1]||'';
    if(/^(keypress)$/i.test(name))return parts[1]||'';
    const arg=parts.slice(1).find(p=>p&&!p.includes('='));
    return arg!==undefined?arg:name;
  })}while(s!==prev);
  s=s.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g,'$1').replace(/'''?/g,'').replace(/<br\s*\/?>/g,' ').replace(/<[^>]+>/g,'');
  return s.replace(/[ \t]+/g,' ').trim();
}
function section(raw,head){
  const i=raw.search(new RegExp('^==\\s*'+head+'\\s*==\\s*$','m'));if(i<0)return '';
  const rest=raw.slice(i).split('\n').slice(1).join('\n');const j=rest.search(/^==[^=]/m);return j<0?rest:rest.slice(0,j);
}
function infobox(raw,key){const m=raw.match(new RegExp('\\|\\s*'+key+'\\s*=\\s*([^\\n]*)'));return m?plain(m[1]):''}
const list=[];let noWiki=0;
for(const at of Object.values(A.attributes)){
  const page=at.displayName.replace(/ /g,'_')+'_Shard';
  let raw='';try{raw=fs.readFileSync(path.join(wikiDir,page+'.raw'),'utf8')}catch{}
  if(!raw.includes('Infobox/Shard')){raw='';noWiki++}
  const src=[];
  if(raw){
    const ob=section(raw,'Obtaining');
    const parts=ob.split(/^===\s*(.+?)\s*===\s*$/m);
    // parts: [pre, head1, body1, head2, body2...]
    for(let k=1;k<parts.length;k+=2){
      const t=plain(parts[k+1].split('\n').filter(l=>l.trim()&&!/^\{\|/.test(l)&&!/^\|/.test(l)).join(' ')).replace(/\s+/g,' ').trim();
      if(t)src.push({m:plain(parts[k]),t:t.length>420?t.slice(0,417)+'…':t});
    }
    if(!src.length){const t=plain(ob).replace(/\s+/g,' ').trim();if(t)src.push({m:'',t:t.slice(0,420)})}
  }
  list.push({id:at.bazaarName,n:at.displayName,r:at.rarity,sid:at.shardId,ab:at.abilityName,al:at.alignment,fam:at.family||[],
    eff:raw?infobox(raw,'effect'):'',skill:raw?infobox(raw,'skill'):'',src,wiki:'https://hypixelskyblock.minecraft.wiki/w/'+encodeURIComponent(page),internal:at.internalName});
}
const sidNum=s=>parseInt(String(s).replace(/\D/g,''),10)||0;
list.sort((a,b)=>RAR.indexOf(a.r)-RAR.indexOf(b.r)||sidNum(a.sid)-sidNum(b.sid));
st.shards={lvl:A.attribute_levelling,req:{COMMON:0,UNCOMMON:5,RARE:10,EPIC:15,LEGENDARY:20},list};
st.tokens={hotm:{tiers:[1,2,2,2,2,2,3,2,2,2],core:{1:1,5:1,7:1,10:2},coreId:'core_of_the_mountain'},hotf:{tiers:[1,2,2,2,2,2,2,2],core:{1:1,5:1},coreId:'center_of_the_forest'}};
fs.writeFileSync(staticFile,JSON.stringify(st));
console.log('shards',list.length,'noWiki',noWiki,'static',fs.statSync(staticFile).size);
for(const id of ['SHARD_GROVE','SHARD_HOWLING_SPIRIT']){const s=list.find(x=>x.id===id);console.log(JSON.stringify(s).slice(0,700))}
console.log('no source',list.filter(s=>!s.src.length).map(s=>s.n).slice(0,15).join(', '));
