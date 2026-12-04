// Minimal NBT reader (big-endian, uncompressed bytes). Returns plain JS values.
function readNbt(buf){
  const dv=new DataView(buf.buffer,buf.byteOffset,buf.byteLength);let o=0;
  const td=new TextDecoder();
  const str=()=>{const n=dv.getUint16(o);o+=2;const s=td.decode(buf.subarray(o,o+n));o+=n;return s};
  const payload=t=>{
    switch(t){
      case 1:return dv.getInt8(o++);
      case 2:{const v=dv.getInt16(o);o+=2;return v}
      case 3:{const v=dv.getInt32(o);o+=4;return v}
      case 4:{const v=Number(dv.getBigInt64(o));o+=8;return v}
      case 5:{const v=dv.getFloat32(o);o+=4;return v}
      case 6:{const v=dv.getFloat64(o);o+=8;return v}
      case 7:{const n=dv.getInt32(o);o+=4;o+=n;return null}
      case 8:return str();
      case 9:{const et=dv.getInt8(o++);const n=dv.getInt32(o);o+=4;const a=[];for(let i=0;i<n;i++)a.push(payload(et));return a}
      case 10:{const c={};for(;;){const tt=dv.getInt8(o++);if(tt===0)break;const k=str();c[k]=payload(tt)}return c}
      case 11:{const n=dv.getInt32(o);o+=4;o+=n*4;return null}
      case 12:{const n=dv.getInt32(o);o+=4;o+=n*8;return null}
      default:throw new Error("NBT tag "+t);
    }
  };
  const t=dv.getInt8(o++);str();return payload(t);
}
// item stack -> SkyBlock id (pets as NAME;tier)
const PET_TIERS=["COMMON","UNCOMMON","RARE","EPIC","LEGENDARY","MYTHIC"];
function itemIdOf(it){
  const ea=it&&it.tag&&it.tag.ExtraAttributes; if(!ea||!ea.id)return null;
  if(ea.id==="PET"&&ea.petInfo){try{const p=JSON.parse(ea.petInfo);return p.type+";"+PET_TIERS.indexOf(p.tier)}catch(e){return null}}
  return ea.id;
}
if(typeof module!=="undefined")module.exports={readNbt,itemIdOf};
