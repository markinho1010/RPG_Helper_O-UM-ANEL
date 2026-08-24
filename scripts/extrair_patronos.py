# -*- coding: utf-8 -*-
"""
Extrai os retratos dos Patronos do PDF do livro para public/patronos/.

Cada Patrono tem uma ilustracao no Apendice (p. 213-220 do livro). Os retratos
sao recortados por regiao da pagina, e nao extraidos como imagem solta: no PDF
eles vem sobrepostos ao fundo de pergaminho, e a imagem solta sairia sem ele —
com as bordas duras, destoando do resto do app.

As regioes foram conferidas uma a uma, olhando as paginas renderizadas. O Tom
Bombadil e o unico que nao tem retrato proprio: usa a ilustracao de pagina
inteira que fecha a secao, ele sentado sob a arvore na Floresta Velha.

Uso:  python scripts/extrair_patronos.py [caminho/para/o-livro.pdf]
"""
import json
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
DESTINO = RAIZ / "public" / "patronos"

# (pagina do PDF, id do catalogo, retangulo x0,y0,largura,altura em pontos)
RETRATOS = [
    (215, "balin", (282, 69, 247, 305)),
    (216, "bilbo", (36, 400, 275, 340)),
    (218, "cirdan", (304, 106, 291, 410)),
    (219, "gandalf", (28, 373, 255, 329)),
    (220, "gilraen", (299, 301, 289, 396)),
    # Sem retrato proprio: a ilustracao de pagina inteira que fecha a secao.
    (222, "tom-bombadil", (45, 51, 548, 699)),
]

# Alto o bastante para o retrato aguentar o cartao da tela sem borrar, e ainda
# leve: sao seis imagens que o app do jogador carrega junto.
DPI = 150


def main():
    import pymupdf

    caminho = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if caminho is None:
        pdfs = sorted(RAIZ.glob("*.pdf"))
        if not pdfs:
            print("Informe o caminho do PDF.")
            return 1
        caminho = pdfs[0]

    doc = pymupdf.open(caminho)
    DESTINO.mkdir(parents=True, exist_ok=True)

    indice = []
    print(f"Lendo {caminho.name}…")
    for pagina, id_patrono, (x, y, largura, altura) in RETRATOS:
        if pagina >= doc.page_count:
            print(f"  pulando {id_patrono}: o PDF não tem a página {pagina}.")
            continue

        recorte = pymupdf.Rect(x, y, x + largura, y + altura)
        pix = doc[pagina].get_pixmap(dpi=DPI, clip=recorte)
        arquivo = DESTINO / f"{id_patrono}.jpg"
        pix.save(arquivo)
        indice.append({"id": id_patrono, "arquivo": f"{id_patrono}.jpg"})
        print(f"  {arquivo.relative_to(RAIZ)}  {pix.width}x{pix.height}")

    (DESTINO / "patronos.json").write_text(
        json.dumps({"patronos": indice}, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"\n{len(indice)} retrato(s) em {DESTINO.relative_to(RAIZ)}.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
