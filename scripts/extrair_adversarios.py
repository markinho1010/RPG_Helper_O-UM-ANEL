# -*- coding: utf-8 -*-
"""
Extrai os blocos de estatisticas de adversarios do PDF de O Um Anel 2a ed.
para src/catalogo/adversarios.json.

Uso:  python scripts/extrair_adversarios.py caminho/para/o-livro.pdf

Os blocos no livro seguem sempre a mesma ordem:
    NOME EM MAIUSCULAS
    Caracteristica, Caracteristica
    NIVEL DE ATRIBUTO / n / RESISTENCIA / n / PODER / n
    ODIO (ou DETERMINACAO) / n / BLOQUEIO / v / ARMADURA / n
    PROFICIENCIAS DE COMBATE: ...
    HABILIDADES MORTAIS: ...
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SAIDA = RAIZ / "src" / "catalogo" / "adversarios.json"

ROTULOS = [
    "NÍVEL DE ATRIBUTO",
    "RESISTÊNCIA",
    "PODER",
    "ÓDIO",
    "DETERMINAÇÃO",
    "BLOQUEIO",
    "ARMADURA",
]


RODAPE = re.compile(r"\d{3}_\d{3}_O_Um_Anel[^ ]*\.indd\s+\d+\s+\d\d/\d\d/\d\d\s+\d\d:\d\d")


def normalizar(texto):
    """Junta hifenizacoes de quebra de linha e colapsa espacos internos."""
    texto = texto.replace("-\n", "").replace("­", "")
    texto = re.sub(r"\s+", " ", texto)
    # O PDF quebra palavras como "envol - vida"; hifens reais ("Herois-jogadores")
    # nao tem espaco em volta, entao so os cercados por espaco sao emendados.
    texto = re.sub(r"([a-záéíóúâêôãõç])\s+-\s+([a-záéíóúâêôãõç])", r"\1\2", texto)
    texto = RODAPE.sub(" ", texto)
    return re.sub(r"\s+", " ", texto).strip()


def sem_acento(texto):
    return "".join(
        c for c in unicodedata.normalize("NFD", texto) if unicodedata.category(c) != "Mn"
    )


def id_de(nome):
    base = sem_acento(nome).lower()
    base = re.sub(r"[^a-z0-9]+", "-", base).strip("-")
    return base


def extrair_texto(caminho_pdf):
    from pypdf import PdfReader

    leitor = PdfReader(caminho_pdf)
    return [(i + 1, p.extract_text() or "") for i, p in enumerate(leitor.pages)]


CABECALHO = re.compile(r"^\s*\d{1,3}\s*$|^\s*(O HISTORIADOR|CAPÍTULO \d+|AVENTUREIROS|O MUNDO)\s*$", re.I)
FOOTER_LINHA = re.compile(r"_O_Um_Anel.*\.indd")


def so_maiusculas(texto):
    letras = [c for c in texto if c.isalpha()]
    return bool(letras) and all(c.isupper() for c in letras) and len(texto) < 60


def titulo_de_secao(texto, acumulado):
    """
    Uma linha curta em Caixa Alta e Baixa, comecando frase nova, e o titulo
    da proxima criatura — e ali que as Habilidades Mortais acabam.
    """
    if len(texto) > 42 or not texto:
        return False
    if not acumulado.rstrip().endswith("."):
        return False
    palavras = [p for p in re.split(r"\s+", texto) if p]
    if not palavras or not palavras[0][:1].isupper():
        return False
    # Titulos nao terminam em pontuacao de frase.
    return not texto.rstrip().endswith((".", ",", ";", ":"))


def habilidades_do_bloco(linhas, inicio, fim):
    """Le as HABILIDADES MORTAIS linha a linha, parando no proximo bloco."""
    j = inicio
    while j < fim and "HABILIDADES MORTAIS" not in linhas[j].upper():
        j += 1
    if j >= fim:
        return ""

    primeira = re.sub(r".*HABILIDADES MORTAIS\s*:?\s*", "", linhas[j], flags=re.I)
    partes = [primeira]
    j += 1
    while j < fim:
        bruto = linhas[j].strip()
        if FOOTER_LINHA.search(bruto) or CABECALHO.match(bruto):
            j += 1
            continue
        if so_maiusculas(bruto) and len(bruto) > 3:
            break
        if titulo_de_secao(bruto, normalizar(" ".join(partes))):
            break
        partes.append(bruto)
        j += 1

    texto = normalizar(" ".join(partes))
    return texto.rstrip(" .") + "." if texto else ""


def parse_bloco(linhas, i, fim_bloco=None, proximo_nome=None):
    """
    `i` aponta para a linha 'NÍVEL DE ATRIBUTO' e `fim_bloco` para o inicio do
    proximo adversario, para as HABILIDADES MORTAIS nao vazarem no texto
    seguinte. Volta o dicionario do adversario, ou None se a forma nao bater.
    """
    # O nome fica acima do rotulo e pode ocupar mais de uma linha
    # ("TROLL DAS CAVERNAS" / "FURTIVO"); as caracteristicas ficam entre
    # o nome e o rotulo, em caixa mista.
    fim_nome = None
    for j in range(i - 1, max(-1, i - 6), -1):
        linha = linhas[j].strip()
        if not linha:
            continue
        if so_maiusculas(linha):
            fim_nome = j
            break
    if fim_nome is None:
        return None

    inicio_nome = fim_nome
    while inicio_nome - 1 >= 0 and so_maiusculas(linhas[inicio_nome - 1].strip()):
        inicio_nome -= 1

    nome = " ".join(linhas[k].strip() for k in range(inicio_nome, fim_nome + 1))
    nome = re.sub(r"\s+", " ", nome).strip()

    caracteristicas = []
    for k in range(fim_nome + 1, i):
        candidato = linhas[k].strip()
        if candidato and not candidato.startswith("NÍVEL"):
            caracteristicas = [c.strip() for c in candidato.split(",") if c.strip()]

    # Depois do rotulo vem uma sequencia alternando rotulo / valor.
    valores = {}
    j = i
    rotulo_atual = None
    limite = min(len(linhas), i + 26)
    while j < limite:
        linha = normalizar(linhas[j])
        if not linha:
            j += 1
            continue
        # O PDF quebra rotulos no meio ("DETER MINAÇÃO"), entao a comparacao
        # ignora espacos — e o resto da linha precisa ser medido do mesmo jeito.
        achatado = re.sub(r"\s+", "", linha).upper()
        casou = None
        for rotulo in ROTULOS:
            if achatado.startswith(rotulo.replace(" ", "")):
                casou = rotulo
                break
        if casou:
            rotulo_atual = casou
            resto = achatado[len(casou.replace(" ", "")):].strip()
            if resto:
                valores[rotulo_atual] = resto
                rotulo_atual = None
        elif rotulo_atual:
            valores[rotulo_atual] = linha
            rotulo_atual = None
        elif linha.upper().startswith("PROFICIÊNCIAS DE COMBATE"):
            break
        j += 1

    # Proficiencias e habilidades vem como paragrafos livres, ate o proximo bloco.
    limite_texto = fim_bloco if fim_bloco is not None else min(len(linhas), i + 40)
    resto_texto = normalizar(" ".join(linhas[i:limite_texto]))
    prof = re.search(
        r"PROFICIÊNCIAS DE COMBATE\s*:\s*(.*?)(?:HABILIDADES MORTAIS|$)", resto_texto, re.S
    )
    texto_habilidades = habilidades_do_bloco(linhas, i, limite_texto)

    def numero(chave, padrao=0):
        bruto = valores.get(chave, "")
        achado = re.search(r"-?\d+", bruto)
        return int(achado.group()) if achado else padrao

    tipo_vontade = "odio" if "ÓDIO" in valores else "determinacao"
    vontade = numero("ÓDIO") if tipo_vontade == "odio" else numero("DETERMINAÇÃO")

    ataques = []
    if prof:
        for pedaco in re.split(r",(?![^()]*\))", prof.group(1)):
            pedaco = pedaco.strip().rstrip(".")
            if not pedaco:
                continue
            m = re.match(r"(.+?)\s+(\d+)\s*\((\d+)/(\d+)(?:,\s*(.*))?\)", pedaco)
            if m:
                ataques.append(
                    {
                        "nome": m.group(1).strip(),
                        "nivel": int(m.group(2)),
                        "dano": int(m.group(3)),
                        "ferimento": int(m.group(4)),
                        "especiais": [e.strip() for e in (m.group(5) or "").split(",") if e.strip()],
                    }
                )

    return {
        "id": id_de(nome),
        "nome": nome.title(),
        "tipoVontade": tipo_vontade,
        "vontade": vontade,
        "atributo": numero("NÍVEL DE ATRIBUTO"),
        "resistencia": numero("RESISTÊNCIA"),
        "poder": numero("PODER"),
        "bloqueio": numero("BLOQUEIO"),
        "armadura": numero("ARMADURA"),
        "ataques": ataques,
        "habilidades": [{"nome": "", "texto": texto_habilidades}] if texto_habilidades else [],
        # O PDF e de duas colunas e o texto sai embaralhado: em alguns blocos as
        # Habilidades Mortais nao ficam recuperaveis com seguranca. Marcamos para
        # revisao em vez de arriscar colar a habilidade da criatura errada.
        "revisar": (not texto_habilidades) or len(texto_habilidades) > 600,
        "caracteristicas": caracteristicas,
    }


def main():
    if len(sys.argv) < 2:
        pdfs = list(RAIZ.glob("*.pdf"))
        if not pdfs:
            print("Informe o caminho do PDF: python scripts/extrair_adversarios.py livro.pdf")
            return 1
        caminho = pdfs[0]
    else:
        caminho = Path(sys.argv[1])

    print(f"Lendo {caminho.name}…")
    paginas = extrair_texto(caminho)
    linhas = []
    for _, texto in paginas:
        linhas.extend(texto.split("\n"))

    rotulos = [i for i, l in enumerate(linhas) if l.strip().startswith("NÍVEL DE ATRIBUTO")]

    def inicio_do_nome(i):
        """Primeira linha do nome do adversario cujo rotulo esta em `i`."""
        fim = None
        for j in range(i - 1, max(-1, i - 6), -1):
            texto = linhas[j].strip()
            if not texto:
                continue
            letras = [c for c in texto if c.isalpha()]
            if letras and all(c.isupper() for c in letras) and len(texto) < 60:
                fim = j
                break
        if fim is None:
            return i
        inicio = fim
        while inicio - 1 >= 0:
            anterior = linhas[inicio - 1].strip()
            letras = [c for c in anterior if c.isalpha()]
            if letras and all(c.isupper() for c in letras) and len(anterior) < 60:
                inicio -= 1
            else:
                break
        return inicio

    def nome_em(i):
        inicio = inicio_do_nome(i)
        fim = inicio
        while fim < i and linhas[fim].strip():
            letras = [c for c in linhas[fim].strip() if c.isalpha()]
            if not (letras and all(c.isupper() for c in letras)):
                break
            fim += 1
        return re.sub(r"\s+", " ", " ".join(linhas[k].strip() for k in range(inicio, fim))).strip()

    adversarios = []
    vistos = set()
    for k, i in enumerate(rotulos):
        tem_proximo = k + 1 < len(rotulos)
        fim = inicio_do_nome(rotulos[k + 1]) if tem_proximo else min(len(linhas), i + 40)
        proximo = nome_em(rotulos[k + 1]) if tem_proximo else None
        bloco = parse_bloco(linhas, i, fim, proximo)
        if bloco and bloco["id"] and bloco["id"] not in vistos and bloco["resistencia"] > 0:
            vistos.add(bloco["id"])
            adversarios.append(bloco)

    SAIDA.parent.mkdir(parents=True, exist_ok=True)
    SAIDA.write_text(
        json.dumps(
            {
                "_fonte": "O Um Anel 2a ed., Cap. 8 - O Historiador, secao Adversarios",
                "_nota": "Extraido automaticamente do PDF por scripts/extrair_adversarios.py. Confira os blocos antes de usar em mesa.",
                "adversarios": adversarios,
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )
    print(f"{len(adversarios)} adversários gravados em {SAIDA.relative_to(RAIZ)}")
    for a in adversarios:
        print(f"  {a['nome']:<34} R{a['resistencia']:<4} {a['tipoVontade']} {a['vontade']}  {len(a['ataques'])} ataque(s)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
