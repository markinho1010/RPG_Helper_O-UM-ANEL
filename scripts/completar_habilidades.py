# -*- coding: utf-8 -*-
"""
Completa as Habilidades Mortais dos adversarios lendo o PDF por blocos.

O extrator original lia o PDF como texto corrido e se perdia na diagramacao de
duas colunas: em 11 das 24 criaturas as habilidades saiam embaralhadas ou
vazias. O pymupdf devolve blocos com coordenadas, entao da para ordenar por
coluna e reconstruir a ordem de leitura de verdade.

Cada criatura e delimitada pela janela que vai do seu bloco de estatisticas ate
o da proxima. Dentro dela, o texto das Habilidades Mortais termina onde o nome
da proxima criatura aparece — e assim que o livro abre cada verbete.

Este script so mexe no campo `habilidades`. Os numeros ja foram conferidos
contra o livro e ficam como estao.

Uso:  python scripts/completar_habilidades.py [caminho/para/o-livro.pdf]
"""
import json
import re
import sys
import unicodedata
from collections import OrderedDict
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
CATALOGO = RAIZ / "src" / "catalogo" / "adversarios.json"

RUIDO = re.compile(
    r"^(CAPÍTULO \d+|O HISTORIADOR|O MUNDO|\d{1,3}|\d{3}_\d{3}_O_Um_Anel.*)$",
    re.IGNORECASE,
)

VOGAIS = "a-záéíóúâêôãõç"


def sem_acento(texto):
    return "".join(
        c for c in unicodedata.normalize("NFD", texto) if unicodedata.category(c) != "Mn"
    )


def achatar(texto):
    return sem_acento(" ".join(texto.split())).upper()


def normalizar(texto):
    """Junta hifenizacoes de quebra de linha e colapsa espacos."""
    texto = texto.replace("-\n", "").replace("\n", " ")
    texto = re.sub(r"\s+", " ", texto)
    # O PDF quebra palavras como "criatu- ra"; hifens reais nao tem espaco em volta.
    texto = re.sub(rf"([{VOGAIS}])-\s+([{VOGAIS}])", r"\1\2", texto)
    texto = re.sub(rf"([{VOGAIS}])\s+-\s*([{VOGAIS}])", r"\1\2", texto)
    return re.sub(r"\s+", " ", texto).strip()


def blocos_em_ordem(pagina):
    """Blocos da pagina na ordem de leitura: coluna esquerda inteira, depois a direita."""
    brutos = [b for b in pagina.get_text("blocks") if b[4].strip()]
    meio = pagina.rect.width / 2
    esquerda = sorted([b for b in brutos if b[0] < meio], key=lambda b: b[1])
    direita = sorted([b for b in brutos if b[0] >= meio], key=lambda b: b[1])
    return [b[4].strip() for b in esquerda + direita]


def coletar(caminho, nomes):
    import pymupdf

    doc = pymupdf.open(caminho)
    # Guarda de que pagina veio cada bloco: o bloco de uma criatura nunca passa
    # da pagina seguinte, e sem esse limite o texto vaza por capitulos inteiros.
    sequencia = []
    paginas = []
    for numero, pagina in enumerate(doc):
        blocos = blocos_em_ordem(pagina)
        sequencia.extend(blocos)
        paginas.extend([numero] * len(blocos))

    # Onde cada bloco de estatisticas comeca: "NOME EM MAIUSCULAS Tracos".
    # Os nomes mais longos vem primeiro para "Troll de Pedra Chefe" nao ser
    # confundido com "Troll de Pedra".
    por_tamanho = sorted(nomes, key=len, reverse=True)
    cabecalhos = []
    for i, bloco in enumerate(sequencia):
        achatado = achatar(bloco)
        for nome in por_tamanho:
            if achatado.startswith(sem_acento(nome).upper()):
                cabecalhos.append((i, nome))
                break

    habilidades = {}
    for k, (inicio, nome) in enumerate(cabecalhos):
        seguinte = cabecalhos[k + 1][0] if k + 1 < len(cabecalhos) else len(sequencia)
        proximo = cabecalhos[k + 1][1] if k + 1 < len(cabecalhos) else None
        # No maximo ate o fim da pagina seguinte a do bloco de estatisticas.
        limite = paginas[inicio] + 1
        fim = inicio
        while fim < seguinte and paginas[fim] <= limite:
            fim += 1
        janela = sequencia[inicio:fim]

        comeco = next(
            (j for j, b in enumerate(janela) if "HABILIDADES MORTAIS" in b.upper()), None
        )
        if comeco is None:
            continue

        partes = [
            re.sub(r".*HABILIDADES MORTAIS\s*:?\s*", "", janela[comeco], flags=re.I | re.S)
        ]
        for bloco in janela[comeco + 1:]:
            achatado = " ".join(bloco.split())
            if RUIDO.match(achatado):
                continue
            # O verbete seguinte abre com o nome da proxima criatura.
            if proximo and achatar(bloco).startswith(sem_acento(proximo).upper()):
                break
            # As secoes do livro ("trolls", "lobos dos ermos") sao titulos curtos
            # compostos so de minusculas.
            if len(achatado) < 30 and achatado.islower():
                break
            partes.append(bloco)

        texto = normalizar(" ".join(partes))
        # O livro escreve "HABILIDADES MORTAIS: —" para quem nao tem nenhuma. Sem
        # esta guarda o travessao vira texto e a tela abre uma secao vazia.
        if texto.strip(" .—–-") == "":
            habilidades.setdefault(nome, "")
            continue
        # Fica o trecho mais completo: uma criatura pode aparecer duas vezes no livro.
        if texto and len(texto) > len(habilidades.get(nome, "")):
            habilidades[nome] = texto.rstrip(" .") + "."

    return habilidades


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
    achadas = coletar(caminho, nomes)

    # Um bloco de habilidades real vai de uma linha a umas 900 letras. Acima
    # disso quase certamente entrou o texto da criatura vizinha, e marcar para
    # revisao e melhor do que fingir que esta certo.
    LIMITE_CONFIAVEL = 900
    faltando = []
    suspeitos = []
    sem_nenhuma = []
    for a in adversarios:
        if a["nome"] not in achadas:
            # O verbete existe no livro, mas o script nao conseguiu le-lo.
            faltando.append(a["nome"])
            a["revisar"] = True
            continue

        texto = achadas[a["nome"]]
        if not texto:
            # O livro diz que esta criatura nao tem nenhuma. Isso e um achado,
            # nao uma falha de leitura.
            a["habilidades"] = []
            a["revisar"] = False
            sem_nenhuma.append(a["nome"])
            continue

        a["habilidades"] = [{"nome": "", "texto": texto}]
        a["revisar"] = len(texto) > LIMITE_CONFIAVEL
        if a["revisar"]:
            suspeitos.append(a["nome"])

    dados["_nota"] = (
        "Numeros extraidos por scripts/extrair_adversarios.py; Habilidades Mortais por "
        "scripts/completar_habilidades.py, que le o PDF por blocos para respeitar as duas colunas."
    )
    CATALOGO.write_text(
        json.dumps(dados, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    for a in adversarios:
        marca = "revisar" if a["revisar"] else "ok     "
        tamanho = len(a["habilidades"][0]["texto"]) if a["habilidades"] else 0
        print(f"  {marca} {a['nome']:<32} {tamanho:>4} car")

    limpos = len(adversarios) - len(faltando) - len(suspeitos)
    print(f"\n{limpos} de {len(adversarios)} com texto curto o bastante para confiar.")
    if sem_nenhuma:
        print(f"O livro traz travessao (nao tem nenhuma): {', '.join(sem_nenhuma)}")
    if faltando:
        print(f"Nao foi possivel ler: {', '.join(faltando)}")
    if suspeitos:
        print(f"Longos demais, provavelmente com texto vizinho: {', '.join(suspeitos)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
