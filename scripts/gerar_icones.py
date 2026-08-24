# -*- coding: utf-8 -*-
"""
Gera os icones dos dois aplicativos.

Sao dois programas que vivem lado a lado na barra de tarefas e no menu Iniciar.
Com o icone padrao do Electron nos dois, ninguem distingue um do outro — entao
cada um ganha uma marca propria, na mesma paleta do app:

  Jogador      o anel dourado sobre o pergaminho
  Historiador  o mesmo anel, mas em vermelho sobre o escuro, com o Olho ao centro

Uso:  python scripts/gerar_icones.py
"""
from pathlib import Path

from PIL import Image, ImageDraw

RAIZ = Path(__file__).resolve().parent.parent
DESTINO = RAIZ / "build"

# A paleta e a mesma de src/estilos.css.
TINTA = (36, 29, 21, 255)
PERGAMINHO = (239, 228, 207, 255)
OURO = (184, 145, 47, 255)
OURO_ESCURO = (138, 106, 36, 255)
SANGUE = (140, 47, 34, 255)

# Desenha grande e reduz: as bordas saem suaves sem precisar de antialias proprio.
ESCALA = 8
LADOS = [16, 24, 32, 48, 64, 128, 256]


def anel(fundo, aro, brilho, olho=None):
    """Um anel grosso centrado, opcionalmente com uma pupila vertical dentro."""
    n = 256 * ESCALA
    img = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # Fundo redondo, para o icone nao virar um quadrado na barra de tarefas.
    d.ellipse([0, 0, n - 1, n - 1], fill=fundo)

    largura = int(n * 0.085)
    margem = int(n * 0.20)
    d.ellipse([margem, margem, n - margem, n - margem], outline=aro, width=largura)

    # Um realce em cima do aro dá a impressao de metal.
    d.arc(
        [margem, margem, n - margem, n - margem],
        start=195, end=310, fill=brilho, width=max(1, largura // 3),
    )

    if olho:
        meio = n // 2
        alturaOlho = int(n * 0.16)
        larguraOlho = int(n * 0.052)
        d.ellipse(
            [meio - larguraOlho, meio - alturaOlho, meio + larguraOlho, meio + alturaOlho],
            fill=olho,
        )

    return img


def gravar(img, nome):
    DESTINO.mkdir(parents=True, exist_ok=True)
    caminho = DESTINO / nome
    # O .ico guarda varios tamanhos; o Windows escolhe conforme o contexto.
    img.save(caminho, format="ICO", sizes=[(l, l) for l in LADOS])
    print(f"  {caminho.relative_to(RAIZ)}  ({', '.join(str(l) for l in LADOS)})")


def main():
    print("Gerando ícones…")
    gravar(anel(PERGAMINHO, OURO_ESCURO, OURO), "icone-jogador.ico")
    gravar(anel(TINTA, SANGUE, OURO, olho=OURO), "icone-historiador.ico")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
