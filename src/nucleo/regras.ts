/**
 * Estatisticas derivadas e condicoes de O Um Anel 2a edicao.
 * Tudo aqui e calculado a partir da ficha — nada precisa ser marcado a mao.
 */
import type {
  Atributo,
  IdPericia,
  IdProficiencia,
  ItemGuerra,
  Personagem,
  Postura,
} from './tipos'
import pericias from '../catalogo/pericias.json'
import equipamento from '../catalogo/equipamento.json'
import culturas from '../catalogo/culturas.json'
import caracteristicas from '../catalogo/caracteristicas.json'
import opcoes from '../catalogo/opcoes.json'

const PERICIA_POR_ID = new Map(pericias.pericias.map((p) => [p.id, p]))
const CULTURAS_EQUIP = culturas.culturas

/** NA de Atributo = 20 menos a pontuacao do Atributo (p. 18). */
export function numeroAlvo(p: Personagem, atributo: Atributo): number {
  return 20 - p.atributos[atributo]
}

export function atributoDaPericia(id: IdPericia): Atributo {
  return (PERICIA_POR_ID.get(id)?.atributo ?? 'forca') as Atributo
}

export function nomeDaPericia(id: IdPericia): string {
  return PERICIA_POR_ID.get(id)?.nome ?? id
}

export const CARACTERISTICAS = caracteristicas.caracteristicas

/** As seis exclusivas dos Chamados, que o livro descreve a parte (p. 44). */
const CARACTERISTICAS_DE_CHAMADO = opcoes.chamados.map((c) => c.caracteristica)

/** Como invocar uma caracteristica — a regra e a mesma para todas (p. 67). */
export const COMO_INVOCAR = caracteristicas.comoInvocar

/**
 * Descricao de uma Caracteristica Notavel. Volta null so para as que o jogador
 * inventou; as dos Chamados vivem em opcoes.json e antes ficavam de fora, o que
 * deixava "Historia da Sombra" sem explicacao nenhuma na ficha.
 */
export function descricaoDaCaracteristica(nome: string): string | null {
  return (
    CARACTERISTICAS.find((c) => c.nome === nome)?.texto ??
    CARACTERISTICAS_DE_CHAMADO.find((c) => c.nome === nome)?.texto ??
    null
  )
}

export interface DicaDeCaracteristica {
  titulo: string
  texto: string
  regra: string
}

/**
 * O cartao de ajuda de uma caracteristica: o que ela e, e o que ela faz quando
 * usada. A descricao sozinha nao responde a segunda pergunta — e e ela que
 * importa na hora de decidir se vale invocar.
 */
export function dicaDaCaracteristica(nome: string): DicaDeCaracteristica | null {
  const texto = descricaoDaCaracteristica(nome)
  if (!texto) return null
  return { titulo: nome, texto, regra: COMO_INVOCAR.regra }
}

/** Descricao da pericia, usada nas dicas de ajuda da ficha. */
export function descricaoDaPericia(id: IdPericia): string {
  return PERICIA_POR_ID.get(id)?.descricao ?? ''
}

/** Jogadas de ataque usam sempre o NA de FORÇA (p. 29). */
export function numeroAlvoAtaque(p: Personagem): number {
  return numeroAlvo(p, 'forca')
}

export const ARMAS = equipamento.armas
export const DANOS_ESPECIAIS = equipamento.danosEspeciais
export const BRIGA = equipamento.briga
export const ARMADURAS = equipamento.armaduras
export const ESCUDOS = equipamento.escudos
export const ELMO = equipamento.elmo

export function armaduraDe(p: Personagem) {
  return ARMADURAS.find((a) => a.id === p.armadura) ?? null
}

export function escudoDe(p: Personagem) {
  return ESCUDOS.find((e) => e.id === p.escudo) ?? null
}

/**
 * Dados de Sucesso do teste de PROTECAO contra um Golpe Perfurante (p. 99).
 * O elmo soma +1d ao valor da armadura.
 */
export function protecao(p: Personagem): number {
  return (armaduraDe(p)?.protecao ?? 0) + (p.elmo ? ELMO.protecao : 0)
}

/**
 * Carga do equipamento defensivo. A Bencao Cultural dos anoes (Formidavel)
 * redu z pela metade a Carga da armadura e do elmo, arredondando para cima,
 * mas nao a do escudo (p. 32).
 */
export function cargaProtecao(p: Personagem): number {
  const meia = p.cultura === 'anoes'
  const pesar = (valor: number) => (meia ? Math.ceil(valor / 2) : valor)
  const armadura = armaduraDe(p)
  const escudo = escudoDe(p)
  return (
    pesar(armadura?.carga ?? 0) +
    pesar(p.elmo ? ELMO.carga : 0) +
    (escudo?.carga ?? 0)
  )
}

/**
 * Carga carregada. A Fadiga acumulada numa jornada aumenta
 * temporariamente a Carga total do heroi (p. 69).
 */
export function cargaEquipamento(p: Personagem): number {
  const guerra = p.equipamentoGuerra.reduce((s, i) => s + i.carga, 0)
  const viagem = p.equipamentoViagem.reduce((s, i) => s + i.carga, 0)
  return guerra + viagem + cargaProtecao(p)
}

export type Arma = (typeof ARMAS)[number]

export function armaDoCatalogo(id: string | null): Arma | null {
  return ARMAS.find((a) => a.id === id) ?? null
}

/** Monta a linha de equipamento de guerra a partir de uma arma do catalogo. */
export function itemDeArma(arma: Arma, duasMaos: boolean, id: string): ItemGuerra {
  return {
    id,
    armaId: arma.id,
    nome: arma.nome,
    dano: arma.dano,
    ferimento: ferimentoDaArma(arma, duasMaos),
    carga: arma.carga,
    proficiencia: arma.proficiencia as ItemGuerra['proficiencia'],
    duasMaos,
    notas: arma.notas,
  }
}

/** Espada Longa, Lanca e Machado de Haste Longa ferem mais com as duas maos. */
export function ferimentoDaArma(arma: Arma, duasMaos: boolean): number {
  if (duasMaos && arma.ferimentoDuasMaos !== null) return arma.ferimentoDuasMaos
  return arma.ferimento ?? 0
}

/** Uma arma conta como de duas maos para o Golpe Pesado (p. 98). */
export function ehDuasMaos(item: ItemGuerra): boolean {
  const arma = armaDoCatalogo(item.armaId)
  if (!arma) return item.duasMaos
  return arma.maos === '2' || (arma.maos === '1-2' && item.duasMaos)
}

/**
 * Restricoes culturais: os anoes nao usam arco grande nem lanca longa (Naugrim),
 * e os hobbits so usam a lista curta de Pequeninos (p. 32 e 38).
 */
/** Aceita qualquer objeto com cultura, para servir tambem ao assistente de criacao. */
export function armaProibida(p: { cultura: string }, idArma: string): string | null {
  const cultura = CULTURAS_EQUIP.find((c) => c.id === p.cultura)
  const traco = cultura?.tracoCultural
  if (!traco) return null
  if (traco.equipamentoProibido?.includes(idArma)) {
    return `${traco.nome}: ${cultura!.nome} não podem usar este equipamento.`
  }
  if (traco.equipamentoPermitido && !traco.equipamentoPermitido.includes(idArma)) {
    return `${traco.nome}: ${cultura!.nome} só podem usar armas da lista curta.`
  }
  return null
}

/**
 * Dados de Sucesso de um ataque. Ataques de Briga usam a maior Proficiencia de
 * Combate do heroi e perdem (1d) (p. 67).
 */
export function dadosDeAtaque(p: Personagem, item: ItemGuerra): {
  dados: number
  explicacao: string
  favorecida: boolean
} {
  if (item.proficiencia === 'briga') {
    const melhor = Math.max(
      ...(Object.keys(p.proficiencias) as IdProficiencia[]).map((k) => p.proficiencias[k].nivel),
    )
    return {
      dados: Math.max(0, melhor - 1),
      explicacao: `Ataque de Briga: maior Proficiência (${melhor}) menos 1d`,
      favorecida: false,
    }
  }
  const prof = p.proficiencias[item.proficiencia]
  return {
    dados: prof.nivel,
    explicacao: `Proficiência ${item.proficiencia} ${prof.nivel}: ${prof.nivel}d`,
    favorecida: prof.favorecida,
  }
}

/** Danos Especiais disponiveis para esta arma, com os numeros ja resolvidos (p. 98). */
export function danosEspeciaisDe(p: Personagem, item: ItemGuerra): { nome: string; texto: string }[] {
  const arma = armaDoCatalogo(item.armaId)
  const distancia = arma?.distancia ?? false
  const saida: { nome: string; texto: string }[] = []

  saida.push({
    nome: 'Golpe Pesado',
    texto: `Perda adicional de Resistência de ${p.atributos.forca + (ehDuasMaos(item) ? 1 : 0)}${
      ehDuasMaos(item) ? ' (FORÇA +1 por ser arma de duas mãos)' : ' (sua FORÇA)'
    }.`,
  })

  if (!distancia) {
    const defender = (DANOS_ESPECIAIS.find((d) => d.nome === 'Defender')?.porProficiencia ??
      {}) as Record<string, number>
    const valor = defender[item.proficiencia]
    if (valor) saida.push({ nome: 'Defender', texto: `+${valor} de Bloqueio pelo resto da rodada.` })
  }

  const perfurar = (DANOS_ESPECIAIS.find((d) => d.nome === 'Perfurar')?.porProficiencia ??
    {}) as Record<string, number>
  const modificador = perfurar[item.proficiencia]
  if (modificador) {
    saida.push({
      nome: 'Perfurar',
      texto: `+${modificador} no resultado numérico do Dado de Façanha — pode virar Golpe Perfurante.`,
    })
  }

  if (!distancia && escudoDe(p)) {
    saida.push({
      nome: 'Pancada de Escudo',
      texto: `Se sua FORÇA (${p.atributos.forca}) for maior que o Nível de Atributo do alvo, ele perde (1d) no resto da rodada.`,
    })
  }

  return saida
}

/** Ordem dos Padroes de Vida, para checar os requisitos das tabelas (p. 100). */
const ORDEM_PADRAO = ['pobre', 'frugal', 'comum', 'prospero', 'rico', 'muito-rico']

/**
 * Camisa de Malha e Escudo pedem Padrao de Vida Comum; Cota de Malha e Escudo
 * Grande pedem Prospero. Volta null quando o heroi atende ao requisito.
 */
export function requisitoNaoAtendido(
  p: Personagem,
  item: { nome: string; padraoVidaMinimo: string | null },
): string | null {
  if (!item.padraoVidaMinimo) return null
  const tem = ORDEM_PADRAO.indexOf(p.padraoVida)
  const pede = ORDEM_PADRAO.indexOf(item.padraoVidaMinimo)
  if (tem === -1 || pede === -1 || tem >= pede) return null
  return `${item.nome} pede Padrão de Vida ${item.padraoVidaMinimo} ou melhor.`
}

export function cargaTotal(p: Personagem): number {
  return cargaEquipamento(p) + p.fadiga
}

/** Exausto quando a Resistencia atual e igual ou inferior a Carga total (p. 71). */
export function estaExausto(p: Personagem): boolean {
  return p.resistenciaAtual <= cargaTotal(p)
}

/** Arrasado quando a Sombra iguala ou excede a Esperanca atual (p. 22). */
export function estaArrasado(p: Personagem): boolean {
  return p.sombra >= p.esperancaAtual
}

export function bloqueio(p: Personagem): number {
  return p.bloqueioBase + (escudoDe(p)?.bloqueio ?? 0)
}

export interface Condicoes {
  exausto: boolean
  arrasado: boolean
  ferido: boolean
}

export function condicoes(p: Personagem): Condicoes {
  return { exausto: estaExausto(p), arrasado: estaArrasado(p), ferido: p.ferido }
}

/** Modificadores das posturas de combate sobre a jogada de ataque (p. 96). */
export const POSTURAS: Record<Postura, {
  nome: string
  tipo: 'corpo a corpo' | 'à distância'
  ataqueProprio: string
  ataquesRecebidos: string
  tarefa: string
  bonusAtaque: number
  /** A atitude do heroi naquela rodada, na linguagem do livro. */
  postura: string
  /** O que se ganha ao escolher. Vazio quando nao ha nada a ganhar. */
  vantagem: string
  /** O que se paga por ela. Vazio quando nao custa nada. */
  desvantagem: string
  /** Condicao para poder escolher. So a Retaguarda tem uma. */
  requisito: string
}> = {
  vanguarda: {
    nome: 'Vanguarda',
    tipo: 'corpo a corpo',
    ataqueProprio: 'Ganha (1d)',
    ataquesRecebidos: 'Ganham (1d)',
    tarefa: 'Intimidar Inimigo',
    bonusAtaque: 1,
    postura:
      'Você procura explorar qualquer oportunidade de ataque, a ponto de se expor à retaliação dos inimigos.',
    vantagem: 'Suas jogadas de ataque ganham (1d).',
    desvantagem: 'Todo ataque corpo a corpo contra você também ganha (1d).',
    requisito: '',
  },
  aberta: {
    nome: 'Aberta',
    tipo: 'corpo a corpo',
    ataqueProprio: 'Sem alteração',
    ataquesRecebidos: 'Sem alteração',
    tarefa: 'Inspirar Camaradas',
    bonusAtaque: 0,
    postura: 'Você luta sem se poupar, mas dando a devida atenção às ações dos inimigos.',
    vantagem: '',
    desvantagem: '',
    requisito: '',
  },
  defensiva: {
    nome: 'Defensiva',
    tipo: 'corpo a corpo',
    ataqueProprio: 'Perde (1d) por oponente que o enfrenta',
    ataquesRecebidos: 'Perdem (1d)',
    tarefa: 'Proteger Companheiro',
    bonusAtaque: 0,
    postura:
      'Você luta defensivamente, tentando proteger a si mesmo ou aos outros e mantendo sua posição.',
    vantagem: 'Todo ataque corpo a corpo contra você perde (1d).',
    desvantagem: 'Suas jogadas de ataque perdem (1d) para cada oponente que o enfrenta.',
    requisito: '',
  },
  retaguarda: {
    nome: 'Retaguarda',
    tipo: 'à distância',
    ataqueProprio: 'Somente armas à distância',
    ataquesRecebidos: 'Somente de atacantes à distância',
    tarefa: 'Preparar Tiro',
    bonusAtaque: 0,
    postura: 'Você fica longe da parte mais intensa da luta para atacar os inimigos à distância.',
    vantagem:
      'Só pode ser alvo de quem também ataca à distância, e não pode ser engajado no corpo a corpo.',
    desvantagem: 'Você só ataca com armas à distância — nada de corpo a corpo.',
    requisito:
      'Os inimigos não podem passar do dobro do número de aventureiros, e para cada herói na Retaguarda outros dois precisam estar lutando corpo a corpo.',
  },
}

/**
 * Se a Companhia comporta mais um heroi na Retaguarda (p. 96).
 *
 * O livro poe duas condicoes, e as duas passavam batido: a tela deixava
 * escolher Retaguarda para todo mundo. O Historiador pode liberar mais em
 * terreno favoravel — por isso isto informa, e nao impede.
 */
export function cabeNaRetaguarda(
  herois: number,
  inimigos: number,
  jaNaRetaguarda: number,
): { cabe: boolean; motivo: string } {
  if (inimigos > herois * 2) {
    return {
      cabe: false,
      motivo: `Inimigos demais: ${inimigos} para ${herois} aventureiro(s), e o limite é o dobro.`,
    }
  }
  // Cada heroi na Retaguarda precisa de dois outros no corpo a corpo — ou
  // seja, a Companhia inteira precisa ser ao menos o triplo de quem esta la.
  const naRetaguardaDepois = jaNaRetaguarda + 1
  if (herois < naRetaguardaDepois * 3) {
    return {
      cabe: false,
      motivo: `Cada herói na Retaguarda precisa de outros dois lutando de perto: com ${herois} aventureiro(s), cabem ${Math.floor(herois / 3)}.`,
    }
  }
  return { cabe: true, motivo: '' }
}

export interface MontagemJogada {
  dadosSucesso: number
  favorecida: boolean
  desfavorecida: boolean
  exausto: boolean
  arrasado: boolean
  numeroAlvo: number
  /** Linhas legiveis explicando de onde veio cada dado. */
  explicacao: string[]
}

export interface OpcoesMontagem {
  gastarEsperanca?: boolean
  suporte?: boolean
  /** Numero Alvo informado na hora, para jogadas como o teste de PROTECAO. */
  numeroAlvo?: number
  /** Dados ganhos ou perdidos por circunstancia, informados pelo jogador. */
  modificador?: number
  favorecidaExtra?: boolean
  desfavorecidaExtra?: boolean
}

/** Monta a reserva de dados de uma jogada de Pericia a partir do estado do heroi. */
export function montarJogadaPericia(
  p: Personagem,
  id: IdPericia,
  opcoes: OpcoesMontagem = {},
): MontagemJogada {
  const pericia = p.pericias[id]
  const explicacao: string[] = []
  let dados = pericia.nivel
  explicacao.push(`${nomeDaPericia(id)} ${pericia.nivel}: ${pericia.nivel}d`)

  if (opcoes.gastarEsperanca) {
    const ganho = p.inspirado ? 2 : 1
    dados += ganho
    explicacao.push(
      p.inspirado
        ? 'Esperança gasta enquanto Inspirado: +2d'
        : 'Esperança gasta: +1d',
    )
  }
  if (opcoes.suporte) {
    dados += 1
    explicacao.push('Suporte de um companheiro: +1d')
  }
  if (opcoes.modificador) {
    dados += opcoes.modificador
    explicacao.push(
      `${opcoes.modificador > 0 ? 'Bônus' : 'Penalidade'} de circunstância: ${opcoes.modificador > 0 ? '+' : ''}${opcoes.modificador}d`,
    )
  }

  const cond = condicoes(p)
  const favorecida = pericia.favorecida || !!opcoes.favorecidaExtra
  const desfavorecida = !!opcoes.desfavorecidaExtra

  if (pericia.favorecida) explicacao.push('Perícia Favorecida: 2 Dados de Façanha, fica o melhor')
  if (opcoes.favorecidaExtra && !pericia.favorecida) explicacao.push('Favorecida: 2 Dados de Façanha, fica o melhor')
  if (opcoes.desfavorecidaExtra) explicacao.push('Desfavorecida: 2 Dados de Façanha, fica o pior')
  if (favorecida && desfavorecida) explicacao.push('Favorecida e Desfavorecida se cancelam: 1 Dado de Façanha')
  if (cond.exausto) explicacao.push('Exausto: Dados de Sucesso com 1, 2 ou 3 contam como zero')
  if (cond.arrasado) explicacao.push('Arrasado: o Olho de Sauron faz a ação falhar')

  return {
    dadosSucesso: Math.max(0, dados),
    favorecida,
    desfavorecida,
    exausto: cond.exausto,
    arrasado: cond.arrasado,
    numeroAlvo: numeroAlvo(p, atributoDaPericia(id)),
    explicacao,
  }
}

/** Monta a reserva de dados de uma jogada de ataque, aplicando a postura. */
export function montarJogadaAtaque(
  p: Personagem,
  proficiencia: IdProficiencia,
  bloqueioInimigo: number,
  opcoes: OpcoesMontagem & { oponentesEngajados?: number } = {},
): MontagemJogada {
  const prof = p.proficiencias[proficiencia]
  const explicacao: string[] = []
  let dados = prof.nivel
  explicacao.push(`Proficiência ${proficiencia} ${prof.nivel}: ${prof.nivel}d`)

  const postura = p.postura
  if (postura === 'vanguarda') {
    dados += 1
    explicacao.push('Postura de Vanguarda: +1d (e ataques contra você ganham 1d)')
  }
  if (postura === 'defensiva') {
    const oponentes = opcoes.oponentesEngajados ?? 0
    if (oponentes > 0) {
      dados -= oponentes
      explicacao.push(`Postura Defensiva: -1d por oponente engajado (-${oponentes}d)`)
    } else {
      explicacao.push('Postura Defensiva: ataques contra você perdem 1d')
    }
  }

  if (opcoes.gastarEsperanca) {
    const ganho = p.inspirado ? 2 : 1
    dados += ganho
    explicacao.push(p.inspirado ? 'Esperança gasta enquanto Inspirado: +2d' : 'Esperança gasta: +1d')
  }
  if (opcoes.modificador) {
    dados += opcoes.modificador
    explicacao.push(`Circunstância: ${opcoes.modificador > 0 ? '+' : ''}${opcoes.modificador}d`)
  }

  const cond = condicoes(p)
  const alvo = numeroAlvoAtaque(p) + bloqueioInimigo
  explicacao.push(`NA de FORÇA ${numeroAlvoAtaque(p)} + Bloqueio do inimigo ${bloqueioInimigo} = ${alvo}`)
  if (cond.exausto) explicacao.push('Exausto: Dados de Sucesso com 1, 2 ou 3 contam como zero')
  if (cond.arrasado) explicacao.push('Arrasado: o Olho de Sauron faz a ação falhar')

  return {
    dadosSucesso: Math.max(0, dados),
    favorecida: prof.favorecida || !!opcoes.favorecidaExtra,
    desfavorecida: !!opcoes.desfavorecidaExtra,
    exausto: cond.exausto,
    arrasado: cond.arrasado,
    numeroAlvo: alvo,
    explicacao,
  }
}

/** Descanso curto: recupera Resistencia igual a FORÇA; Feridos nao recuperam (p. 71). */
export function descansoCurto(p: Personagem): number {
  if (p.ferido) return 0
  return Math.min(p.resistenciaMaxima - p.resistenciaAtual, p.atributos.forca)
}

/** Descanso prolongado: recupera tudo, ou FORÇA pontos se estiver Ferido (p. 71). */
export function descansoProlongado(p: Personagem): number {
  const falta = p.resistenciaMaxima - p.resistenciaAtual
  return p.ferido ? Math.min(falta, p.atributos.forca) : falta
}

/* ------------------------------------------------------------------ */
/*  Ordem das acoes numa rodada de enfrentamento (p. 97)               */
/* ------------------------------------------------------------------ */

/** As posturas na ordem em que agem: da mais ousada a mais cautelosa. */
export const ORDEM_DAS_POSTURAS: Postura[] = ['vanguarda', 'aberta', 'defensiva', 'retaguarda']

export interface GrupoDeAcao {
  /** Postura do grupo, ou null para quem ainda nao escolheu / para os inimigos. */
  postura: Postura | null
  rotulo: string
  /** Explicacao curta do que caracteriza este momento da rodada. */
  nota: string
  atores: { id: string; nome: string; detalhe: string }[]
  /** Os adversarios agem todos depois da Companhia inteira. */
  inimigos: boolean
}

/**
 * Monta a ordem real em que as acoes sao resolvidas: primeiro a Companhia
 * inteira, em ordem de postura, e so depois todos os adversarios (p. 97).
 * Herois na mesma postura decidem entre si quem vai antes.
 */
export function ordemDasAcoes(
  personagens: Personagem[],
  inimigos: { id: string; nome: string; abatido: boolean }[],
): GrupoDeAcao[] {
  const grupos: GrupoDeAcao[] = []

  for (const postura of ORDEM_DAS_POSTURAS) {
    const nela = personagens.filter((p) => p.postura === postura)
    if (nela.length === 0) continue
    const info = POSTURAS[postura]
    grupos.push({
      postura,
      rotulo: info.nome,
      nota: `${info.tipo} · seu ataque: ${info.ataqueProprio.toLowerCase()} · tarefa: ${info.tarefa}`,
      atores: nela.map((p) => ({
        id: p.id,
        nome: p.nome || 'Sem nome',
        detalhe: `Bloqueio ${bloqueio(p)}`,
      })),
      inimigos: false,
    })
  }

  const semPostura = personagens.filter((p) => p.postura === null)
  if (semPostura.length > 0) {
    grupos.push({
      postura: null,
      rotulo: 'Ainda sem postura',
      nota: 'Todo herói escolhe uma postura no início da rodada, antes do engajamento.',
      atores: semPostura.map((p) => ({
        id: p.id,
        nome: p.nome || 'Sem nome',
        detalhe: `Bloqueio ${bloqueio(p)}`,
      })),
      inimigos: false,
    })
  }

  const emPe = inimigos.filter((i) => !i.abatido)
  if (emPe.length > 0) {
    grupos.push({
      postura: null,
      rotulo: 'Adversários',
      nota: 'Agem depois que toda a Companhia resolveu suas ações.',
      atores: emPe.map((i) => ({ id: i.id, nome: i.nome, detalhe: '' })),
      inimigos: true,
    })
  }

  return grupos
}
