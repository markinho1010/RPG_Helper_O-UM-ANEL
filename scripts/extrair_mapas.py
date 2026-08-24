# -*- coding: utf-8 -*-
"""
Extrai os mapas do PDF do livro para public/mapas/, onde o app os serve.

As guardas do livro (as paginas em paisagem, no comeco e no fim) trazem o Mapa
dos Jogadores e o mapa com a grade hexagonal. Aqui elas sao renderizadas como
imagem, ja que sao compostas por varias camadas sobrepostas — extrair as
imagens soltas devolveria pedacos.

Uso:  python scripts/extrair_mapas.py [caminho/para/o-livro.pdf]

O app tambem aceita qualquer imagem que voce largue em public/mapas/: se voce
tiver um mapa melhor, ou desenhar o seu, e so por o arquivo la.
"""
import json
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
DESTINO = RAIZ / "public" / "mapas"

# As duas paginas duplas do livro que trazem os mapas. As guardas decorativas
# ficam de fora: elas nao tem mapa nenhum.
PAGINAS = [
    (2, "mapa-dos-jogadores", "Mapa dos Jogadores",
     "Eriador com os nomes em ingles e em portugues, como um aventureiro experiente a conhece."),
    (245, "mapa-da-jornada", "Mapa da Jornada",
     "O mesmo territorio com a grade hexagonal, e o resumo das Jogadas de Marcha na margem."),
]

# 200 DPI porque este e um mapa para ampliar; ainda assim fica leve para a rede local.
DPI = 200


def main():
    import pymupdf

    caminho = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if caminho is None:
        pdfs = sorted(RAIZ.glob("*.pdf"))
        if not pdfs:
            print("Informe o caminho do PDF: python scripts/extrair_mapas.py livro.pdf")
            return 1
        caminho = pdfs[0]

    print(f"Lendo {caminho.name}…")
    doc = pymupdf.open(caminho)
    DESTINO.mkdir(parents=True, exist_ok=True)

    catalogo = []
    for numero, arquivo, nome, descricao in PAGINAS:
        indice = numero - 1
        if indice >= len(doc):
            print(f"  página {numero} não existe neste PDF, pulando")
            continue

        pagina = doc[indice]
        largura = pagina.rect.width
        altura = pagina.rect.height
        if largura <= altura:
            print(f"  página {numero} não está em paisagem ({largura:.0f}x{altura:.0f}pt) — confira")

        imagem = pagina.get_pixmap(dpi=DPI)
        saida = DESTINO / f"{arquivo}.jpg"
        imagem.pil_save(saida, format="JPEG", quality=82, optimize=True)

        tamanho = saida.stat().st_size // 1024
        print(f"  {saida.name}: {imagem.width}x{imagem.height}px, {tamanho}KB")
        catalogo.append(
            {
                "arquivo": f"/mapas/{arquivo}.jpg",
                "nome": nome,
                "descricao": descricao,
                "largura": imagem.width,
                "altura": imagem.height,
            }
        )

    if not catalogo:
        print("Nenhum mapa extraído.")
        return 1

    indice = DESTINO / "mapas.json"
    indice.write_text(
        json.dumps({"mapas": catalogo}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(f"\n{len(catalogo)} mapa(s) em {DESTINO.relative_to(RAIZ)}")
    print("Índice gravado em public/mapas/mapas.json")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
