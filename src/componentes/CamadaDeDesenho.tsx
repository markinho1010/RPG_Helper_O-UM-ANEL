/**
 * A camada onde se rabisca o mapa.
 *
 * O canvas fica dentro do mesmo elemento transformado que a imagem, e ocupa
 * exatamente o espaco dela. Assim o zoom e o arrasto do mapa arrastam o desenho
 * junto de graca, sem uma linha de conta — e nao ha como os dois sairem do
 * lugar um do outro.
 *
 * A resolucao do canvas acompanha a da imagem, e nao a da janela: e o que
 * mantem o traco nitido quando o jogador amplia o mapa para achar um vilarejo.
 */
import { useEffect, useRef, useState } from 'react'
import type { Desenho, Traco } from '../nucleo/desenhoMapa'
import { pontoNaImagem } from '../nucleo/desenhoMapa'

/** Teto da resolucao do canvas. Os mapas do livro saem bem maiores que isto. */
const LARGURA_MAXIMA = 2400

export type Ferramenta = 'mover' | 'lapis' | 'borracha'

export default function CamadaDeDesenho({
  desenho,
  ferramenta,
  cor,
  espessura,
  tamanhoDaImagem,
  aoTerminarTraco,
}: {
  desenho: Desenho
  ferramenta: Ferramenta
  cor: string
  espessura: number
  /** Proporção da imagem, para o canvas nascer com a mesma forma. */
  tamanhoDaImagem: { largura: number; altura: number } | null
  aoTerminarTraco: (traco: Traco) => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [rascunho, setRascunho] = useState<Traco | null>(null)
  const desenhando = useRef(false)

  const largura = Math.min(LARGURA_MAXIMA, tamanhoDaImagem?.largura || LARGURA_MAXIMA)
  const altura = tamanhoDaImagem
    ? Math.round((largura * tamanhoDaImagem.altura) / tamanhoDaImagem.largura)
    : Math.round(largura * 0.7)

  // Redesenha tudo a cada mudança. São poucos traços, e desenhar do zero evita
  // toda uma classe de bug de camada suja.
  useEffect(() => {
    const tela = canvas.current
    const ctx = tela?.getContext('2d')
    if (!tela || !ctx) return

    ctx.clearRect(0, 0, tela.width, tela.height)
    for (const traco of desenho.tracos) pintar(ctx, traco, tela.width, tela.height)
    if (rascunho) pintar(ctx, rascunho, tela.width, tela.height)
  }, [desenho, rascunho, largura, altura])

  const posicao = (e: React.PointerEvent): [number, number] => {
    const rect = canvas.current!.getBoundingClientRect()
    return pontoNaImagem(rect, e.clientX, e.clientY)
  }

  const comecar = (e: React.PointerEvent) => {
    if (ferramenta === 'mover') return
    // Sem isto, tirar o dedo fora do canvas deixaria o traço aberto para sempre.
    e.currentTarget.setPointerCapture(e.pointerId)
    e.stopPropagation()
    desenhando.current = true
    setRascunho({
      cor,
      espessura,
      apagador: ferramenta === 'borracha',
      pontos: [posicao(e)],
    })
  }

  const seguir = (e: React.PointerEvent) => {
    if (!desenhando.current) return
    e.stopPropagation()
    setRascunho((r) => (r ? { ...r, pontos: [...r.pontos, posicao(e)] } : r))
  }

  const terminar = (e: React.PointerEvent) => {
    if (!desenhando.current) return
    e.stopPropagation()
    desenhando.current = false
    setRascunho((r) => {
      if (r) aoTerminarTraco(r)
      return null
    })
  }

  return (
    <canvas
      ref={canvas}
      width={largura}
      height={altura}
      className={`camada-desenho ${ferramenta}`}
      // A camada só intercepta o ponteiro quando há ferramenta escolhida;
      // em 'mover' ela some do caminho e o arrasto do mapa volta a funcionar.
      style={{ pointerEvents: ferramenta === 'mover' ? 'none' : 'auto' }}
      onPointerDown={comecar}
      onPointerMove={seguir}
      onPointerUp={terminar}
      onPointerCancel={terminar}
    />
  )
}

/** Pinta um traço no canvas, convertendo as coordenadas normalizadas. */
function pintar(
  ctx: CanvasRenderingContext2D,
  traco: Traco,
  largura: number,
  altura: number,
): void {
  const pontos = traco.pontos
  if (pontos.length === 0) return

  ctx.save()
  // A borracha apaga o que já foi desenhado sem tocar no mapa: o canvas é uma
  // camada à parte, e destination-out só come os pixels dela.
  ctx.globalCompositeOperation = traco.apagador ? 'destination-out' : 'source-over'
  ctx.strokeStyle = traco.cor
  ctx.fillStyle = traco.cor
  ctx.lineWidth = Math.max(1, traco.espessura * largura)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  // Um clique sem arrasto: um ponto, e não uma linha de comprimento zero, que
  // não desenharia nada.
  if (pontos.length === 1) {
    ctx.beginPath()
    ctx.arc(pontos[0][0] * largura, pontos[0][1] * altura, ctx.lineWidth / 2, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
    return
  }

  ctx.beginPath()
  ctx.moveTo(pontos[0][0] * largura, pontos[0][1] * altura)
  for (const [x, y] of pontos.slice(1)) ctx.lineTo(x * largura, y * altura)
  ctx.stroke()
  ctx.restore()
}
