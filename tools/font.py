"""Optional subset refresh, if text is added. See the source notes for the OFL fonts."""
import json, os, sys, subprocess
from pathlib import Path
root = Path(__file__).resolve().parents[1]
os.chdir(root)
src = Path(sys.argv[1]).resolve() if len(sys.argv)>1 else root.parent/'scratch/fonts'
corpus = ''.join(x.read_text() for folder in ['src','design'] for x in Path(folder).glob('*') if x.suffix in ('.html','.js','.mjs','.css','.json'))
corpus += '１２３４５６７８９０　！？。、「」（）『』〜…々ヶ～○×△□・©＋ー＆‥☆★✦✧'
def subset(font,out,content):
    codes=','.join(f'U+{ord(c):04X}' for c in sorted(set(content)) if 127<ord(c)<0x10000)
    subprocess.run(['pyftsubset',str(src/font),'--unicodes='+codes,'--layout-features=*','--flavor=woff2','--output-file=fonts/'+out+'.woff2','--no-hinting'],check=True)
subset('ShipporiMincho-Bold.ttf','night',corpus)
subset('KaiseiTokumin-ExtraBold.ttf','logo','ピノと星くず鉄道星が降った夜お迎えの時間流れ星のいたずら星見橋の朝')
