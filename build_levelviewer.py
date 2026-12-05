"""Builds levelviewer.html: the game's code (src/*.js and shell.html, unchanged) plus the level viewer (levelviewer/).
Usage:  python3 build_levelviewer.py"""
import glob, os
here = os.path.dirname(os.path.abspath(__file__))
src = '\n'.join(open(f, encoding='utf-8').read() for f in sorted(glob.glob(os.path.join(here, 'src', '*.js'))))
lv = open(os.path.join(here, 'levelviewer', 'levelviewer.js'), encoding='utf-8').read()
ui = open(os.path.join(here, 'levelviewer', 'levelviewer_ui.html'), encoding='utf-8').read()
html = open(os.path.join(here, 'shell.html'), encoding='utf-8').read()
html = html.replace('/*__SCRIPT__*/', 'window.VIEWER=true;\n' + src + '\n' + lv)
html = html.replace('<title>', '<title>Level viewer — ', 1).replace('<body>', '<body>' + ui, 1)
open(os.path.join(here, 'levelviewer.html'), 'w', encoding='utf-8').write(html)
print(len(html), 'bytes -> levelviewer.html')
