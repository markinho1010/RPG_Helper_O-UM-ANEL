# -*- coding: utf-8 -*-
"""Confere que todo termo usado nas dicas existe no glossario."""
import json
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
verbetes = json.load(open(RAIZ / "src/catalogo/ajuda.json", encoding="utf-8"))["verbetes"]

usados = {}
for arquivo in RAIZ.glob("src/**/*.tsx"):
    texto = arquivo.read_text(encoding="utf-8")
    for termo in re.findall(r'termo="([a-zA-Z]+)"', texto):
        usados.setdefault(termo, []).append(arquivo.name)

faltando = sorted(t for t in usados if t not in verbetes)
sem_uso = sorted(v for v in verbetes if v not in usados and not v.startswith("_"))

print(f"{len(verbetes)} verbetes no glossario, {len(usados)} termos usados na interface")
if faltando:
    print("\nTermos usados que NAO existem no glossario:")
    for t in faltando:
        print(f"  - {t}  (em {', '.join(sorted(set(usados[t])))})")
if sem_uso:
    print("\nVerbetes ainda nao ligados a nenhum campo:")
    for v in sem_uso:
        print(f"  - {v}")

# Termos dinamicos: <Dica termo={a} /> para os atributos e {chave} da experiencia.
dinamicos = ["forca", "coracao", "astucia", "pontosAventura", "pontosSociedade", "pontosPericia"]
ausentes_dinamicos = [d for d in dinamicos if d not in verbetes]
if ausentes_dinamicos:
    print("\nTermos passados dinamicamente que faltam no glossario:", ausentes_dinamicos)

sys.exit(1 if faltando or ausentes_dinamicos else 0)
