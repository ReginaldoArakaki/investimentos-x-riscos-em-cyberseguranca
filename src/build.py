#!/usr/bin/env python3
"""Gera ../index.html a partir do template, do modelo e dos dados.
Uso: python3 src/build.py  (a partir da raiz do repositório)"""
from pathlib import Path
src = Path(__file__).resolve().parent
t = (src / 'template.html').read_text(encoding='utf-8')
model = (src / 'model.js').read_text(encoding='utf-8').split('if (typeof module')[0]
rep = {
    '__SECTORS__': (src / 'data/sectors.json').read_text(encoding='utf-8'),
    '__PUBS__': (src / 'data/publicacoes.json').read_text(encoding='utf-8'),
    '__REFS__': (src / 'data/referencias.json').read_text(encoding='utf-8'),
    '__MODEL__': model,
    '__UI__': (src / 'ui.js').read_text(encoding='utf-8'),
}
for k, v in rep.items():
    t = t.replace(k, v)
(src.parent / 'index.html').write_text(t, encoding='utf-8')
print('index.html gerado:', len(t), 'bytes')
