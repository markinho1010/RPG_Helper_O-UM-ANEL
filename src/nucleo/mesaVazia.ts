/**
 * Uma mesa recem-criada.
 *
 * Existia uma copia disto no servidor e outra nos testes, e um campo novo
 * precisava ser lembrado nos dois lugares. Agora e um so — o arquivo nao
 * importa nada, de proposito, para o servidor poder le-lo tambem.
 */
import type { Mesa } from './tipos'

export function mesaVazia(): Mesa {
  return {
    nome: 'Companhia sem nome',
    personagens: [],
    combate: { ativo: false, rodada: 0, combatentes: [], agiram: [], registro: [] },
    jornada: {
      ativa: false,
      destino: '',
      estacao: '',
      hexagonosTotais: 0,
      hexagonosPercorridos: 0,
      hexagonosDificeis: 0,
      diasDeViagem: 0,
      aCavalo: false,
      marchaForcada: false,
      regiao: 'erma',
      eventos: [],
    },
    conselho: {
      ativo: false,
      objetivo: '',
      resistencia: 3,
      atitude: 'aberto',
      portaVoz: '',
      introducaoFeita: false,
      introducaoSucesso: false,
      limiteTempo: 0,
      tentativasUsadas: 0,
      sucessos: 0,
      registro: [],
    },
    sociedade: {
      ativa: false,
      duracao: '',
      destino: '',
      yule: false,
      sombraRemovida: 0,
      compromissos: [],
      bonusSociedade: 0,
      recuperacaoAplicada: false,
      bonusYuleAplicado: false,
      notas: '',
    },
    rolagens: [],
    notasHistoriador: '',
  }
}
