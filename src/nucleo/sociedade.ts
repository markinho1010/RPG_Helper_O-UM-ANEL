/**
 * Regras dos Conselhos (p. 104-108) e das Fases de Sociedade (p. 117-123).
 */
import type { EstadoConselho, IdPericia, IdProficiencia, Personagem } from './tipos'
import type { Jogada } from './dados'
import sociedade from '../catalogo/sociedade.json'

export const RESISTENCIAS = sociedade.conselho.resistencias
export const ATITUDES = sociedade.conselho.atitudes
export const PERICIAS_INTRODUCAO = sociedade.conselho.periciasIntroducao
export const PERICIAS_INTERACAO = sociedade.conselho.periciasInteracao
export const DESFECHOS = sociedade.conselho.desfechos
export const COMPROMISSOS = sociedade.compromissos
export const CUSTOS = sociedade.experiencia.custos
export const RECUPERACAO_SOMBRA = sociedade.recuperacaoSombra
export const YULE = sociedade.yule
export const REGRAS_COMPROMISSOS = sociedade.regrasCompromissos
export const LIMITES_EXPERIENCIA = sociedade.experiencia.limites

/* ------------------------------------------------------------------ */
/*  Conselhos                                                          */
/* ------------------------------------------------------------------ */

export function modificadorDaAtitude(atitude: EstadoConselho['atitude']): number {
  return ATITUDES.find((a) => a.id === atitude)?.modificador ?? 0
}

/**
 * O limite de tempo sai da Introducao: se o porta-voz passa, e a Resistencia
 * mais 1 por icone de Sucesso; se falha, e apenas a Resistencia — e uma falha
 * ali deixa o Conselho a um passo do Desastre (p. 106).
 */
export function limiteDeTempo(resistencia: number, jogada: Jogada): number {
  return jogada.sucesso ? resistencia + jogada.icones : resistencia
}

/** Cada jogada bem-sucedida vale 1 sucesso, mais 1 por icone obtido (p. 106). */
export function sucessosDaJogada(jogada: Jogada): number {
  return jogada.sucesso ? 1 + jogada.icones : 0
}

export type Desfecho = 'sucesso' | 'problemas' | 'desastre'

/**
 * Avalia o Conselho. Volta null enquanto ainda ha tentativas e a Resistencia
 * nao foi alcancada (p. 108).
 */
export function desfechoDoConselho(c: EstadoConselho): Desfecho | null {
  if (!c.introducaoFeita) return null
  if (c.sucessos >= c.resistencia) return 'sucesso'
  if (c.tentativasUsadas < c.limiteTempo) return null
  // Tempo esgotado sem alcancar a Resistencia.
  if (c.sucessos === 0) return 'desastre'
  if (!c.introducaoSucesso) return 'desastre'
  return 'problemas'
}

export function textoDoDesfecho(desfecho: Desfecho): { nome: string; texto: string } {
  const achado = DESFECHOS.find((d) => d.id === desfecho)!
  return { nome: achado.nome, texto: achado.texto }
}

/* ------------------------------------------------------------------ */
/*  Experiencia                                                        */
/* ------------------------------------------------------------------ */

/** Custo do nivel indicado, conforme a tabela de Custos (p. 119). */
export function custoDoNivel(nivel: number): number | null {
  return CUSTOS.find((c) => c.nivel === nivel)?.custo ?? null
}

/** Custo para subir de `nivelAtual` para o proximo. Null se ja esta no maximo. */
export function custoParaSubir(nivelAtual: number): number | null {
  return custoDoNivel(nivelAtual + 1)
}

export function podeSubir(nivelAtual: number, pontos: number): boolean {
  const custo = custoParaSubir(nivelAtual)
  return custo !== null && pontos >= custo
}

/* ------------------------------------------------------------------ */
/*  Fase de Sociedade                                                  */
/* ------------------------------------------------------------------ */

/**
 * Recuperacao Espiritual (p. 119): todos recuperam Esperanca igual ao CORAÇÃO,
 * e tudo no Yule. Os Patrulheiros do Norte recuperam no maximo metade do
 * CORAÇÃO, arredondando para cima — Fidelidade dos Dunedain (p. 43).
 */
export function esperancaRecuperada(p: Personagem, yule: boolean): number {
  const falta = p.esperancaMaxima - p.esperancaAtual
  if (falta <= 0) return 0
  let teto = yule ? p.esperancaMaxima : p.atributos.coracao
  if (p.cultura === 'patrulheiros') {
    teto = Math.min(teto, Math.ceil(p.atributos.coracao / 2))
  }
  return Math.min(falta, teto)
}

/**
 * Sombra removida na Fase de Sociedade. Os Elfos de Lindon removem no maximo
 * 1 ponto — A Longa Derrota (p. 36).
 */
export function sombraRemovida(p: Personagem, liberado: number): number {
  let teto = liberado
  if (p.cultura === 'elfos') teto = Math.min(teto, 1)
  return Math.min(p.sombra, Math.max(0, teto))
}

/** No Yule cada heroi ganha pontos de Pericia iguais a sua ASTÚCIA (p. 120). */
export function bonusYule(p: Personagem): number {
  return p.atributos.astucia
}

/**
 * Compromissos disponiveis: os comuns sempre, os de Yule so no Yule, e os
 * extras liberados pelos Chamados presentes na Companhia (p. 121).
 */
export function compromissosDisponiveis(personagens: Personagem[], yule: boolean) {
  const chamados = new Set(personagens.map((p) => p.chamado).filter(Boolean))
  return COMPROMISSOS.filter((c) => {
    if (c.yule && !yule) return false
    return true
  }).map((c) => ({
    ...c,
    /** Liberado como compromisso extra por algum Chamado da Companhia. */
    extraLiberado: c.chamadoExtra !== null && chamados.has(c.chamadoExtra),
  }))
}

/**
 * Quantos compromissos cabem: 1 do grupo numa fase comum, 1 por heroi no Yule,
 * mais 1 extra vindo dos Chamados (p. 121).
 */
export function limiteCompromissos(personagens: Personagem[], yule: boolean) {
  const chamados = new Set(personagens.map((p) => p.chamado).filter(Boolean))
  const temExtra = COMPROMISSOS.some((c) => c.chamadoExtra && chamados.has(c.chamadoExtra))
  const base = yule ? personagens.length : 1
  return { base, extra: temExtra ? 1 : 0, total: base + (temExtra ? 1 : 0) }
}

/** Perícias sugeridas pelo livro para cada etapa de um Conselho. */
export function periciasSugeridas(etapa: 'introducao' | 'interacao'): IdPericia[] {
  const lista = etapa === 'introducao' ? PERICIAS_INTRODUCAO : PERICIAS_INTERACAO
  return lista.map((p) => p.pericia as IdPericia)
}

/* ------------------------------------------------------------------ */
/*  Compra de niveis                                                   */
/* ------------------------------------------------------------------ */

export interface Compra {
  /** Se a compra pode ser feita agora. */
  pode: boolean
  /** Custo do proximo nivel, ou null se ja esta no maximo. */
  custo: number | null
  /** Por que nao pode, para explicar ao jogador. */
  motivo: string | null
}

const SEM_COMPRAS = { pericias: [], proficiencias: [], heroico: null } as const

/**
 * Fichas gravadas antes deste campo existir chegam sem ele. Ler por aqui evita
 * que uma ficha antiga derrube a tela inteira.
 */
function compras(p: Personagem): Personagem['comprasDaFase'] {
  return p.comprasDaFase ?? { ...SEM_COMPRAS, pericias: [], proficiencias: [] }
}

function avaliar(nivel: number, pontos: number, jaComprou: boolean, moeda: string): Compra {
  const custo = custoParaSubir(nivel)
  if (custo === null) return { pode: false, custo: null, motivo: 'Já está no nível máximo.' }
  if (jaComprou) {
    return { pode: false, custo, motivo: 'Já subiu nesta Fase de Sociedade.' }
  }
  if (pontos < custo) {
    return { pode: false, custo, motivo: `Faltam ${custo - pontos} Pontos de ${moeda}.` }
  }
  return { pode: true, custo, motivo: null }
}

/** Pericias sobem com Pontos de Pericia, no maximo 1 nivel por fase (p. 119). */
export function compraDePericia(p: Personagem, id: IdPericia): Compra {
  return avaliar(
    p.pericias[id].nivel,
    p.experiencia.pontosPericia,
    compras(p).pericias.includes(id),
    'Perícia',
  )
}

/** Proficiencias sobem com Pontos de Aventura, no maximo 1 nivel por fase (p. 119). */
export function compraDeProficiencia(p: Personagem, id: IdProficiencia): Compra {
  return avaliar(
    p.proficiencias[id].nivel,
    p.experiencia.pontosAventura,
    compras(p).proficiencias.includes(id),
    'Aventura',
  )
}

/**
 * VALOR e SABEDORIA sobem com Pontos de Aventura, mas so um dos dois por
 * Fase de Sociedade (p. 119).
 */
export function compraDeHeroico(p: Personagem, qual: 'valor' | 'sabedoria'): Compra {
  const outro = qual === 'valor' ? 'sabedoria' : 'valor'
  if (compras(p).heroico === outro) {
    return {
      pode: false,
      custo: custoParaSubir(p[qual]),
      motivo: `Nesta Fase de Sociedade você já subiu ${outro.toUpperCase()}; só um dos dois.`,
    }
  }
  return avaliar(
    p[qual],
    p.experiencia.pontosAventura,
    compras(p).heroico === qual,
    'Aventura',
  )
}

/** Aplica a compra de um nivel de pericia, descontando os pontos. */
export function comprarPericia(p: Personagem, id: IdPericia): Personagem {
  const { pode, custo } = compraDePericia(p, id)
  if (!pode || custo === null) return p
  return {
    ...p,
    pericias: { ...p.pericias, [id]: { ...p.pericias[id], nivel: p.pericias[id].nivel + 1 } },
    experiencia: { ...p.experiencia, pontosPericia: p.experiencia.pontosPericia - custo },
    comprasDaFase: { ...compras(p), pericias: [...compras(p).pericias, id] },
  }
}

export function comprarProficiencia(p: Personagem, id: IdProficiencia): Personagem {
  const { pode, custo } = compraDeProficiencia(p, id)
  if (!pode || custo === null) return p
  return {
    ...p,
    proficiencias: {
      ...p.proficiencias,
      [id]: { ...p.proficiencias[id], nivel: p.proficiencias[id].nivel + 1 },
    },
    experiencia: { ...p.experiencia, pontosAventura: p.experiencia.pontosAventura - custo },
    comprasDaFase: {
      ...compras(p),
      proficiencias: [...compras(p).proficiencias, id],
    },
  }
}

export function comprarHeroico(p: Personagem, qual: 'valor' | 'sabedoria'): Personagem {
  const { pode, custo } = compraDeHeroico(p, qual)
  if (!pode || custo === null) return p
  return {
    ...p,
    [qual]: p[qual] + 1,
    experiencia: { ...p.experiencia, pontosAventura: p.experiencia.pontosAventura - custo },
    comprasDaFase: { ...compras(p), heroico: qual },
  }
}

/** Zera o registro de compras — usado ao abrir uma nova Fase de Sociedade. */
export function liberarCompras(p: Personagem): Personagem {
  return { ...p, comprasDaFase: { pericias: [], proficiencias: [], heroico: null } }
}

export function comprasFeitas(p: Personagem): number {
  const c = compras(p)
  return c.pericias.length + c.proficiencias.length + (c.heroico ? 1 : 0)
}

export interface SituacaoDoConselho {
  /** Sucessos que ainda faltam para alcancar a Resistencia. */
  faltam: number
  /** Tentativas que sobram dentro do limite de tempo. */
  restam: number
  tom: 'alcancado' | 'tranquilo' | 'apertado' | 'critico'
  texto: string
}

/**
 * Leitura de como o Conselho esta indo. O placar cru (4/6 e 3/8) nao diz o que
 * importa na mesa: se da para ir com calma ou se e hora de gastar Esperanca.
 *
 * Cada jogada bem-sucedida vale ao menos 1 sucesso, entao quando faltam mais
 * sucessos do que tentativas restantes so os icones salvam.
 */
export function situacaoDoConselho(c: EstadoConselho): SituacaoDoConselho {
  const faltam = Math.max(0, c.resistencia - c.sucessos)
  const restam = Math.max(0, c.limiteTempo - c.tentativasUsadas)

  if (faltam === 0) {
    return { faltam, restam, tom: 'alcancado', texto: 'A Resistência foi alcançada.' }
  }
  if (!c.introducaoFeita) {
    return {
      faltam,
      restam,
      tom: 'tranquilo',
      texto: `Faltam ${faltam} sucesso(s). A Introdução ainda vai definir quantas tentativas a Companhia tem.`,
    }
  }
  if (restam === 0) {
    return { faltam, restam, tom: 'critico', texto: 'As tentativas acabaram.' }
  }
  if (faltam > restam) {
    return {
      faltam,
      restam,
      tom: 'critico',
      texto: `Faltam ${faltam} sucesso(s) e restam só ${restam} tentativa(s): agora só com ícones de Sucesso.`,
    }
  }
  if (faltam > restam - 2) {
    return {
      faltam,
      restam,
      tom: 'apertado',
      texto: `Faltam ${faltam} sucesso(s) em ${restam} tentativa(s). Está apertado — vale gastar Esperança.`,
    }
  }
  return {
    faltam,
    restam,
    tom: 'tranquilo',
    texto: `Faltam ${faltam} sucesso(s) e ainda há ${restam} tentativa(s). A Companhia vai bem.`,
  }
}

/* ------------------------------------------------------------------ */
/*  Nivel de Sociedade da Companhia                                    */
/* ------------------------------------------------------------------ */

export interface NivelDeSociedade {
  total: number
  parcelas: { rotulo: string; valor: number }[]
}

/**
 * O vinculo de confianca entre os membros da Companhia (p. 25). Corresponde ao
 * numero de herois, mais o que o Patrono concede, mais 1 por homem de Bri
 * (Bencao Sangue de Bri, p. 40), mais o que o Compromisso Fortalecer a
 * Sociedade tiver somado nesta fase.
 */
export function nivelDeSociedade(
  personagens: Personagem[],
  patronos: { id: string; pontosSociedade: number }[],
  bonusDeCompromisso = 0,
): NivelDeSociedade {
  const parcelas: { rotulo: string; valor: number }[] = []

  parcelas.push({ rotulo: `${personagens.length} herói(s) na Companhia`, valor: personagens.length })

  // O Patrono e da Companhia inteira; basta o primeiro que algum heroi registrou.
  const idPatrono = personagens.map((p) => p.patrono).find(Boolean)
  const patrono = patronos.find((x) => x.id === idPatrono)
  if (patrono && patrono.pontosSociedade > 0) {
    parcelas.push({ rotulo: 'Patrono da Companhia', valor: patrono.pontosSociedade })
  }

  const deBri = personagens.filter((p) => p.cultura === 'bree').length
  if (deBri > 0) {
    parcelas.push({ rotulo: `Sangue de Bri (${deBri})`, valor: deBri })
  }

  if (bonusDeCompromisso > 0) {
    parcelas.push({ rotulo: 'Fortalecer a Sociedade', valor: bonusDeCompromisso })
  }

  return { total: parcelas.reduce((s, p) => s + p.valor, 0), parcelas }
}

/* ------------------------------------------------------------------ */
/*  Compromissos com efeito mecanico                                   */
/* ------------------------------------------------------------------ */

/** Custo em Pontos de Aventura para remover 1 Cicatriz de Sombra (p. 122). */
export const CUSTO_CURAR_CICATRIZES = 5

export interface EfeitoDeCompromisso {
  pode: boolean
  motivo: string | null
}

export function podeCurarCicatrizes(p: Personagem): EfeitoDeCompromisso {
  if (p.cicatrizesSombra <= 0) {
    return { pode: false, motivo: 'Não tem Cicatriz de Sombra para curar.' }
  }
  if (p.experiencia.pontosAventura < CUSTO_CURAR_CICATRIZES) {
    return {
      pode: false,
      motivo: `Faltam ${CUSTO_CURAR_CICATRIZES - p.experiencia.pontosAventura} Pontos de Aventura.`,
    }
  }
  return { pode: true, motivo: null }
}

/** Gasta 5 Pontos de Aventura e remove 1 Cicatriz de Sombra (p. 122). */
export function curarCicatriz(p: Personagem): Personagem {
  if (!podeCurarCicatrizes(p).pode) return p
  return {
    ...p,
    cicatrizesSombra: p.cicatrizesSombra - 1,
    experiencia: {
      ...p.experiencia,
      pontosAventura: p.experiencia.pontosAventura - CUSTO_CURAR_CICATRIZES,
    },
  }
}

/**
 * Quantos Compromissos cada heroi ja tomou. No Yule cada jogador escolhe um,
 * entao vale saber de quem e cada escolha (p. 121).
 */
export function compromissosPorHeroi(
  compromissos: { id: string; heroi: string }[],
): Map<string, string[]> {
  const mapa = new Map<string, string[]>()
  for (const c of compromissos) {
    if (!c.heroi) continue
    mapa.set(c.heroi, [...(mapa.get(c.heroi) ?? []), c.id])
  }
  return mapa
}
