export type Atributo = 'forca' | 'coracao' | 'astucia'

export type IdPericia =
  | 'fascinio' | 'atletismo' | 'vigilancia' | 'cacada' | 'musica' | 'oficio'
  | 'inducao' | 'viagem' | 'discernimento' | 'cura' | 'cortesia' | 'batalha'
  | 'persuasao' | 'furtividade' | 'busca' | 'exploracao' | 'enigma' | 'historia'

export type IdProficiencia = 'machados' | 'arcos' | 'lancas' | 'espadas'

export type Postura = 'vanguarda' | 'aberta' | 'defensiva' | 'retaguarda'

export type PapelJornada = 'guia' | 'cacador' | 'vigia' | 'batedor'

export interface Nivel {
  nivel: number
  favorecida: boolean
}

export interface ItemGuerra {
  id: string
  /** Id no catalogo de armas, ou null para uma arma personalizada. */
  armaId: string | null
  nome: string
  /** Dano infligido em um acerto normal. */
  dano: number
  /** Numero Alvo do teste de PROTECAO do alvo num Golpe Perfurante. */
  ferimento: number
  carga: number
  proficiencia: IdProficiencia | 'briga'
  /** Empunhada com as duas maos, quando a arma permite escolher. */
  duasMaos: boolean
  /** Alguns golpes exigem duas maos ou tem alcance; texto livre. */
  notas?: string
}

export interface Personagem {
  id: string
  nome: string
  jogador: string

  cultura: string
  chamado: string
  idade: number | null
  patrono: string
  caminhoSombra: string
  padraoVida: string

  atributos: Record<Atributo, number>

  pericias: Record<IdPericia, Nivel>
  proficiencias: Record<IdProficiencia, Nivel>

  caracteristicas: string[]
  defeitos: string[]
  virtudes: string[]
  recompensas: string[]

  /** Maximos calculados na criacao; o app sugere mas o jogador pode sobrescrever. */
  resistenciaMaxima: number
  esperancaMaxima: number
  bloqueioBase: number

  resistenciaAtual: number
  esperancaAtual: number
  fadiga: number
  sombra: number
  cicatrizesSombra: number

  /** Ferido e marcado a mao: so o Historiador sabe quando um Golpe Perfurante vinga. */
  ferido: boolean
  ferimento: string

  /** Id do catalogo de armaduras, ou null se o heroi nao usa nenhuma. */
  armadura: string | null
  elmo: boolean
  /** Id do catalogo de escudos, ou null. */
  escudo: string | null

  equipamentoGuerra: ItemGuerra[]
  equipamentoViagem: { nome: string; carga: number }[]
  tesouro: number

  /** Nivel de VALOR: cada novo nivel traz uma Recompensa (p. 78). */
  valor: number
  /** Nivel de SABEDORIA: cada novo nivel traz uma Virtude (p. 78). */
  sabedoria: number

  experiencia: {
    pontosAventura: number
    pontosSociedade: number
    pontosPericia: number
  }

  /**
   * O que ja foi comprado nesta Fase de Sociedade. O livro permite no maximo
   * 1 nivel por Pericia, 1 por Proficiencia, e VALOR ou SABEDORIA — nao os dois
   * (p. 119). Zera quando o Historiador abre uma nova fase.
   */
  comprasDaFase: {
    pericias: IdPericia[]
    proficiencias: IdProficiencia[]
    heroico: 'valor' | 'sabedoria' | null
  }

  /** Estado de mesa, nao faz parte da ficha em papel. */
  inspirado: boolean
  postura: Postura | null
  papelJornada: PapelJornada | null

  notas: string
}

export interface Adversario {
  id: string
  nome: string
  /** Secao do bestiario: Orcs, Trolls, Mortos-Vivos... (p. 146-157). */
  grupo: string
  /** Subsecao dentro dela: Grandes Orcs, Wargs, Espectros... */
  subgrupo: string
  /** Servos da Sombra tem Odio; homens malignos tem Determinacao. */
  tipoVontade: 'odio' | 'determinacao'
  vontade: number
  resistencia: number
  bloqueio: number
  armadura: number
  atributo: number
  /**
   * Poder: quantos ataques a criatura faz por rodada, e quantos Ferimentos
   * sao precisos para mata-la na hora (p. 143).
   */
  poder: number
  ataques: {
    nome: string
    nivel: number
    dano: number
    ferimento: number
    especiais: string[]
  }[]
  habilidades: { nome: string; texto: string }[]
  caracteristicas: string[]
  /** Habilidades Mortais que sairam longas demais do PDF; confira no livro. */
  revisar: boolean
  descricao?: string
}

/** Uma criatura posta em campo numa luta — instancia de um Adversario. */
export interface Combatente {
  id: string
  adversarioId: string
  nome: string
  resistenciaAtual: number
  vontadeAtual: number
  /** Ids de personagens engajados com esta criatura. */
  engajadoCom: string[]
  abatido: boolean
  /** Ferimentos de Golpes Perfurantes; iguais ao Poder, a criatura morre. */
  ferimentos?: number
  notas: string
}

export interface EstadoJornada {
  ativa: boolean
  /** Eventos que ainda faltam enfrentar numa Area Perigosa (o numero do hexagono, p. 114). */
  perigoRestante?: number
  destino: string
  estacao: string
  hexagonosTotais: number
  hexagonosPercorridos: number
  /** Hexagonos de terreno dificil, que somam 1 dia cada (p. 111). */
  hexagonosDificeis: number
  diasDeViagem: number
  /** Toda a Companhia montada: metade dos dias, arredondando para cima. */
  aCavalo: boolean
  /** Marcha forcada: 1 dia a cada 2 hexagonos, ao custo de 1 Fadiga por dia. */
  marchaForcada: boolean
  regiao: 'fronteira' | 'erma' | 'sombria'
  eventos: {
    id: string
    alvo: PapelJornada
    pericia: IdPericia
    evento: string
    fadiga: number
    resultado: string
  }[]
}

export interface EstadoCombate {
  ativo: boolean
  rodada: number
  combatentes: Combatente[]
  /** Ids de herois e adversarios que ja agiram nesta rodada. */
  agiram: string[]
  registro: string[]
}

/** Um Conselho em andamento (p. 104-108). */
export interface EstadoConselho {
  ativo: boolean
  /** O que a Companhia combinou pedir, antes de comecar. */
  objetivo: string
  /** Resistencia: 3 razoavel, 6 ousado, 9 ultrajante. */
  resistencia: number
  atitude: 'relutante' | 'aberto' | 'amigavel'
  /** Id do heroi que apresentou a Companhia. */
  portaVoz: string
  introducaoFeita: boolean
  introducaoSucesso: boolean
  /** Tentativas que a Companhia tem no total, definido pela Introducao. */
  limiteTempo: number
  tentativasUsadas: number
  sucessos: number
  registro: string[]
}

/** Uma Fase de Sociedade em andamento (p. 117-123). */
export interface EstadoSociedade {
  ativa: boolean
  duracao: string
  destino: string
  yule: boolean
  /** Quantos pontos de Sombra o Historiador liberou (0 a 3). */
  sombraRemovida: number
  /** Compromissos escolhidos; heroi vazio significa escolha do grupo. */
  compromissos: { id: string; heroi: string }[]
  /** +1 por fase, vindo do Compromisso Fortalecer a Sociedade. */
  bonusSociedade: number
  /** Registro do que ja foi aplicado, para nao aplicar duas vezes. */
  recuperacaoAplicada: boolean
  bonusYuleAplicado: boolean
  notas: string
}

export interface Mesa {
  nome: string
  personagens: Personagem[]
  combate: EstadoCombate
  jornada: EstadoJornada
  conselho: EstadoConselho
  sociedade: EstadoSociedade
  /** Historico compartilhado de rolagens, o mais recente primeiro. */
  rolagens: RegistroRolagem[]
  notasHistoriador: string
}

export interface RegistroRolagem {
  id: string
  em: number
  quem: string
  rotulo: string
  total: number
  numeroAlvo: number
  sucesso: boolean
  icones: number
  detalhe: string
  /** Rolagens do Historiador nao aparecem na visao dos jogadores. */
  oculta: boolean
}
