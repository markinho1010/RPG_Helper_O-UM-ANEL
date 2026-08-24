/**
 * Regras da criacao de personagem (Cap. 3, p. 28-50).
 *
 * A sequencia do livro e: Cultura Heroica (bencao, atributos, NAs, derivadas,
 * pericias, Caracteristicas Notaveis, nome e idade), depois o Chamado (com a
 * Experiencia Anterior e o equipamento inicial), e por fim VALOR e SABEDORIA
 * em 1.
 */
import type { IdPericia, IdProficiencia, ItemGuerra, Personagem } from './tipos'
import { CULTURAS, IDS_PERICIA, IDS_PROFICIENCIA, criarPersonagem, novoId } from './personagem'
import sociedade from '../catalogo/sociedade.json'
import opcoes from '../catalogo/opcoes.json'

export const EXPERIENCIA_ANTERIOR = sociedade.experienciaAnterior
export const CHAMADOS = opcoes.chamados

export type IdEtapa =
  | 'cultura'
  | 'atributos'
  | 'pericias'
  | 'caracteristicas'
  | 'chamado'
  | 'experiencia'
  | 'equipamento'
  | 'identidade'

export const ETAPAS: { id: IdEtapa; nome: string; passo: string }[] = [
  { id: 'cultura', nome: 'Cultura Heroica', passo: 'De que povo é o seu herói?' },
  { id: 'atributos', nome: 'Atributos', passo: 'Força, Coração e Astúcia' },
  { id: 'pericias', nome: 'Perícias', passo: 'Favorecida e Proficiências de Combate' },
  { id: 'caracteristicas', nome: 'Características', passo: 'Duas Características Notáveis' },
  { id: 'chamado', nome: 'Chamado', passo: 'O que o leva à aventura?' },
  { id: 'experiencia', nome: 'Experiência Anterior', passo: 'A vida antes da estrada' },
  { id: 'equipamento', nome: 'Equipamento', passo: 'Armas e armadura' },
  { id: 'identidade', nome: 'Nome e idade', passo: 'Quem é você?' },
]

/** Estado que o assistente vai montando; vira uma ficha no fim. */
export interface Rascunho {
  cultura: string
  /** Indice do conjunto de Atributos escolhido na tabela da Cultura. */
  conjunto: number
  /**
   * Atributos digitados a mao. Quando preenchido, tem precedencia sobre o
   * conjunto — e para quem prefere montar o heroi por conta propria.
   */
  atributosLivres: { forca: number; coracao: number; astucia: number } | null
  /** Ponto extra dos Patrulheiros do Norte (Reis dos Homens). */
  atributoExtra: 'forca' | 'coracao' | 'astucia' | null
  periciaFavorecida: IdPericia | null
  proficienciaPrincipal: IdProficiencia | null
  proficienciaLivre: IdProficiencia | null
  caracteristicas: string[]
  chamado: string
  /** Perícias Favorecidas vindas do Chamado: o livro pede duas das três. */
  periciasDoChamado: IdPericia[]
  /** Níveis comprados com Experiência Anterior, acima do que a Cultura deu. */
  gastos: { pericias: Record<string, number>; proficiencias: Record<string, number> }
  armas: string[]
  armadura: string | null
  elmo: boolean
  escudo: string | null
  nome: string
  jogador: string
  idade: number | null
  patrono: string
}

export function rascunhoVazio(): Rascunho {
  return {
    cultura: '',
    conjunto: -1,
    atributosLivres: null,
    atributoExtra: null,
    periciaFavorecida: null,
    proficienciaPrincipal: null,
    proficienciaLivre: null,
    caracteristicas: [],
    chamado: '',
    periciasDoChamado: [],
    gastos: { pericias: {}, proficiencias: {} },
    armas: [],
    armadura: null,
    elmo: false,
    escudo: null,
    nome: '',
    jogador: '',
    idade: null,
    patrono: '',
  }
}

export function culturaDo(r: Rascunho) {
  return CULTURAS.find((c) => c.id === r.cultura) ?? null
}

export function chamadoDo(r: Rascunho) {
  return CHAMADOS.find((c) => c.id === r.chamado) ?? null
}

/** Os Patrulheiros do Norte ganham 1 ponto de Atributo a distribuir (p. 43). */
export function temAtributoExtra(r: Rascunho): boolean {
  return r.cultura === 'patrulheiros'
}

/** Atributos finais: o conjunto escolhido, mais o ponto extra se houver. */
export function atributosDo(r: Rascunho): { forca: number; coracao: number; astucia: number } {
  const cultura = culturaDo(r)
  // Digitado a mao tem precedencia; o ponto extra dos Patrulheiros nao se aplica
  // porque quem digita ja escolhe os numeros que quer.
  if (r.atributosLivres) return { ...r.atributosLivres }
  if (!cultura || r.conjunto < 0) return { forca: 0, coracao: 0, astucia: 0 }
  const base = cultura.atributos[r.conjunto]
  const saida = { forca: base.forca, coracao: base.coracao, astucia: base.astucia }
  if (temAtributoExtra(r) && r.atributoExtra) saida[r.atributoExtra] += 1
  return saida
}

/** Soma dos Atributos. Os conjuntos do livro dao sempre 14, ou 15 com o extra. */
export function somaAtributos(r: Rascunho): number {
  const a = atributosDo(r)
  return a.forca + a.coracao + a.astucia
}

/** Soma que o livro esperaria para esta Cultura, so como referencia. */
export function somaEsperada(r: Rascunho): number {
  return temAtributoExtra(r) ? 15 : 14
}

/** Níveis de perícia da Cultura, antes da Experiência Anterior. */
export function periciasBase(r: Rascunho): Record<IdPericia, number> {
  const cultura = culturaDo(r)
  const saida = Object.fromEntries(IDS_PERICIA.map((id) => [id, 0])) as Record<IdPericia, number>
  if (!cultura) return saida
  for (const [id, nivel] of Object.entries(cultura.pericias)) {
    if (id in saida) saida[id as IdPericia] = nivel as number
  }
  return saida
}

export function proficienciasBase(r: Rascunho): Record<IdProficiencia, number> {
  const saida = Object.fromEntries(IDS_PROFICIENCIA.map((id) => [id, 0])) as Record<
    IdProficiencia,
    number
  >
  const cultura = culturaDo(r)
  if (!cultura) return saida
  if (r.proficienciaPrincipal) saida[r.proficienciaPrincipal] = cultura.proficiencias.nivel
  if (r.proficienciaLivre) {
    saida[r.proficienciaLivre] = Math.max(saida[r.proficienciaLivre], 1)
  }
  return saida
}

/** Nível final, somando o que a Experiência Anterior comprou. */
export function periciaFinal(r: Rascunho, id: IdPericia): number {
  return periciasBase(r)[id] + (r.gastos.pericias[id] ?? 0)
}

export function proficienciaFinal(r: Rascunho, id: IdProficiencia): number {
  return proficienciasBase(r)[id] + (r.gastos.proficiencias[id] ?? 0)
}

/* ------------------------------------------------------------------ */
/*  Experiencia Anterior (p. 46)                                       */
/* ------------------------------------------------------------------ */

/**
 * Custo para ATINGIR um nivel. As tabelas da criacao sao diferentes das da
 * Fase de Sociedade: pericias vao ate 4, proficiencias ate 3.
 */
export function custoAnterior(tipo: 'pericia' | 'proficiencia', nivelAlvo: number): number | null {
  const tabela =
    tipo === 'pericia' ? EXPERIENCIA_ANTERIOR.pericias : EXPERIENCIA_ANTERIOR.proficiencias
  return tabela.find((l) => l.nivel === nivelAlvo)?.custo ?? null
}

/** Quanto já foi gasto no total, somando cada nível comprado. */
export function pontosGastos(r: Rascunho): number {
  let total = 0
  const base = periciasBase(r)
  for (const [id, quantos] of Object.entries(r.gastos.pericias)) {
    for (let i = 1; i <= quantos; i++) {
      total += custoAnterior('pericia', base[id as IdPericia] + i) ?? 0
    }
  }
  const baseProf = proficienciasBase(r)
  for (const [id, quantos] of Object.entries(r.gastos.proficiencias)) {
    for (let i = 1; i <= quantos; i++) {
      total += custoAnterior('proficiencia', baseProf[id as IdProficiencia] + i) ?? 0
    }
  }
  return total
}

export function pontosRestantes(r: Rascunho): number {
  return EXPERIENCIA_ANTERIOR.pontos - pontosGastos(r)
}

/** Custo do próximo nível de uma perícia, e se cabe no que sobrou. */
export function proximoNivelPericia(r: Rascunho, id: IdPericia) {
  const alvo = periciaFinal(r, id) + 1
  const custo = custoAnterior('pericia', alvo)
  if (custo === null) return { custo: null, cabe: false, motivo: 'Acima do que a criação permite.' }
  const cabe = custo <= pontosRestantes(r)
  return { custo, cabe, motivo: cabe ? null : `Faltam ${custo - pontosRestantes(r)} ponto(s).` }
}

export function proximoNivelProficiencia(r: Rascunho, id: IdProficiencia) {
  const alvo = proficienciaFinal(r, id) + 1
  const custo = custoAnterior('proficiencia', alvo)
  if (custo === null) return { custo: null, cabe: false, motivo: 'Acima do que a criação permite.' }
  const cabe = custo <= pontosRestantes(r)
  return { custo, cabe, motivo: cabe ? null : `Faltam ${custo - pontosRestantes(r)} ponto(s).` }
}

/* ------------------------------------------------------------------ */
/*  Validacao de cada etapa                                            */
/* ------------------------------------------------------------------ */

/** O que ainda falta nesta etapa. Lista vazia significa que dá para seguir. */
export function pendencias(r: Rascunho, etapa: IdEtapa): string[] {
  const cultura = culturaDo(r)
  switch (etapa) {
    case 'cultura':
      return r.cultura ? [] : ['Escolha uma Cultura Heroica.']
    case 'atributos': {
      const faltas: string[] = []
      if (r.atributosLivres) {
        const a = r.atributosLivres
        if (a.forca < 1 || a.coracao < 1 || a.astucia < 1) {
          faltas.push('Cada Atributo precisa ser ao menos 1.')
        }
        return faltas
      }
      if (r.conjunto < 0) faltas.push('Escolha um conjunto de Atributos.')
      if (temAtributoExtra(r) && !r.atributoExtra) {
        faltas.push('Reis dos Homens: escolha onde colocar o ponto extra.')
      }
      return faltas
    }
    case 'pericias': {
      const faltas: string[] = []
      if (!r.periciaFavorecida) faltas.push('Marque uma Perícia Favorecida.')
      if (!r.proficienciaPrincipal) {
        faltas.push(
          `Escolha a Proficiência de nível ${cultura?.proficiencias.nivel ?? 2}.`,
        )
      }
      if (!r.proficienciaLivre) faltas.push('Escolha a Proficiência livre de nível 1.')
      return faltas
    }
    case 'caracteristicas':
      return r.caracteristicas.length === 2
        ? []
        : [`Escolha 2 Características Notáveis (${r.caracteristicas.length} de 2).`]
    case 'chamado': {
      const faltas: string[] = []
      if (!r.chamado) faltas.push('Escolha um Chamado.')
      else if (r.periciasDoChamado.length !== 2) {
        faltas.push(
          `Marque 2 das 3 Perícias do Chamado como Favorecidas (${r.periciasDoChamado.length} de 2).`,
        )
      }
      return faltas
    }
    case 'experiencia':
      return pontosRestantes(r) < 0 ? ['Você gastou mais pontos do que tem.'] : []
    case 'equipamento':
      return []
    case 'identidade':
      return r.nome.trim() ? [] : ['Dê um nome ao seu herói.']
  }
}

export function podeSeguir(r: Rascunho, etapa: IdEtapa): boolean {
  return pendencias(r, etapa).length === 0
}

/** Etapas já completas, para desenhar a trilha do assistente. */
export function etapasCompletas(r: Rascunho): Set<IdEtapa> {
  return new Set(ETAPAS.filter((e) => podeSeguir(r, e.id)).map((e) => e.id))
}

/* ------------------------------------------------------------------ */
/*  Conclusao                                                          */
/* ------------------------------------------------------------------ */

/**
 * Converte o rascunho numa ficha pronta. As Favorecidas somam as do Chamado
 * com a da Cultura, e VALOR e SABEDORIA comecam em 1 (p. 44).
 */
export function finalizar(r: Rascunho, armasDoCatalogo: (id: string) => ItemGuerra | null): Personagem {
  const base = criarPersonagem(r.cultura, r.nome.trim(), r.jogador.trim())
  const atributos = atributosDo(r)
  const cultura = culturaDo(r)!
  const chamado = chamadoDo(r)

  const favorecidas = new Set<string>(r.periciasDoChamado)
  if (r.periciaFavorecida) favorecidas.add(r.periciaFavorecida)

  const pericias = Object.fromEntries(
    IDS_PERICIA.map((id) => [
      id,
      { nivel: periciaFinal(r, id), favorecida: favorecidas.has(id) },
    ]),
  ) as Personagem['pericias']

  const proficiencias = Object.fromEntries(
    IDS_PROFICIENCIA.map((id) => [id, { nivel: proficienciaFinal(r, id), favorecida: false }]),
  ) as Personagem['proficiencias']

  const equipamentoGuerra = r.armas
    .map((id) => armasDoCatalogo(id))
    .filter((x): x is ItemGuerra => x !== null)
    .map((item) => ({ ...item, id: novoId() }))

  const caracteristicas = [...r.caracteristicas]
  if (chamado) caracteristicas.push(chamado.caracteristica.nome)

  return {
    ...base,
    atributos,
    pericias,
    proficiencias,
    caracteristicas,
    chamado: r.chamado,
    caminhoSombra: chamado?.caminhoSombra ?? '',
    patrono: r.patrono,
    idade: r.idade,
    armadura: r.armadura,
    elmo: r.elmo,
    escudo: r.escudo,
    equipamentoGuerra,
    resistenciaMaxima: cultura.derivadas.resistencia + atributos.forca,
    esperancaMaxima: cultura.derivadas.esperanca + atributos.coracao,
    bloqueioBase: cultura.derivadas.bloqueio + atributos.astucia,
    resistenciaAtual: cultura.derivadas.resistencia + atributos.forca,
    esperancaAtual: cultura.derivadas.esperanca + atributos.coracao,
    valor: 1,
    sabedoria: 1,
  }
}
