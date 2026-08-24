# -*- coding: utf-8 -*-
"""
Procura acentuacao perdida nos textos dos catalogos.

Os catalogos foram escritos aos poucos, e alguns textos entraram sem acento
(ou com o artefato "corac~oes"). Como esse texto aparece nas dicas da ficha e do
assistente, este script varre os campos que viram texto na tela e acusa
palavras que em portugues quase sempre levam acento.

Chaves e ids ficam de fora de proposito: sao ASCII por design, para nao
complicar comparacoes e URLs.

Rode com:  python scripts/conferir_textos.py
"""
import json
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
CATALOGO = RAIZ / "src" / "catalogo"

# Campos cujo valor e mostrado ao usuario.
CAMPOS_DE_TEXTO = {
    "nome", "texto", "descricao", "regra", "titulo", "funcao", "consequencia",
    "objetivo", "vantagem", "idioma", "tipo", "cartaoNome",
}

# Palavras que, escritas assim, quase certamente perderam o acento.
# "heroica" nao entra: e a grafia correta depois do acordo ortografico.
SUSPEITAS = re.compile(
    r"\b("
    r"pericia|pericias|proficiencia|proficiencias|experiencia|resistencia|"
    r"esperanca|bencao|caracteristica|caracteristicas|distancia|facanha|"
    r"cacada|musica|oficio|numero|minimo|maximo|nivel|niveis|"
    r"media|voce|sao|nao|tambem|alem|apos|atraves|seculo|vintescencia|"
    r"quadragesimo|as vezes|corac~oes|intenc~oes"
    r")\b",
    re.IGNORECASE,
)


def andar(no, caminho=""):
    if isinstance(no, dict):
        for chave, valor in no.items():
            if chave.startswith("_"):
                continue  # notas internas do catalogo, nao vao para a tela
            yield from andar(valor, f"{caminho}.{chave}")
    elif isinstance(no, list):
        for i, valor in enumerate(no):
            yield from andar(valor, f"{caminho}[{i}]")
    elif isinstance(no, str):
        chave = caminho.rsplit(".", 1)[-1].split("[")[0]
        if chave in CAMPOS_DE_TEXTO:
            yield caminho, no


def main():
    problemas = []
    arquivos = sorted(CATALOGO.glob("*.json"))
    for arquivo in arquivos:
        dados = json.loads(arquivo.read_text(encoding="utf-8"))
        for caminho, valor in andar(dados):
            achados = sorted({a.lower() for a in SUSPEITAS.findall(valor)})
            if achados:
                problemas.append((arquivo.name, caminho, achados, valor))

    print(f"{len(arquivos)} catálogos verificados")
    if not problemas:
        print("Nenhum texto com acentuação perdida.")
        return 0

    print(f"\n{len(problemas)} texto(s) a revisar:")
    for nome, caminho, achados, valor in problemas:
        print(f"\n  {nome} {caminho}")
        print(f"    suspeitas: {', '.join(achados)}")
        print(f"    {valor[:110]}")
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
