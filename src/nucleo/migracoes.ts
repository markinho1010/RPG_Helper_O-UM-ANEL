/**
 * Migracoes de ficha.
 *
 * Uma ficha pode chegar de tres lugares: do mesa.json que o servidor guarda, do
 * navegador do jogador, ou de um arquivo exportado semanas atras. Se cada um
 * consertasse os campos antigos do seu jeito, as tres leituras divergiriam — e
 * uma ficha valida num lado abriria quebrada no outro.
 *
 * Entao a regra mora aqui, e as tres passam por ela. O catalogo de armas entra
 * por parametro em vez de import para este arquivo rodar tanto no navegador
 * quanto no servidor, que le os JSON de outro jeito.
 */
import type { Personagem } from './tipos'

/** O minimo que o modulo precisa saber de uma arma do catalogo. */
export interface ArmaConhecida {
  id: string
  nome: string
  maos: string
}

const ARMADURA_POR_PROTECAO: Record<number, string> = {
  1: 'camisa-de-couro',
  2: 'colete-de-couro',
  3: 'camisa-de-malha',
  4: 'cota-de-malha',
}

const ESCUDO_POR_BLOQUEIO: Record<number, string> = {
  1: 'broquel',
  2: 'escudo',
  3: 'escudo-grande',
}

function semAcento(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

/**
 * Traz uma ficha de qualquer versao anterior para o formato de hoje.
 *
 * Recebe e devolve `any` de proposito: o que entra ainda nao e um Personagem
 * valido — e justamente o que esta funcao resolve. Ela nunca joga fora o que
 * nao entende, so preenche o que falta.
 */
export function migrarPersonagem(bruto: any, armas: ArmaConhecida[]): Personagem {
  const p = { ...bruto }

  // Armadura, elmo e escudo eram numeros digitados a mao; agora sao itens do
  // catalogo. Os numeros antigos eram exatamente os valores das tabelas.
  if (typeof p.armadura === 'number') p.armadura = ARMADURA_POR_PROTECAO[p.armadura] ?? null
  if (typeof p.elmo === 'number') p.elmo = p.elmo > 0
  if (typeof p.escudo === 'number') p.escudo = ESCUDO_POR_BLOQUEIO[p.escudo] ?? null

  // As armas eram digitadas a mao. Quando o nome bate com uma da tabela do
  // livro, a linha e ligada a ela; senao vira uma arma personalizada.
  p.equipamentoGuerra = (p.equipamentoGuerra ?? []).map((item: any) => {
    if (item.armaId !== undefined) return item
    const achada = armas.find((a) => semAcento(a.nome) === semAcento(item.nome ?? ''))
    return { ...item, armaId: achada ? achada.id : null, duasMaos: achada ? achada.maos === '2' : false }
  })

  // VALOR e SABEDORIA comecam no nivel 1, como na criacao.
  if (typeof p.valor !== 'number') p.valor = 1
  if (typeof p.sabedoria !== 'number') p.sabedoria = 1

  // Sem isto a ficha abre em branco na tela de gastar experiencia.
  if (!p.comprasDaFase) p.comprasDaFase = { pericias: [], proficiencias: [], heroico: null }

  return p as Personagem
}

/** Campos sem os quais a ficha nao abre. Serve para recusar arquivo estranho. */
const OBRIGATORIOS = [
  'id',
  'nome',
  'cultura',
  'atributos',
  'pericias',
  'proficiencias',
] as const

/**
 * Se o objeto se parece o bastante com uma ficha para valer a pena migrar.
 * Deliberadamente frouxo: campos que uma migracao sabe preencher nao entram na
 * lista, senao uma ficha antiga legitima seria recusada.
 */
export function pareceUmaFicha(bruto: unknown): boolean {
  if (!bruto || typeof bruto !== 'object') return false
  const p = bruto as Record<string, unknown>
  return OBRIGATORIOS.every((campo) => p[campo] !== undefined && p[campo] !== null)
}
