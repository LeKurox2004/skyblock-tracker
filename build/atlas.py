import sys, os, json
from PIL import Image
src, ids_file, out_png, out_json = sys.argv[1:5]
ids=[l.strip() for l in open(ids_file,encoding='utf8') if l.strip()]
T=32; COLS=48
ok=[]; bad=[]
imgs={}
for i in ids:
    p=os.path.join(src,i.replace(':','__').replace(';','__S')+'.png')
    try:
        im=Image.open(p); im.verify(); im=Image.open(p).convert('RGBA')
        if im.width>256 or im.height>256 or im.width<8: raise ValueError('size')
        # crop transparent border, keep square
        bb=im.getbbox()
        if not bb: raise ValueError('empty')
        imgs[i]=im
    except Exception as e:
        bad.append(i)
rows=(len(imgs)+COLS-1)//COLS
atlas=Image.new('RGBA',(COLS*T,rows*T),(0,0,0,0))
index={}
for n,(i,im) in enumerate(imgs.items()):
    if im.width!=T:
        res=Image.NEAREST if im.width<T else Image.LANCZOS
        im=im.resize((T,T),res)
    x,y=(n%COLS)*T,(n//COLS)*T
    atlas.paste(im,(x,y)); index[i]=n
atlas.save(out_png,optimize=True)
json.dump({"t":T,"cols":COLS,"rows":rows,"i":index},open(out_json,'w'),separators=(',',':'))
print('ok',len(index),'bad',len(bad),bad[:15],'png bytes',os.path.getsize(out_png))
