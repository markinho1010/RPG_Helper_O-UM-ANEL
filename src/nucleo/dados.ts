/**
 * Motor de dados de O Um Anel 2a edicao.
 *
 * Regras implementadas (Cap. 2 - Resolucao de Acoes, p. 17-23):
 *  - Dado de Facanha: faces 1-10 + runa de Gandalf + Olho de Sauron.
 *  - Dados de Sucesso: d6 com icone de Sucesso no 6; 1/2/3 sao "vazados".
 *  - Favorecida / Desfavorecida: 2 Dados de Facanha, melhor / pior resultado.
 *  - Arrasado: Olho de Sauron faz a acao falhar independentemente do total.
 *  - Exausto: Dados de Sucesso mostrando 1, 2 ou 3 contam como zero.
 *  - Sucesso Magico: sucesso automatico, o total numerico e desconsiderado.
 *  - Adversarios: os significados da runa e do Olho sao invertidos (p. 144).
 */

export type FaceFacanha =
  | { tipo: 'numero'; valor: number }
  | { tipo: 'runa' }
  | { tipo: 'olho' }

export interface DadoSucesso {
  /** Face fisica do dado, 1 a 6. */
  face: number
  /** 6 traz o icone elfico de Sucesso. */
  icone: boolean
  /** Face vazada (1, 2 ou 3) zerada porque o heroi esta Exausto. */
  anuladoPorExaustao: boolean
  /** Quanto este dado de fato somou ao total. */
  valor: number
}

export interface OpcoesJogada {
  /** Numero Alvo a superar (normalmente 20 - Atributo). */
  numeroAlvo: number
  /** Quantidade de Dados de Sucesso ja com bonus e penalidades aplicados. */
  dadosSucesso: number
  favorecida?: boolean
  desfavorecida?: boolean
  exausto?: boolean
  arrasado?: boolean
  /** Jogada feita pelo Historiador para um servo da Sombra. */
  adversario?: boolean
  /** Gastou Esperanca por um artefato ou talento magico: sucesso automatico. */
  sucessoMagico?: boolean
}

export interface Jogada {
  facanha: {
    rolados: FaceFacanha[]
    escolhido: FaceFacanha
    /** Valor numerico com que o Dado de Facanha entrou na soma. */
    valor: number
  }
  dadosSucesso: DadoSucesso[]
  total: number
  numeroAlvo: number
  sucesso: boolean
  /** Quantidade de icones de Sucesso obtidos. */
  icones: number
  /** 0 = sucesso simples, 1 = grande sucesso, 2 = sucesso extraordinario. */
  grau: 0 | 1 | 2
  /** Frase curta explicando por que a jogada teve o resultado que teve. */
  motivo: string
  opcoes: OpcoesJogada
  /** Faces digitadas pelo Historiador: nada a animar. */
  informada?: boolean
}

const d = (lados: number) => Math.floor(Math.random() * lados) + 1

/** Faces especiais do Dado de Facanha, como o livro numera (p. 16). */
export const FACE_OLHO = 11
export const FACE_RUNA = 12

function rolarFacanha(): FaceFacanha {
  const face = d(12)
  if (face === FACE_OLHO) return { tipo: 'olho' }
  if (face === FACE_RUNA) return { tipo: 'runa' }
  return { tipo: 'numero', valor: face }
}

/**
 * Ordem de qualidade de um Dado de Facanha, do pior para o melhor.
 * Para herois: Olho < 1..10 < runa. Para adversarios a ordem se inverte.
 */
function qualidade(face: FaceFacanha, adversario: boolean): number {
  if (face.tipo === 'runa') return adversario ? -1 : 11
  if (face.tipo === 'olho') return adversario ? 11 : -1
  return face.valor
}

/** Quanto a face soma ao total da jogada. Runa e Olho valem zero numericamente. */
export function valorNumerico(face: FaceFacanha): number {
  return face.tipo === 'numero' ? face.valor : 0
}

/** Faces que o Historiador viu na mesa: d12 de 1 a 12 (11 Olho, 12 Runa) e cada d6. */
export interface FacesInformadas {
  facanha: number[]
  sucesso: number[]
}

export function faceDoD12(n: number): FaceFacanha {
  if (n === FACE_OLHO) return { tipo: 'olho' }
  if (n === FACE_RUNA) return { tipo: 'runa' }
  return { tipo: 'numero', valor: Math.min(10, Math.max(1, Math.round(n))) }
}

/**
 * Le uma jogada feita com dados de verdade (ou do Owlbear). Mesma regra de
 * `rolar`, mas com as faces que o Historiador digitou: o app nao sorteia nada.
 */
export function lerJogada(opcoes: OpcoesJogada, faces: FacesInformadas): Jogada {
  return { ...rolar(opcoes, faces), informada: true }
}

export function rolar(opcoes: OpcoesJogada, informadas?: FacesInformadas): Jogada {
  const {
    numeroAlvo,
    dadosSucesso: quantidade,
    exausto = false,
    arrasado = false,
    adversario = false,
    sucessoMagico = false,
  } = opcoes

  // Favorecida e Desfavorecida ao mesmo tempo se cancelam: joga-se um dado so (p. 20).
  const favorecida = !!opcoes.favorecida && !opcoes.desfavorecida
  const desfavorecida = !!opcoes.desfavorecida && !opcoes.favorecida
  const doisDados = favorecida || desfavorecida

  const rolados = informadas
    ? (doisDados ? informadas.facanha.slice(0, 2) : informadas.facanha.slice(0, 1)).map(faceDoD12)
    : doisDados
      ? [rolarFacanha(), rolarFacanha()]
      : [rolarFacanha()]

  let escolhido = rolados[0]
  if (doisDados) {
    const [a, b] = rolados
    const qa = qualidade(a, adversario)
    const qb = qualidade(b, adversario)
    escolhido = favorecida ? (qa >= qb ? a : b) : qa <= qb ? a : b
  }

  const dados: DadoSucesso[] = []
  for (let i = 0; i < Math.max(0, quantidade); i++) {
    const face = informadas ? Math.min(6, Math.max(1, Math.round(informadas.sucesso[i] ?? 1))) : d(6)
    const vazada = face <= 3
    const anuladoPorExaustao = exausto && vazada
    dados.push({
      face,
      icone: face === 6,
      anuladoPorExaustao,
      valor: anuladoPorExaustao ? 0 : face,
    })
  }

  const icones = dados.filter((x) => x.icone).length
  const valorFacanha = valorNumerico(escolhido)
  const total = valorFacanha + dados.reduce((s, x) => s + x.valor, 0)

  // Runa e Olho tem significado trocado quando quem joga e um adversario.
  const runaEhSucessoAutomatico = escolhido.tipo === (adversario ? 'olho' : 'runa')
  const olhoEhFalhaAutomatica = escolhido.tipo === (adversario ? 'runa' : 'olho')

  let sucesso: boolean
  let motivo: string

  if (arrasado && olhoEhFalhaAutomatica) {
    // Arrasado tem precedencia: o Olho faz a acao falhar, qualquer que seja o total.
    sucesso = false
    motivo = adversario
      ? 'Arrasado: a runa de Gandalf faz a ação falhar.'
      : 'Arrasado: o Olho de Sauron faz a ação falhar.'
  } else if (sucessoMagico) {
    sucesso = true
    motivo = 'Sucesso Mágico: sucesso automático, o total numérico é desconsiderado.'
  } else if (runaEhSucessoAutomatico) {
    sucesso = true
    motivo = adversario
      ? 'Olho de Sauron: sucesso automático.'
      : 'Runa de Gandalf: sucesso automático.'
  } else {
    sucesso = total >= numeroAlvo
    // Sem estar Arrasado, o Olho nao faz a acao falhar: ele so nao soma nada
    // (p. 17). Quem ve o resultado precisa saber que a soma perdeu o d12, senao
    // parece que o app esqueceu de conta-lo.
    const zerouAFacanha = olhoEhFalhaAutomatica
      ? adversario
        ? 'A runa de Gandalf conta como zero para um servo da Sombra. '
        : 'O Olho de Sauron conta como zero: o Dado de Façanha não soma nada. '
      : ''
    motivo =
      zerouAFacanha +
      (sucesso
        ? `Total ${total} alcança o NA ${numeroAlvo}.`
        : `Total ${total} não alcança o NA ${numeroAlvo}.`)
  }

  const grau: 0 | 1 | 2 = !sucesso ? 0 : icones === 0 ? 0 : icones === 1 ? 1 : 2

  return {
    facanha: { rolados, escolhido, valor: valorFacanha },
    dadosSucesso: dados,
    total,
    numeroAlvo,
    sucesso,
    icones,
    grau,
    motivo,
    opcoes,
  }
}

/**
 * Joga apenas um Dado de Facanha. Usado nas tabelas que consultam o dado
 * diretamente, como os Eventos de Jornada (p. 112).
 */
export function rolarDadoFacanha(opcoes: {
  favorecida?: boolean
  desfavorecida?: boolean
  adversario?: boolean
} = {}): { rolados: FaceFacanha[]; escolhido: FaceFacanha } {
  const favorecida = !!opcoes.favorecida && !opcoes.desfavorecida
  const desfavorecida = !!opcoes.desfavorecida && !opcoes.favorecida
  const adversario = !!opcoes.adversario

  if (!favorecida && !desfavorecida) {
    const face = rolarFacanha()
    return { rolados: [face], escolhido: face }
  }

  const rolados = [rolarFacanha(), rolarFacanha()]
  const [a, b] = rolados
  const qa = qualidade(a, adversario)
  const qb = qualidade(b, adversario)
  const escolhido = favorecida ? (qa >= qb ? a : b) : qa <= qb ? a : b
  return { rolados, escolhido }
}

export function rotuloGrau(jogada: Jogada): string {
  if (!jogada.sucesso) return 'Fracasso'
  if (jogada.grau === 0) return 'Sucesso'
  if (jogada.grau === 1) return 'Grande sucesso'
  return 'Sucesso extraordinário'
}
