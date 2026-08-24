import type { IdPericia, IdProficiencia, Nivel, Personagem } from './tipos'
import pericias from '../catalogo/pericias.json'
import culturas from '../catalogo/culturas.json'

export const IDS_PERICIA = pericias.pericias.map((p) => p.id) as IdPericia[]
export const IDS_PROFICIENCIA = pericias.proficienciasCombate.map((p) => p.id) as IdProficiencia[]

export const CULTURAS = culturas.culturas

export function novoId(): string {
  return Math.random().toString(36).slice(2, 10)
}

function niveisVazios<T extends string>(ids: T[]): Record<T, Nivel> {
  return Object.fromEntries(ids.map((id) => [id, { nivel: 0, favorecida: false }])) as Record<T, Nivel>
}

/**
 * Cria uma ficha ja preenchida com os valores da Cultura Heroica escolhida:
 * pericias iniciais, proficiencias, derivadas e padrao de vida (p. 31-44).
 */
export function criarPersonagem(idCultura: string, nome = '', jogador = ''): Personagem {
  const cultura = CULTURAS.find((c) => c.id === idCultura) ?? CULTURAS[0]
  const conjunto = cultura.atributos[0]

  const listaPericias = niveisVazios(IDS_PERICIA)
  for (const [id, nivel] of Object.entries(cultura.pericias)) {
    if (id in listaPericias) listaPericias[id as IdPericia] = { nivel: nivel as number, favorecida: false }
  }

  const listaProficiencias = niveisVazios(IDS_PROFICIENCIA)
  // A cultura oferece uma escolha entre duas proficiencias no nivel 2;
  // o app assume a primeira e o jogador troca na ficha se preferir a outra.
  listaProficiencias[cultura.proficiencias.escolha[0] as IdProficiencia] = {
    nivel: cultura.proficiencias.nivel,
    favorecida: false,
  }

  const atributos = {
    forca: conjunto.forca,
    coracao: conjunto.coracao,
    astucia: conjunto.astucia,
  }

  return {
    id: novoId(),
    nome,
    jogador,
    cultura: cultura.id,
    chamado: '',
    idade: null,
    patrono: '',
    caminhoSombra: '',
    padraoVida: cultura.padraoVida,
    atributos,
    pericias: listaPericias,
    proficiencias: listaProficiencias,
    caracteristicas: [],
    defeitos: [],
    virtudes: [],
    recompensas: [],
    resistenciaMaxima: cultura.derivadas.resistencia + atributos.forca,
    esperancaMaxima: cultura.derivadas.esperanca + atributos.coracao,
    bloqueioBase: cultura.derivadas.bloqueio + atributos.astucia,
    resistenciaAtual: cultura.derivadas.resistencia + atributos.forca,
    esperancaAtual: cultura.derivadas.esperanca + atributos.coracao,
    fadiga: 0,
    sombra: 0,
    cicatrizesSombra: 0,
    ferido: false,
    ferimento: '',
    armadura: null,
    elmo: false,
    escudo: null,
    equipamentoGuerra: [],
    equipamentoViagem: [],
    tesouro: 0,
    valor: 1,
    sabedoria: 1,
    experiencia: { pontosAventura: 0, pontosSociedade: 0, pontosPericia: 0 },
    comprasDaFase: { pericias: [], proficiencias: [], heroico: null },
    inspirado: false,
    postura: null,
    papelJornada: null,
    notas: '',
  }
}

/** Recalcula as derivadas quando os Atributos ou a Cultura mudam. */
export function recalcularDerivadas(p: Personagem): Personagem {
  const cultura = CULTURAS.find((c) => c.id === p.cultura)
  if (!cultura) return p
  return {
    ...p,
    resistenciaMaxima: cultura.derivadas.resistencia + p.atributos.forca,
    esperancaMaxima: cultura.derivadas.esperanca + p.atributos.coracao,
    bloqueioBase: cultura.derivadas.bloqueio + p.atributos.astucia,
  }
}
