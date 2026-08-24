/**
 * Leitura do estado da mesa para o painel do Historiador.
 *
 * O app sempre soube o que estava acontecendo — o combate na rodada 3, a
 * jornada no hexagono 4 de 12 — mas espalhado por sete abas. Quem esta
 * comecando abre a tela e nao sabe para onde olhar, nem o que falta fazer.
 *
 * Aqui as tres perguntas viram funcoes puras, testaveis fora da interface:
 * em que cena a mesa esta, o que precisa acontecer agora, e quem na Companhia
 * esta em apuros.
 */
import type { Mesa, Personagem, PapelJornada } from './tipos'
import { condicoes } from './regras'
import { situacaoDoConselho } from './sociedade'
import { precisaDividir } from './jornada'

export type IdAba =
  | 'painel' | 'companhia' | 'combate' | 'jornada'
  | 'conselho' | 'sociedade' | 'bestiario' | 'referencia'

export type IdCena = 'combate' | 'jornada' | 'conselho' | 'sociedade' | 'livre'

export interface CenaAberta {
  id: IdCena
  nome: string
  /** Onde a mesa esta dentro dessa cena, em uma linha. */
  detalhe: string
  aba: IdAba | null
}

/** Quanto o passo pede pressa: uma acao devida, um cuidado, ou um perigo. */
export type Urgencia = 'acao' | 'atencao' | 'perigo'

export interface Passo {
  id: string
  texto: string
  /** Por que isso importa — a regra por tras, para quem ainda nao decorou. */
  porque?: string
  aba: IdAba | null
  urgencia: Urgencia
}

export interface Alerta {
  heroi: string
  texto: string
  urgencia: Urgencia
}

const NOME_DOS_PAPEIS: Record<PapelJornada, string> = {
  guia: 'Guia',
  cacador: 'Caçador',
  vigia: 'Vigia',
  batedor: 'Batedor',
}

const PAPEIS: PapelJornada[] = ['guia', 'cacador', 'vigia', 'batedor']

/**
 * A cena aberta. Mais de um subsistema pode estar ligado ao mesmo tempo, entao
 * vale a ordem em que eles interrompem o jogo: um combate para tudo, uma
 * jornada segura enquanto dura, e a Fase de Sociedade so existe fora da
 * aventura.
 */
export function cenaAtual(mesa: Mesa): CenaAberta {
  const { combate, jornada, conselho, sociedade } = mesa

  if (combate.ativo) {
    const dePe = combate.combatentes.filter((c) => !c.abatido).length
    // Rodada 0 e o combate aberto mas ainda nao iniciado — dizer "Rodada 0"
    // confunde quem nao conhece a tela.
    const quando = combate.rodada > 0 ? `Rodada ${combate.rodada}` : 'Ainda não começou'
    return {
      id: 'combate',
      nome: 'Combate',
      detalhe:
        dePe > 0
          ? `${quando} · ${dePe} adversário(s) de pé`
          : `${quando} · nenhum adversário em campo`,
      aba: 'combate',
    }
  }

  if (jornada.ativa) {
    const destino = jornada.destino.trim() || 'destino não anotado'
    return {
      id: 'jornada',
      nome: 'Jornada',
      detalhe: `Rumo a ${destino} · hexágono ${jornada.hexagonosPercorridos} de ${jornada.hexagonosTotais}`,
      aba: 'jornada',
    }
  }

  if (conselho.ativo) {
    const objetivo = conselho.objetivo.trim() || 'objetivo não anotado'
    return {
      id: 'conselho',
      nome: 'Conselho',
      detalhe: `${objetivo} · ${conselho.sucessos} de ${conselho.resistencia} sucessos`,
      aba: 'conselho',
    }
  }

  if (sociedade.ativa) {
    const onde = sociedade.destino.trim() || 'refúgio não anotado'
    const quanto = sociedade.duracao.trim()
    return {
      id: 'sociedade',
      nome: 'Fase de Sociedade',
      detalhe: quanto ? `${onde} · ${quanto}` : onde,
      aba: 'sociedade',
    }
  }

  return {
    id: 'livre',
    nome: 'Cena comum',
    detalhe: 'Nenhum subsistema aberto — a cena corre pela Resolução de Ações',
    aba: null,
  }
}

/**
 * O que a mesa deve fazer agora. So entram passos que o estado guardado
 * comprova: nada de conselho generico que apareceria em qualquer situacao.
 */
export function proximosPassos(mesa: Mesa): Passo[] {
  const passos: Passo[] = []
  const { personagens, combate, jornada, conselho, sociedade } = mesa

  if (personagens.length === 0) {
    passos.push({
      id: 'sem-herois',
      texto: 'Nenhum herói na mesa ainda — os jogadores criam os personagens pela tela inicial.',
      aba: 'companhia',
      urgencia: 'acao',
    })
    return passos
  }

  if (combate.ativo) {
    const dePe = combate.combatentes.filter((c) => !c.abatido)

    if (combate.combatentes.length === 0) {
      passos.push({
        id: 'combate-sem-inimigos',
        texto: 'Ponha os adversários em campo antes de abrir a rodada.',
        porque: 'As criaturas saem do Bestiário já com Resistência, Ódio e ataques.',
        aba: 'combate',
        urgencia: 'acao',
      })
    } else if (dePe.length === 0) {
      passos.push({
        id: 'combate-vencido',
        texto: 'Todos os adversários caíram — encerre o combate.',
        porque: 'Fechado o combate, é hora de contar os Ferimentos e retomar a cena.',
        aba: 'combate',
        urgencia: 'acao',
      })
    }

    const semPostura = personagens.filter((p) => p.postura === null)
    if (dePe.length > 0 && semPostura.length > 0) {
      passos.push({
        id: 'combate-postura',
        texto: `${nomes(semPostura)} ainda não escolheu a postura da rodada.`,
        porque:
          'A Posição vem antes do Engajamento: a postura decide quem pode ser alvo e em que ordem age.',
        aba: 'combate',
        urgencia: 'acao',
      })
    }

    if (
      dePe.length > 0 &&
      semPostura.length === 0 &&
      dePe.every((c) => c.engajadoCom.length === 0)
    ) {
      passos.push({
        id: 'combate-engajar',
        texto: 'Emparelhe o corpo a corpo: quem enfrenta quem.',
        porque: 'Até 3 heróis por inimigo de tamanho humano, 5 por inimigo grande.',
        aba: 'combate',
        urgencia: 'acao',
      })
    }

    const atores = [...personagens.map((p) => p.id), ...dePe.map((c) => c.id)]
    if (dePe.length > 0 && atores.every((id) => combate.agiram.includes(id))) {
      passos.push({
        id: 'combate-rodada',
        texto: `Todos já agiram — encerre a rodada ${combate.rodada}.`,
        porque: 'Na rodada nova cada jogador escolhe a postura de novo.',
        aba: 'combate',
        urgencia: 'acao',
      })
    }
  }

  if (jornada.ativa) {
    const faltam = jornada.hexagonosTotais - jornada.hexagonosPercorridos

    const semPapel = PAPEIS.filter((papel) => !personagens.some((p) => p.papelJornada === papel))
    if (semPapel.length > 0 && jornada.hexagonosPercorridos === 0) {
      passos.push({
        id: 'jornada-papeis',
        texto: `Falta escolher quem é ${semPapel.map((p) => NOME_DOS_PAPEIS[p]).join(', ')}.`,
        porque: 'Cada evento da viagem cai sobre um papel — sem papel definido não há quem role.',
        aba: 'jornada',
        urgencia: 'acao',
      })
    }

    if (jornada.hexagonosTotais > 0 && precisaDividir(jornada.hexagonosTotais)) {
      passos.push({
        id: 'jornada-dividir',
        texto: 'Viagem longa: divida o trajeto em trechos e faça uma Jogada de Marcha por trecho.',
        porque: 'Uma jornada com muitos hexágonos rende eventos demais se rolada de uma vez só.',
        aba: 'jornada',
        urgencia: 'atencao',
      })
    }

    if (faltam > 0) {
      passos.push({
        id: 'jornada-marcha',
        // So e a primeira se a Companhia ainda nao saiu do lugar: uma marcha
        // pode passar sem evento, entao a lista vazia sozinha nao prova nada.
        texto:
          jornada.hexagonosPercorridos === 0 && jornada.eventos.length === 0
            ? 'Faça a primeira Jogada de Marcha do trajeto.'
            : `Faltam ${faltam} hexágono(s) — faça a próxima Jogada de Marcha.`,
        aba: 'jornada',
        urgencia: 'acao',
      })
    } else if (jornada.hexagonosTotais > 0) {
      passos.push({
        id: 'jornada-chegou',
        texto: 'A Companhia chegou — encerre a jornada e aplique a Fadiga acumulada.',
        porque:
          'A Fadiga entra na Carga total, e é assim que uma viagem longa deixa heróis Exaustos.',
        aba: 'jornada',
        urgencia: 'acao',
      })
    }
  }

  if (conselho.ativo) {
    if (!conselho.portaVoz) {
      passos.push({
        id: 'conselho-portavoz',
        texto: 'Escolha o porta-voz da Companhia.',
        porque:
          'É ele quem faz a Introdução, e o resultado dela define quantas tentativas o grupo terá.',
        aba: 'conselho',
        urgencia: 'acao',
      })
    } else if (!conselho.introducaoFeita) {
      passos.push({
        id: 'conselho-introducao',
        texto: 'Faça a Introdução: o porta-voz se apresenta ao público.',
        porque: 'Diga a atitude do público antes da jogada — ela muda o Número Alvo.',
        aba: 'conselho',
        urgencia: 'acao',
      })
    } else {
      const s = situacaoDoConselho(conselho)
      passos.push({
        id: 'conselho-andamento',
        texto: s.texto,
        aba: 'conselho',
        urgencia: s.tom === 'critico' ? 'perigo' : s.tom === 'alcancado' ? 'acao' : 'atencao',
      })
    }
  }

  if (sociedade.ativa) {
    if (!sociedade.recuperacaoAplicada) {
      passos.push({
        id: 'sociedade-recuperacao',
        texto: 'Aplique a recuperação: Esperança, Fadiga e a Sombra que o descanso apaga.',
        aba: 'sociedade',
        urgencia: 'acao',
      })
    }
    if (sociedade.yule && !sociedade.bonusYuleAplicado) {
      passos.push({
        id: 'sociedade-yule',
        texto: 'É Yule — aplique o bônus da festa.',
        aba: 'sociedade',
        urgencia: 'acao',
      })
    }
    if (sociedade.compromissos.length === 0) {
      passos.push({
        id: 'sociedade-compromissos',
        texto: 'Os heróis ainda não escolheram os Compromissos do recesso.',
        aba: 'sociedade',
        urgencia: 'acao',
      })
    }
    const comPontos = personagens.filter(
      (p) => p.experiencia.pontosPericia > 0 || p.experiencia.pontosAventura > 0,
    )
    if (comPontos.length > 0) {
      passos.push({
        id: 'sociedade-gastar',
        texto: `${nomes(comPontos)} ainda tem experiência para gastar.`,
        porque:
          'A fase libera 1 nível por Perícia e por Proficiência, e VALOR ou SABEDORIA — não os dois.',
        aba: 'sociedade',
        urgencia: 'atencao',
      })
    }
  }

  // Fora de qualquer subsistema, o sinal util e o desgaste acumulado.
  if (!combate.ativo && !jornada.ativa && !conselho.ativo && !sociedade.ativa) {
    const cansados = personagens.filter((p) => {
      const c = condicoes(p)
      return c.exausto || c.arrasado
    })
    if (cansados.length >= Math.ceil(personagens.length / 2)) {
      passos.push({
        id: 'hora-de-sociedade',
        texto:
          'Metade da Companhia está Exausta ou Arrasada — considere fechar o arco e abrir uma Fase de Sociedade.',
        porque: 'É no recesso que Esperança, Fadiga e Sombra voltam ao lugar.',
        aba: 'sociedade',
        urgencia: 'atencao',
      })
    }
  }

  return passos
}

/** Quem na Companhia esta em condicao que muda as jogadas. */
export function alertasDaCompanhia(personagens: Personagem[]): Alerta[] {
  const alertas: Alerta[] = []

  for (const p of personagens) {
    const c = condicoes(p)
    if (c.ferido) {
      alertas.push({
        heroi: p.nome,
        texto: 'Ferido — outro Ferimento o tira da luta.',
        urgencia: 'perigo',
      })
    }
    if (c.arrasado) {
      alertas.push({
        heroi: p.nome,
        texto: 'Arrasado — o Olho de Sauron faz a ação falhar.',
        urgencia: 'perigo',
      })
    }
    if (c.exausto) {
      alertas.push({
        heroi: p.nome,
        texto: 'Exausto — Dados de Sucesso que saírem 1, 2 ou 3 valem zero.',
        urgencia: 'atencao',
      })
    }
    // Um ponto de Sombra separa esse heroi de ficar Arrasado na proxima cena.
    if (!c.arrasado && p.esperancaAtual - p.sombra <= 1) {
      alertas.push({
        heroi: p.nome,
        texto: 'A um ponto de Sombra de ficar Arrasado.',
        urgencia: 'atencao',
      })
    }
  }

  return alertas
}

function nomes(lista: Personagem[]): string {
  if (lista.length === 1) return lista[0].nome
  if (lista.length === 2) return `${lista[0].nome} e ${lista[1].nome}`
  return `${lista.length} heróis`
}
