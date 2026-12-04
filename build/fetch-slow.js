const fs=require('fs'),path=require('path');const dir=process.argv[2];
const files=fs.readdirSync(dir).filter(f=>f.endsWith('.raw')&&!fs.readFileSync(path.join(dir,f),'utf8').includes('Infobox/Shard'));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{let ok=0,bad=[];await wait(20000);
 for(const f of files){const t=f.replace(/\.raw$/,'');let done=false;
  for(let a=0;a<4&&!done;a++){try{const r=await fetch(`https://hypixelskyblock.minecraft.wiki/w/${t}?action=raw`);const s=await r.text();
    if(r.ok&&s.includes('{{')){fs.writeFileSync(path.join(dir,f),s);done=true;ok++}else{await wait(15000*(a+1))}}catch(e){await wait(10000)}}
  if(!done)bad.push(t);await wait(1500)}
 console.log('ok',ok,'bad',bad.length,bad.slice(0,20).join(','));})();
