/**
 * Regras da Jornada (Cap. 6, p. 108-113).
 *
 * O motor de uma viagem e a Jogada de Marcha: o Guia joga VIAGEM e o resultado
 * diz a quantos hexagonos adiante o proximo evento acontece — ou que a
 * Companhia chegou, se o alcance cobrir o que falta.
 */
import type { FaceFacanha, Jogada } from './dados'
import tabelas from '../catalogo/tabelas.json'

export const ESTACOES = tabelas.estacoes
export const JOGADA_DE_MARCHA = tabelas.jogadaDeMarcha
export const ESCALA_DA_JORNADA = tabelas.escalaDaJornada

/** Hexagonos que o evento fica adiante quando a Jogada de Marcha fracassa. */
export function hexagonosNaFalha(estacao: string): number {
  return ESTACOES.find((e) => e.id === estacao)?.hexagonosNaFalha ?? 2
}

export interface ResultadoDaMarcha {
  /** Quantos hexagonos a Companhia avanca ate o proximo evento. */
  alcance: number
  /** True quando o alcance cobre o que faltava: a jornada acaba aqui. */
  chegou: boolean
  /** Hexagonos que ainda faltam depois de avancar. */
  restantes: number
  explicacao: string
}

/**
 * Le uma Jogada de Marcha (p. 110). No fracasso o evento vem 2 hexagonos
 * adiante na Primavera e no Verao, 1 no Outono e no Inverno. No sucesso vem 3,
 * mais 1 por icone. Se o alcance cobrir o que falta, a Companhia chegou.
 */
export function lerJogadaDeMarcha(
  jogada: Jogada,
  estacao: string,
  hexagonosRestantes: number,
): ResultadoDaMarcha {
  const alcance = jogada.sucesso ? 3 + jogada.icones : hexagonosNaFalha(estacao)
  const chegou = alcance >= hexagonosRestantes
  const nomeEstacao = ESTACOES.find((e) => e.id === estacao)?.nome ?? estacao

  const explicacao = jogada.sucesso
    ? `Sucesso: 3 hexágonos${jogada.icones > 0 ? ` + ${jogada.icones} por ícone` : ''} = ${alcance}.`
    : `Fracasso no ${nomeEstacao}: o evento vem ${alcance} hexágono(s) adiante.`

  return {
    alcance,
    chegou,
    restantes: Math.max(0, hexagonosRestantes - alcance),
    explicacao,
  }
}

export interface DuracaoDaViagem {
  dias: number
  fadigaExtra: number
  passos: string[]
}

/**
 * Duracao em dias (p. 111): 1 dia por hexagono, mais 1 por hexagono de terreno
 * dificil. A cavalo, metade arredondando para cima. Em marcha forcada, 1 dia a
 * cada 2 hexagonos, ao custo de 1 Fadiga por dia.
 */
export function duracaoDaViagem(opcoes: {
  hexagonos: number
  hexagonosDificeis: number
  aCavalo: boolean
  marchaForcada: boolean
}): DuracaoDaViagem {
  const { hexagonos, hexagonosDificeis, aCavalo, marchaForcada } = opcoes
  const passos: string[] = []

  let dias = marchaForcada ? Math.ceil(hexagonos / 2) : hexagonos
  passos.push(
    marchaForcada
      ? `Marcha forçada: 1 dia a cada 2 hexágonos — ${hexagonos} viram ${dias}.`
      : `${hexagonos} hexágono(s) = ${dias} dia(s).`,
  )

  if (hexagonosDificeis > 0) {
    dias += hexagonosDificeis
    passos.push(`+${hexagonosDificeis} dia(s) por terreno difícil.`)
  }

  if (aCavalo) {
    const antes = dias
    dias = Math.ceil(dias / 2)
    passos.push(`A cavalo: metade de ${antes}, arredondando para cima = ${dias}.`)
  }

  // A marcha forcada cobra 1 ponto de Fadiga por dia marchado.
  const fadigaExtra = marchaForcada ? dias : 0
  if (marchaForcada) {
    passos.push(`Cada herói ganha ${fadigaExtra} ponto(s) de Fadiga pela marcha forçada.`)
  }

  return { dias, fadigaExtra, passos }
}

/** Jornadas acima de 20 hexagonos devem ser divididas em etapas (p. 109). */
export function precisaDividir(hexagonos: number): boolean {
  return hexagonos > 20
}

/**
 * Alivio da Fadiga no fim da viagem (p. 111): um sucesso em VIAGEM tira 1
 * ponto, mais 1 por icone. A montaria ja abateu o Vigor dela antes disso.
 */
export function alivioDeFadiga(jogada: Jogada, vigorDaMontaria = 0): number {
  const pelaJogada = jogada.sucesso ? 1 + jogada.icones : 0
  return vigorDaMontaria + pelaJogada
}

/* ------------------------------------------------------------------ */
/*  Eventos de Jornada (p. 112-114)                                    */
/* ------------------------------------------------------------------ */

export const EVENTOS_JORNADA = tabelas.eventosJornada
export const NARRACAO_DE_EVENTOS = tabelas.narracaoDeEventos
export const MODIFICADORES_DO_EVENTO = tabelas.modificadoresDoEvento

export type Evento = (typeof EVENTOS_JORNADA)[number]
export type NarracaoDeEvento = (typeof NARRACAO_DE_EVENTOS)[number]

/**
 * A orientacao de narracao daquele evento.
 *
 * O livro dedica uma secao inteira a isto (p. 114): o Historiador improvisa uma
 * cena curta a partir de quem foi o alvo e de qual pericia foi testada. Sem
 * isso na tela, o que sobra e o nome do evento e um numero de Fadiga — e a
 * mesa fica esperando o mestre inventar do nada.
 */
export function narracaoDoEvento(nome: string): NarracaoDeEvento | null {
  return NARRACAO_DE_EVENTOS.find((n) => n.evento === nome) ?? null
}

/** Se o desfecho do teste muda alguma coisa alem da Fadiga de sempre. */
export function desfechoImporta(evento: Evento): { falha: boolean; sucesso: boolean } {
  return { falha: evento.seFalhar.length > 0, sucesso: evento.seAcertar.length > 0 }
}

/**
 * O que acontece depois que o jogador rola. `null` quando aquele desfecho nao
 * traz nada de especial — so a Fadiga, que todo evento cobra de qualquer jeito.
 */
export function consequenciaDoEvento(evento: Evento, passou: boolean): string | null {
  const texto = passou ? evento.seAcertar : evento.seFalhar
  return texto.length > 0 ? texto : null
}

export interface EfeitoAplicavel {
  tipo: 'fadiga' | 'sombra' | 'esperanca' | 'ferido' | 'dias'
  quem: 'alvo' | 'todos' | 'companhia'
  valor: number
  /** A frase que o Historiador le antes de confirmar. */
  texto: string
}

/**
 * O que o app aplica sozinho, depois de saber o desfecho do teste.
 *
 * So entra aqui o que e mecanico e sem ambiguidade. O resto do evento —
 * "improvisa um encontro que favorece a Companhia" — e narracao, e fica de
 * fora de proposito: o app nao tem o que inventar no lugar do Historiador.
 *
 * A Fadiga do evento e cobrada de todos aconteca o que acontecer (p. 113), com
 * uma unica excecao no livro: o Encontro Fortuito bem-sucedido.
 */
export function efeitosDoEvento(
  evento: Evento,
  passou: boolean,
  nomeDoAlvo: string,
): EfeitoAplicavel[] {
  const declarados = (passou ? evento.efeitosSucesso : evento.efeitosFalha) as {
    efeito: string
    quem: string
    valor: number
  }[]

  const efeitos: EfeitoAplicavel[] = []

  const dispensaFadiga = declarados.some((e) => e.efeito === 'semFadiga')
  if (evento.fadiga > 0 && !dispensaFadiga) {
    efeitos.push({
      tipo: 'fadiga',
      quem: 'todos',
      valor: evento.fadiga,
      texto: `Toda a Companhia ganha ${evento.fadiga} de Fadiga.`,
    })
  }

  for (const e of declarados) {
    if (e.efeito === 'semFadiga') continue
    efeitos.push({
      tipo: e.efeito as EfeitoAplicavel['tipo'],
      quem: e.quem as EfeitoAplicavel['quem'],
      valor: e.valor,
      texto: frase(e.efeito, e.quem, e.valor, nomeDoAlvo),
    })
  }

  return efeitos
}

function frase(tipo: string, quem: string, valor: number, alvo: string): string {
  const nome = quem === 'alvo' ? alvo || 'o alvo' : 'toda a Companhia'
  switch (tipo) {
    case 'fadiga':
      return `${nome} ganha ${valor} de Fadiga${quem === 'alvo' ? ' a mais' : ''}.`
    case 'sombra':
      return `${nome} ganha ${valor} de Sombra (Pavor).`
    case 'esperanca':
      return `${nome} recupera ${valor} de Esperança.`
    case 'ferido':
      return `${nome} fica Ferido.`
    case 'dias':
      return valor > 0
        ? `A viagem fica ${valor} dia(s) mais longa.`
        : `A viagem encurta ${Math.abs(valor)} dia(s).`
    default:
      return ''
  }
}

/** Consulta a Tabela de Eventos (p. 112) com a face do d12. */
export function eventoDaFace(face: FaceFacanha): Evento {
  for (const linha of EVENTOS_JORNADA) {
    const chave = linha.facanha
    if (typeof chave === 'string') {
      if (face.tipo === chave) return linha
    } else if (face.tipo === 'numero') {
      const [min, max] = chave as number[]
      if (face.valor >= min && face.valor <= max) return linha
    }
  }
  return EVENTOS_JORNADA[3]
}

/** Na Fronteira fica o melhor d12, na Sombria o pior (p. 116). Runa é o melhor. */
export function escolherD12(faces: number[], regiao: string): number {
  if (faces.length < 2) return faces[0]
  const q = (n: number) => (n === 12 ? 11 : n === 11 ? 0 : n)
  const [a, b] = faces
  if (regiao === 'fronteira') return q(a) >= q(b) ? a : b
  if (regiao === 'sombria') return q(a) <= q(b) ? a : b
  return a
}

