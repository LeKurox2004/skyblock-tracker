const fs=require('fs'),path=require('path');const site=process.argv[2];
const html=fs.readFileSync(path.join(site,'index.html'),'utf8');
const data=JSON.stringify({st:JSON.parse(fs.readFileSync(path.join(site,'static.json'),'utf8')),bz:JSON.parse(fs.readFileSync(path.join(site,'bazaar-snapshot.json'),'utf8')),icons:JSON.parse(fs.readFileSync(path.join(site,'icons.json'),'utf8')),atlas:'data:image/png;base64,'+fs.readFileSync(path.join(site,'icons.png')).toString('base64')}).replace(/</g,'\u003c');
const body=html.replace('<script>\n(function(){','<script>window.__DESK_DATA__='+data+';</script>\n<script>\n(function(){');
const out='<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>'+body+'</body></html>';
fs.writeFileSync(process.argv[3],out);
const js=html.match(/<script>\n([\s\S]*?)<\/script>/)[1]; new Function(js); console.log('syntax ok, local size',out.length);
