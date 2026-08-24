/**
 * Por criaturas em campo.
 *
 * Isto morava dentro da tela de Combate. O Bestiario precisa da mesma coisa —
 * achar o orc e joga-lo na luta sem ter que procura-lo de novo numa lista —
 * entao a regra saiu da tela: numerar so quando ha mais de um, e comecar cada
 * uma com a Resistencia e o Odio cheios da ficha do livro.
 */
import type { Adversario, Combatente } from './tipos'
import { novoId } from './personagem'

export function porEmCampo(
  modelo: Adversario,
  quantidade: number,
  jaEmCampo: Combatente[],
): Combatente[] {
  // Quantas desta mesma criatura ja estao na luta: a numeracao continua dali,
  // para nao existirem dois "Soldado Orc 1".
  const existentes = jaEmCampo.filter((c) => c.adversarioId === modelo.id).length
  const numerar = quantidade > 1 || existentes > 0

  return Array.from({ length: Math.max(1, quantidade) }, (_, i) => ({
    id: novoId(),
    adversarioId: modelo.id,
    nome: numerar ? `${modelo.nome} ${existentes + i + 1}` : modelo.nome,
    resistenciaAtual: modelo.resistencia,
    vontadeAtual: modelo.vontade,
    engajadoCom: [],
    abatido: false,
    notas: '',
  }))
}
