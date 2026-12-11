/**
 * A queda dos dados.
 *
 * O resultado ja vem pronto do motor — isto e so a encenacao. Os dados giram
 * mostrando faces aleatorias e param um a um, o Dado de Facanha primeiro, para
 * que a mesa acompanhe em vez de ver o numero aparecer do nada.
 *
 * Enquanto caem, o total e o veredito ficam escondidos: se aparecessem junto, a
 * animacao viraria enfeite e ninguem esperaria por ela.
 */
import { useEffect, useState } from 'react'
import type { Jogada } from '../nucleo/dados'
import { FACE_OLHO, FACE_RUNA } from '../nucleo/dados'

/** Com que frequencia a face provisoria troca enquanto o dado gira. */
const GIRO_MS = 65
/** Quanto tempo todos giram antes do primeiro parar. */
const BASE_MS = 340
/** Intervalo entre uma parada e a proxima. */
const PASSO_MS = 70

/**
 * Quando o dado de indice `i` para, em milissegundos desde o inicio. O Dado de
 * Facanha e o indice 0, e os de Sucesso vem depois.
 */
export function momentoDaParada(indice: number): number {
  return BASE_MS + indice * PASSO_MS
}

/**
 * Quanto dura a queda inteira. A mesa espera por isto a cada jogada, entao
 * precisa ser curto — a maior reserva do jogo e 1 Facanha mais 6 de Sucesso.
 */
export function duracaoDaQueda(quantosDados: number): number {
  return quantosDados <= 0 ? 0 : momentoDaParada(quantosDados - 1)
}

function prefereMenosMovimento(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

export interface QuedaDosDados {
  /** Se aquele dado, na ordem de exibicao, ja parou. */
  parou: (indice: number) => boolean
  /** Se ainda ha dado girando — enquanto sim, o veredito fica escondido. */
  caindo: boolean
  /** Uma face qualquer para mostrar enquanto o dado gira. */
  faceProvisoria: (tipo: 'facanha' | 'sucesso') => string
}

/**
 * `jogada` identifica a rolagem: cada rolagem nova e um objeto novo, e e isso
 * que reinicia a animacao. Passar null deixa tudo parado.
 */
export function useQuedaDosDados(
  jogada: Jogada | null,
  simbolos: { runa: string; olho: string; icone: string },
): QuedaDosDados {
  const quantos = jogada ? jogada.facanha.rolados.length + jogada.dadosSucesso.length : 0
  const [visto, setVisto] = useState<Jogada | null>(null)
  const [parados, setParados] = useState(0)
  // So serve para forcar o redesenho a cada giro; o valor em si nao importa.
  const [, girar] = useState(0)

  // Zerar isto num efeito deixaria um quadro pintado com o resultado ja
  // revelado, antes de a animacao comecar. Ajustar durante o desenho faz o
  // React redesenhar na hora, sem chegar a mostrar.
  if (visto !== jogada) {
    setVisto(jogada)
    setParados(jogada && !jogada.informada && !prefereMenosMovimento() ? 0 : quantos)
  }

  useEffect(() => {
    if (!jogada || jogada.informada || prefereMenosMovimento()) return

    const giro = setInterval(() => girar((n) => n + 1), GIRO_MS)
    const paradas = Array.from({ length: quantos }, (_, i) =>
      setTimeout(() => setParados((p) => Math.max(p, i + 1)), momentoDaParada(i)),
    )
    // Sem isto o intervalo continuaria redesenhando depois do ultimo dado parar.
    const fim = setTimeout(() => clearInterval(giro), duracaoDaQueda(quantos))

    return () => {
      clearInterval(giro)
      clearTimeout(fim)
      paradas.forEach(clearTimeout)
    }
  }, [jogada, quantos])

  return {
    parou: (indice) => indice < parados,
    caindo: parados < quantos,
    faceProvisoria: (tipo) => {
      if (tipo === 'facanha') {
        const n = 1 + Math.floor(Math.random() * 12)
        if (n === FACE_OLHO) return simbolos.olho
        if (n === FACE_RUNA) return simbolos.runa
        return String(n)
      }
      const n = 1 + Math.floor(Math.random() * 6)
      return n === 6 ? simbolos.icone : String(n)
    },
  }
}
