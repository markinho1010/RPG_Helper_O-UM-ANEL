# -*- coding: utf-8 -*-
"""
Descobre a que secao do livro cada adversario pertence.

O tipo `Adversario` sempre declarou um campo `categoria`, mas o JSON nunca o
teve — o cast `as unknown` na tela escondia a falta. Em vez de inventar grupos,
este script le os titulos do Capitulo 8 no proprio PDF e atribui cada criatura
ao titulo que a precede na ordem de leitura.

Os titulos do bestiario (p. 146-157) sao:

    Homens Malignos   Sulistas Hostis, Rufioes
    Orcs              Grandes Orcs, Orcs do Norte
    Trolls            Trolls das Cavernas, Trolls de Pedra
    Mortos-Vivos      Aparicoes, Espectros
    Lobos dos Ermos   Wargs, Lobisomens

Tres adversarios do catalogo nao estao nesse capitulo: o Rei das Aparicoes,
Burzgul e Cinzas sao personagens nomeados do Capitulo 9 (O Mundo), ligados a
lugares — o Grande Tumulo e as Colinas do Sul. Eles ficam num grupo a parte, e o
script confere que sao exatamente esses tres, em vez de aceitar em silencio
qualquer criatura que ele nao tenha achado.

Uso:  python scripts/agrupar_adversarios.py [caminho/para/o-livro.pdf]
"""
import json
import sys
import unicodedata
from collections import OrderedDict
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
CATALOGO = RAIZ / "src" / "catalogo" / "adversarios.json"

# O bestiario do Capitulo 8. As paginas do PDF vem deslocadas das do livro.
PRIMEIRA_PAGINA = 145
ULTIMA_PAGINA = 160

SECOES = ["Homens Malignos", "Orcs", "Trolls", "Mortos-Vivos", "Lobos dos Ermos"]
SUBSECOES = [
    "Sulistas Hostis", "Rufiões",
    "Grandes Orcs", "Orcs do Norte",
    "Trolls das Cavernas", "Trolls de Pedra",
    "Aparições", "Espectros",
    "Wargs", "Lobisomens",
]

GRUPO_NOMEADOS = "Adversários Nomeados"
SUBGRUPO_NOMEADOS = "Capítulo 9: O Mundo"
NOMEADOS = {"O Rei Das Aparições", "Búrzgul", "Cinzas"}


def sem_acento(texto):
    return "".join(
        c for c in unicodedata.normalize("NFD", texto) if unicodedata.category(c) != "Mn"
    )


def achatar(texto):
    return sem_acento(" ".join(texto.split())).upper()


def marcadores(pagina, alvos):
    """Blocos da pagina que abrem com um dos alvos, com a posicao de leitura.

    A ordem de leitura numa pagina de duas colunas nao e a ordem vertical: a
    coluna esquerda inteira vem antes da direita. A chave (coluna, y) resolve
    isso — sem ela o titulo GRANDES ORCS, no alto da coluna direita, pareceria
    vir depois do bloco do Chefe Grande Orc, que esta mais abaixo na esquerda.
    """
    meio = pagina.rect.width / 2
    # Os mais longos primeiro: "Trolls das Cavernas" tambem comeca com "Trolls".
    por_tamanho = sorted(alvos, key=len, reverse=True)
    achados = []
    for bloco in pagina.get_text("blocks"):
        texto = bloco[4].strip()
        if not texto:
            continue
        plano = achatar(texto)
        for alvo in por_tamanho:
            limpo = sem_acento(alvo).upper()
            if plano == limpo or plano.startswith(limpo + " "):
                coluna = 0 if bloco[0] < meio else 1
                achados.append(((coluna, bloco[1]), alvo))
                break
    return achados


def coletar(caminho, nomes):
    import pymupdf

    doc = pymupdf.open(caminho)
    titulos = []   # (posicao global, tipo, nome)
    criaturas = []

    for numero in range(PRIMEIRA_PAGINA, min(ULTIMA_PAGINA + 1, doc.page_count)):
        pagina = doc[numero]
        for chave, secao in marcadores(pagina, SECOES):
            titulos.append(((numero,) + chave, "secao", secao))
        for chave, sub in marcadores(pagina, SUBSECOES):
            titulos.append(((numero,) + chave, "subsecao", sub))
        for chave, nome in marcadores(pagina, nomes):
            criaturas.append(((numero,) + chave, nome))

    tudo = sorted(titulos + [(k, "criatura", n) for k, n in criaturas])

    grupos = {}
    secao_atual = None
    sub_atual = None
    for _, tipo, nome in tudo:
        if tipo == "secao":
            # Um titulo de secao invalida a subsecao da secao anterior.
            if nome != secao_atual:
                secao_atual, sub_atual = nome, None
        elif tipo == "subsecao":
            sub_atual = nome
        elif secao_atual and nome not in grupos:
            grupos[nome] = (secao_atual, sub_atual)

    return grupos


def main():
    caminho = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if caminho is None:
        pdfs = sorted(RAIZ.glob("*.pdf"))
        if not pdfs:
            print("Informe o caminho do PDF.")
            return 1
        caminho = pdfs[0]

    dados = json.loads(CATALOGO.read_text(encoding="utf-8"), object_pairs_hook=OrderedDict)
    adversarios = dados["adversarios"]
    nomes = [a["nome"] for a in adversarios]

    print(f"Lendo {caminho.name}…")
    grupos = coletar(caminho, nomes)

    fora = {a["nome"] for a in adversarios} - set(grupos)
    if fora != NOMEADOS:
        print("\nO Capítulo 8 não cobriu exatamente os nomeados esperados.")
        print(f"  fora do bestiário: {', '.join(sorted(fora)) or '(nenhum)'}")
        print(f"  esperado:          {', '.join(sorted(NOMEADOS))}")
        print("Confira o PDF antes de gravar — o agrupamento não foi aplicado.")
        return 1

    for a in adversarios:
        grupo, sub = grupos.get(a["nome"], (GRUPO_NOMEADOS, SUBGRUPO_NOMEADOS))
        # `grupo` entra logo depois do nome, onde e facil de ler no JSON.
        novo = OrderedDict()
        for chave, valor in a.items():
            novo[chave] = valor
            if chave == "nome":
                novo["grupo"] = grupo
                novo["subgrupo"] = sub or grupo
        a.clear()
        a.update(novo)

    dados["_nota"] = (
        "Numeros extraidos por scripts/extrair_adversarios.py; Habilidades Mortais por "
        "scripts/completar_habilidades.py, que le o PDF por blocos para respeitar as duas "
        "colunas; grupo e subgrupo por scripts/agrupar_adversarios.py, a partir dos titulos "
        "do Capitulo 8."
    )
    CATALOGO.write_text(
        json.dumps(dados, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    atual = None
    for a in adversarios:
        if a["grupo"] != atual:
            atual = a["grupo"]
            print(f"\n{atual}")
        print(f"  {a['subgrupo']:<24} {a['nome']}")
    print(f"\n{len(adversarios)} adversários agrupados.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
