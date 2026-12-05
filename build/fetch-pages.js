const fs=require('fs'),path=require('path');const [,,listFile,dir]=process.argv;
const names=JSON.parse(fs.readFileSync(listFile,'utf8'));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{let ok=0,bad=[];
 for(const n of names){const t=n.replace(/ /g,'_');const f=path.join(dir,t.replace(/[\/:*?"<>|]/g,'_')+'.raw');
  if(fs.existsSync(f)&&fs.readFileSync(f,'utf8').includes('{{')){ok++;continue}
  let done=false;
  for(let a=0;a<4&&!done;a++){try{const r=await fetch(`https://hypixelskyblock.minecraft.wiki/w/${encodeURIComponent(t)}?action=raw`);const s=await r.text();
    if(r.ok&&s.includes('{{')){fs.writeFileSync(f,s);done=true;ok++}else if(r.status===404){bad.push(n);break}else await wait(15000*(a+1))}catch(e){await wait(10000)}}
  if(!done&&!bad.includes(n))bad.push(n);await wait(1300)}
 console.log('ok',ok,'bad',bad.length,bad.join(', '));})();
