/**
 * As anotacoes que os jogadores fazem por cima do mapa.
 *
 * Os pontos sao guardados em coordenadas da *imagem*, de 0 a 1 — nunca em
 * pixels da tela. E o que faz o desenho ficar preso ao mapa: com zoom 6x ou
 * com a janela redimensionada, o X que marcava a caverna continua sobre a
 * caverna. Guardar pixels da tela pareceria funcionar ate o primeiro zoom.
 *
 * Pelo mesmo motivo a espessura e uma fracao da largura da imagem, e nao um
 * numero de pixels: um traco fino continua fino quando o mapa e ampliado.
 *
 * O desenho e de quem o fez. Fica no navegador dele, e nao viaja na ficha
 * exportada — sao rabiscos de mesa, nao parte do heroi.
 */

/** Um traço: a sequência de pontos por onde o lápis (ou a borracha) passou. */
export interface Traco {
  cor: string
  /** Fração da largura da imagem, para a espessura acompanhar o zoom. */
  espessura: number
  apagador: boolean
  /** Pares [x, y] de 0 a 1, relativos à imagem. */
  pontos: [number, number][]
}

export interface Desenho {
  versao: number
  tracos: Traco[]
}

export const VERSAO_DESENHO = 1

/** Onde o desenho de cada mapa fica guardado, um por arquivo de mapa. */
export function chaveDoDesenho(arquivoDoMapa: string): string {
  return `oUmAnel:desenhoMapa:${arquivoDoMapa}`
}

export function desenhoVazio(): Desenho {
  return { versao: VERSAO_DESENHO, tracos: [] }
}

/**
 * Le o que estava guardado.
 *
 * Nunca lanca: um localStorage corrompido, ou de uma versao futura, nao pode
 * impedir o mapa de abrir — o jogador perde os rabiscos, nao a ferramenta.
 */
export function lerDesenho(bruto: string | null): Desenho {
  if (!bruto) return desenhoVazio()

  try {
    const dados = JSON.parse(bruto)
    if (!dados || typeof dados !== 'object') return desenhoVazio()
    if (typeof dados.versao !== 'number' || dados.versao > VERSAO_DESENHO) return desenhoVazio()
    if (!Array.isArray(dados.tracos)) return desenhoVazio()

    return { versao: VERSAO_DESENHO, tracos: dados.tracos.filter(tracoValido) }
  } catch {
    return desenhoVazio()
  }
}

function tracoValido(t: unknown): t is Traco {
  if (!t || typeof t !== 'object') return false
  const traco = t as Record<string, unknown>
  if (typeof traco.cor !== 'string' || typeof traco.espessura !== 'number') return false
  if (typeof traco.apagador !== 'boolean' || !Array.isArray(traco.pontos)) return false
  // Um traço sem ponto nenhum não desenha nada e só ocupa espaço.
  return (
    traco.pontos.length > 0 &&
    traco.pontos.every(
      (p) => Array.isArray(p) && p.length === 2 && p.every((n) => typeof n === 'number'),
    )
  )
}

/**
 * Converte um ponto da tela para coordenada da imagem.
 *
 * `rect` vem de getBoundingClientRect(), que ja leva o zoom e o arrasto em
 * conta — por isso nao ha conta de transformacao nenhuma aqui.
 */
export function pontoNaImagem(
  rect: { left: number; top: number; width: number; height: number },
  clienteX: number,
  clienteY: number,
): [number, number] {
  if (rect.width <= 0 || rect.height <= 0) return [0, 0]
  const x = (clienteX - rect.left) / rect.width
  const y = (clienteY - rect.top) / rect.height
  // Arrastar para fora da imagem não pode gerar coordenada fora dela.
  return [Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, y))]
}

/** Desfaz o último traço. Devolve o mesmo desenho quando não há o que desfazer. */
export function desfazer(desenho: Desenho): Desenho {
  if (desenho.tracos.length === 0) return desenho
  return { ...desenho, tracos: desenho.tracos.slice(0, -1) }
}

export function acrescentar(desenho: Desenho, traco: Traco): Desenho {
  if (traco.pontos.length === 0) return desenho
  return { ...desenho, tracos: [...desenho.tracos, traco] }
}

/**
 * Se vale a pena guardar. Um desenho sem traço nenhum não precisa ocupar uma
 * chave no navegador.
 */
export function temAlgoParaGuardar(desenho: Desenho): boolean {
  return desenho.tracos.length > 0
}

/** As cores da paleta, na mesma família do resto do app. */
export const CORES = [
  { nome: 'Tinta', valor: '#1b1611' },
  { nome: 'Sangue', valor: '#a8321f' },
  { nome: 'Ouro', valor: '#b8912f' },
  { nome: 'Verde', valor: '#3f7d3a' },
  { nome: 'Sombra', valor: '#5b4675' },
  { nome: 'Pergaminho', valor: '#f7efe0' },
]

/** As três espessuras, em fração da largura da imagem. */
export const ESPESSURAS = [
  { nome: 'fino', valor: 0.0015 },
  { nome: 'médio', valor: 0.004 },
  { nome: 'grosso', valor: 0.009 },
]
