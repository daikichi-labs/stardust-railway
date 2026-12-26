"""Generate a static website and a single-file, network-independent game. Python 3.10+."""
from pathlib import Path
import json, base64, html, os, re, shutil
root=Path(__file__).resolve().parent
os.chdir(root)
def read(path):return Path(path).read_text(encoding='utf8')
def get_assets():
    allowed=['.mp3','.webp','.woff2']
    return sorted(f for folder in ('art','music','engine','fonts') for f in Path(folder).iterdir() if f.suffix in allowed)
def data(f):
    mime={'.webp':'image/webp','.mp3':'audio/mpeg','.woff2':'font/woff2'}[f.suffix]
    return 'data:'+mime+';base64,'+base64.b64encode(f.read_bytes()).decode('ascii')
def export(single):
    dest=Path('dist')
    dest.mkdir(exist_ok=True)
    files=get_assets()
    lookup={}
    if single:
        for f in files: lookup[str(f)]=data(f)
    else:
        for f in files:
            out=dest/f
            out.parent.mkdir(exist_ok=True)
            shutil.copyfile(f,out)
    # Only runtime lines, speaker ids, and motion keys are included in the release.
    content=json.loads(read('design/script.json')) if Path('design/script.json').exists() else {'scenes':[]}
    dialogue={s['id']:[{k:c[k] for k in ['speaker','text','motion','id']} for c in s['lines']] for s in content['scenes']}
    def js(x):return json.dumps(x,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
    styles='\n'.join(read('src/'+s+'.css') for s in ['main','track','rail','story','modal','passage'] if Path('src/'+s+'.css').exists())
    styles=re.sub(r'asset\((.*?)\)',lambda m:'url("'+lookup.get(m[1],m[1])+'")',styles)
    preloads=''
    if not single:
        for name,media in [('cover','(min-aspect-ratio: 1/1)'),('portrait','(max-aspect-ratio: 1/1)')]:
            preloads+=f'<link rel="preload" href="art/{name}.webp" as="image" media="{media}">\n'
        for font in ['logo','night']:
            preloads+=f'<link rel="preload" href="fonts/{font}.woff2" as="font" type="font/woff2" crossorigin>\n'
    media={k:v for k,v in lookup.items() if not k.startswith('fonts/')}
    code=['(()=>{\n"use strict";','const bundled='+js(media)+';','const file=name=>bundled[name]??name;',
          'const Lines='+js(dialogue)+';', 'const licenses='+js([read(f) for f in sorted(Path('licenses').glob('*.txt'))])+';']
    # The engine uses source filenames as the key of its feet calibration table.
    # Preserve all HAM ENGINE motion and timing. Adapt only asset resolution and module syntax.
    engine=read('engine/ham.js')
    for orig,repl in [('new URL(src,import.meta.url).href',"file('engine/'+src)"),
                      ("new URL(f+'.webp',import.meta.url).href","file('engine/'+f+'.webp')"),
                      ("spec.sheet.split('/').pop().split('.')[0]","['paws','tales','life'].find(u=>spec.sheet===file('engine/'+u+'.webp'))"),
                      ('export const Ham=', 'const Ham=')]:
        assert engine.count(orig)==1,orig
        engine=engine.replace(orig,repl)
    code.append('const HamEngine=(()=>{\n'+engine+'\nreturn Ham;})();')
    for name in ['rail','levels','icons','audio','sky','board','cast','postcard','passage','app']:
        path=Path('src/'+name+'.mjs')
        if path.exists(): code.append(read(path).replace('export const ','const '))
    code.append('})();')
    page=read('src/template.html').replace('<!--PRELOAD-->',preloads).replace('/*STYLE*/',styles).replace('/*CODE*/','\n'.join(code))
    out=Path('Stardust-Railway.html') if single else dest/'index.html'
    out.write_text(page,encoding='utf8')
    print(f'{out} {out.stat().st_size:,} bytes')
if __name__=='__main__':
    import sys
    export(False)
    if '--web' not in sys.argv:export(True)
