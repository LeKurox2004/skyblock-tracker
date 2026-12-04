const fs=require('fs'),path=require('path'),zlib=require('zlib');const {readNbt,itemIdOf}=require('./nbt.js');
const dir=process.argv[2];const low={};let n=0,bad=0;
for(const f of fs.readdirSync(dir).filter(f=>/^p\d+\.json$/.test(f))){
  const j=JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'));
  for(const a of j.auctions||[]){ if(!a.bin)continue;
    try{const nb=readNbt(zlib.gunzipSync(Buffer.from(a.item_bytes,'base64')));const it=nb.i[0];const id=itemIdOf(it);if(!id)continue;const cnt=it.Count||1;const pp=a.starting_bid/cnt;
      if(low[id]==null||pp<low[id])low[id]=pp;n++}catch(e){bad++}}
}
fs.writeFileSync(process.argv[3],JSON.stringify(Object.fromEntries(Object.entries(low).map(([k,v])=>[k,Math.round(v)]))));
console.log('bins',n,'bad',bad,'items',Object.keys(low).length,['HYPERION','TREECAPITATOR_AXE','ELEPHANT;4','SPEED_ARTIFACT','DIVAN_DRILL'].map(k=>k+'='+low[k]).join(' '));
