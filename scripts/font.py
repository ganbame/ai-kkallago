"""이 사이트에 적힌 글자만 남긴 글꼴을 만든다. 글자를 바꾼 뒤 다시 돌린다: python3 scripts/font.py  (pip install fonttools brotli)
조각 글꼴을 열 개 넘게 받는 대신 파일 하나만 먼저 받는다. 여기 없는 글자는 원래 글꼴 조각에서 나중에 받아 온다(components/MoreGlyphs.tsx)."""
import glob, io, os, shutil, sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
SRC, OUT = 'node_modules/wanted-sans/fonts/variable/WantedSansVariable.ttf', 'app/fonts/site.woff2'
files = [f for p in ('app/**/*.tsx', 'components/*.tsx', 'lib/*.ts', 'lib/*.mjs', 'data/*.json') for f in glob.glob(p, recursive=True) if 'app-names' not in f] # 붙여 넣은 글에만 나오는 이름의 글자는 나중에 받는다
chars = {c for f in files for c in open(f, encoding='utf8').read() if ord(c) > 0x1f} | {chr(c) for c in range(0x20, 0x7f)}
if '--check' in sys.argv:
    have = TTFont(OUT).getBestCmap(); full = TTFont(SRC).getBestCmap(); miss = sorted(c for c in chars if ord(c) in full and ord(c) not in have)
    print('빠진 글자:', ''.join(miss) or '없음'); sys.exit(1 if miss else 0)
slim = io.BytesIO(); instancer.instantiateVariableFont(TTFont(SRC), {'wght': (500, 600)}).save(slim); font = TTFont(slim) # 이 사이트가 쓰는 굵기는 500과 600뿐이다
o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'liga', 'calt', 'ccmp', 'locl', 'mark', 'mkmk']; o.hinting = False; o.name_IDs = [0, 1, 2, 13, 14]
s = subset.Subsetter(o); s.populate(unicodes=[ord(c) for c in chars]); s.subset(font); subset.save_font(font, OUT, o)
shutil.copy('node_modules/wanted-sans/fonts/OFL.txt', 'app/fonts/OFL.txt'); print(f'글자 {len(font.getBestCmap())}개, {os.path.getsize(OUT) // 1024}KB')
