/**
 * O arquivo de ficha: como o jogador entrega o heroi ao Historiador.
 *
 * As duas aplicacoes nao se falam. A ponte entre elas e um arquivo JSON, e por
 * isso ele precisa se defender: o Historiador vai abrir, no meio da sessao, um
 * arquivo que ele nao criou. Um JSON de outro programa, uma ficha de uma versao
 * antiga ou um arquivo truncado tem que virar uma frase clara na tela, nunca
 * uma tela branca.
 *
 * Por isso a leitura devolve problemas em vez de lancar excecao, e diz o que
 * fazer com cada heroi antes de mexer na mesa.
 */
import type { Personagem } from './tipos'
import { migrarPersonagem, pareceUmaFicha } from './migracoes'
import type { ArmaConhecida } from './migracoes'

/** Marca do formato. Um arquivo sem isto nao veio daqui. */
export const FORMATO = 'o-um-anel/fichas'
/** Sobe quando o arquivo mudar de forma — nao quando a ficha ganhar campos. */
export const VERSAO = 1

export interface ArquivoDeFichas {
  formato: string
  versao: number
  /** ISO 8601, para o Historiador saber qual copia e mais nova. */
  exportadoEm: string
  /** De onde saiu, so para diagnostico. */
  origem: string
  personagens: Personagem[]
}

export function montarArquivo(personagens: Personagem[], origem = 'app do jogador'): ArquivoDeFichas {
  return {
    formato: FORMATO,
    versao: VERSAO,
    exportadoEm: new Date().toISOString(),
    origem,
    personagens,
  }
}

/** Nome de arquivo legivel, sem acento nem espaco, para não atrapalhar em nenhum sistema. */
export function nomeDoArquivo(personagens: Personagem[]): string {
  if (personagens.length === 1) {
    const limpo = enxugar(personagens[0].nome) || 'heroi'
    return `ficha-${limpo}.json`
  }
  return `fichas-${personagens.length}-herois.json`
}

function enxugar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
}

export interface LeituraDoArquivo {
  ok: boolean
  /** Fichas ja migradas para o formato de hoje. Vazio quando ok e false. */
  personagens: Personagem[]
  exportadoEm: string | null
  /** O que impediu a leitura, em portugues, pronto para mostrar na tela. */
  problema: string | null
  /** Fichas descartadas de um arquivo que no geral deu certo. */
  descartadas: number
}

function falha(problema: string): LeituraDoArquivo {
  return { ok: false, personagens: [], exportadoEm: null, problema, descartadas: 0 }
}

/**
 * Le o conteudo de um arquivo escolhido pelo Historiador.
 *
 * Aceita tambem uma ficha solta ou uma lista de fichas sem o envelope: quem
 * editou o JSON a mao, ou copiou de um mesa.json, nao devia esbarrar num erro
 * de formato quando o conteudo esta claramente certo.
 */
export function lerArquivoDeFichas(texto: string, armas: ArmaConhecida[]): LeituraDoArquivo {
  let bruto: unknown
  try {
    bruto = JSON.parse(texto)
  } catch {
    return falha('O arquivo não é um JSON válido. Ele pode ter sido editado ou baixado pela metade.')
  }

  const { lista, exportadoEm, erro } = extrairLista(bruto)
  if (erro) return falha(erro)

  const candidatas = lista.filter(pareceUmaFicha)
  if (candidatas.length === 0) {
    return falha(
      'Nenhuma ficha reconhecível no arquivo. Confira se é mesmo o arquivo exportado pelo app do jogador.',
    )
  }

  return {
    ok: true,
    personagens: candidatas.map((c) => migrarPersonagem(c, armas)),
    exportadoEm,
    problema: null,
    descartadas: lista.length - candidatas.length,
  }
}

function extrairLista(bruto: unknown): {
  lista: unknown[]
  exportadoEm: string | null
  erro: string | null
} {
  const vazio = { lista: [] as unknown[], exportadoEm: null }

  if (Array.isArray(bruto)) return { ...vazio, lista: bruto, erro: null }

  if (!bruto || typeof bruto !== 'object') {
    return { ...vazio, erro: 'O arquivo não contém um objeto nem uma lista de fichas.' }
  }

  const obj = bruto as Record<string, unknown>

  if (Array.isArray(obj.personagens)) {
    // Um envelope de versao futura pode ter mudado de forma; melhor avisar do
    // que ler pela metade e gravar algo torto na mesa.
    if (typeof obj.versao === 'number' && obj.versao > VERSAO) {
      return {
        ...vazio,
        erro: `O arquivo foi salvo por uma versão mais nova do app (formato ${obj.versao}, este lê até ${VERSAO}). Atualize o Historiador.`,
      }
    }
    return {
      lista: obj.personagens,
      exportadoEm: typeof obj.exportadoEm === 'string' ? obj.exportadoEm : null,
      erro: null,
    }
  }

  // Uma ficha solta, sem envelope.
  if (pareceUmaFicha(obj)) return { lista: [obj], exportadoEm: null, erro: null }

  return {
    ...vazio,
    erro: 'O arquivo não parece ser uma ficha nem uma exportação do app do jogador.',
  }
}

/* ------------------------------------------------------------------ */
/*  O que a importacao vai fazer com cada heroi                        */
/* ------------------------------------------------------------------ */

export type Destino = 'novo' | 'atualiza' | 'identico'

export interface Chegada {
  personagem: Personagem
  destino: Destino
  /** Quando atualiza, o que ja estava na mesa. */
  atual: Personagem | null
}

/**
 * Compara o que chegou com o que ja esta na mesa, por id. O Historiador ve isto
 * antes de confirmar: importar sem saber o que vai ser sobrescrito e a forma
 * mais facil de perder uma ficha.
 */
export function planejarImportacao(
  chegando: Personagem[],
  naMesa: Personagem[],
): Chegada[] {
  return chegando.map((p) => {
    const atual = naMesa.find((x) => x.id === p.id) ?? null
    if (!atual) return { personagem: p, destino: 'novo' as Destino, atual: null }
    const destino: Destino = JSON.stringify(atual) === JSON.stringify(p) ? 'identico' : 'atualiza'
    return { personagem: p, destino, atual }
  })
}

/** Resumo de uma linha para o Historiador ler antes de confirmar. */
export function resumoDaChegada(chegada: Chegada): string {
  switch (chegada.destino) {
    case 'novo':
      return 'entra novo na Companhia'
    case 'identico':
      return 'igual ao que já está na mesa'
    case 'atualiza':
      return `substitui a ficha atual de ${chegada.atual?.nome || 'mesmo id'}`
  }
}
