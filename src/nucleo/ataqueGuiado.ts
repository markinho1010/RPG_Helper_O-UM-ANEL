/**
 * Ataque guiado: o passo a passo de uma troca de golpes, como no Guia do
 * Historiador. Na mesa online o jogador rola os proprios dados e so diz o
 * resultado; daqui sai o que o Historiador tem de pedir, e o que fazer depois.
 *
 * Regras (p. 97-102 e 143-147):
 *  - Ataque do heroi: Proficiencia (+1d Vanguarda) contra NA de FORCA + Bloqueio
 *    do inimigo. Acerto tira o Dano da arma.
 *  - Golpe Pesado (1 icone): + FORCA do heroi, +1 com arma de duas maos.
 *  - Golpe Perfurante: acerto com 10 ou runa no Dado de Facanha. O inimigo testa
 *    PROTECAO com a Armadura contra o Ferimento da arma; falhou, leva 1 ferimento.
 *    Ferimentos iguais ao Poder: morto. Resistencia 0: fora de combate.
 *  - Ataque do inimigo: o Olho e o sucesso automatico e tambem perfura.
 *    Golpe Pesado do inimigo: + Nivel de Atributo dele.
 */
import type { Adversario, Combatente, IdProficiencia, ItemGuerra, Personagem } from './tipos'
import type { Jogada } from './dados'
import { FACE_OLHO, FACE_RUNA } from './dados'
import { ehDuasMaos, montarJogadaAtaque, protecao, condicoes } from './regras'
import type { MontagemJogada } from './regras'

/** O que o jogador viu no Dado de Facanha: 1 a 10, Olho (11) ou Runa (12). */
export type LeituraFacanha = number

export interface PedidoAoJogador extends MontagemJogada {
  dano: number
  ferimento: number
  /** Frase pronta para ler ao jogador. */
  frase: string
}

export function pedidoDeAtaque(
  heroi: Personagem,
  item: ItemGuerra,
  modelo: Adversario,
  oponentesEngajados = 1,
): PedidoAoJogador {
  // Briga usa a melhor Proficiencia menos 1d (p. 67); o resto, a da arma.
  const melhor = (Object.keys(heroi.proficiencias) as IdProficiencia[]).sort(
    (a, b) => heroi.proficiencias[b].nivel - heroi.proficiencias[a].nivel,
  )[0]
  const prof = item.proficiencia === 'briga' ? melhor : item.proficiencia
  const m = montarJogadaAtaque(heroi, prof, modelo.bloqueio, { oponentesEngajados })
  if (item.proficiencia === 'briga') {
    m.dadosSucesso = Math.max(0, m.dadosSucesso - 1)
    m.explicacao.unshift('Ataque de Briga: −1d')
  }
  const fac = m.favorecida ? '2 Dados de Façanha (fica o melhor)' : '1 Dado de Façanha'
  return {
    ...m,
    dano: item.dano,
    ferimento: item.ferimento,
    frase: `${heroi.nome.split(' ')[0]}: role ${fac} + ${m.dadosSucesso} Dado(s) de Sucesso. Precisa de ${m.numeroAlvo} ou mais.`,
  }
}

export interface DesfechoHeroi {
  acertou: boolean
  perfurante: boolean
  dano: number
  /** Valor de cada Golpe Pesado que o jogador quiser comprar com um icone. */
  golpePesado: number
  icones: number
}

export function desfechoAtaqueHeroi(
  heroi: Personagem,
  item: ItemGuerra,
  acertou: boolean,
  facanha: LeituraFacanha,
  icones: number,
): DesfechoHeroi {
  const podePerfurar = item.armaId !== 'desarmado'
  return {
    acertou,
    perfurante: acertou && podePerfurar && (facanha === 10 || facanha === FACE_RUNA),
    dano: acertou ? item.dano : 0,
    golpePesado: heroi.atributos.forca + (ehDuasMaos(item) ? 1 : 0),
    icones: acertou ? Math.max(0, icones) : 0,
  }
}

/** Aplica perda de Resistencia e, se for o caso, um ferimento ao inimigo. */
export function feriInimigo(
  c: Combatente,
  modelo: Adversario,
  perda: number,
  ferimento = false,
): Combatente {
  const resistenciaAtual = Math.max(0, c.resistenciaAtual - perda)
  const ferimentos = (c.ferimentos ?? 0) + (ferimento ? 1 : 0)
  const abatido = c.abatido || resistenciaAtual === 0 || ferimentos >= Math.max(1, modelo.poder)
  return { ...c, resistenciaAtual, ferimentos, abatido }
}

/** Teste de PROTECAO do inimigo contra o Ferimento da arma do heroi. */
export function pedidoProtecaoInimigo(modelo: Adversario, ferimento: number) {
  return { dadosSucesso: modelo.armadura, numeroAlvo: ferimento, adversario: true }
}

/** Teste de PROTECAO do heroi contra o Ferimento da arma do inimigo. */
export function pedidoProtecaoHeroi(heroi: Personagem, ferimento: number) {
  const cond = condicoes(heroi)
  return {
    dadosSucesso: protecao(heroi),
    numeroAlvo: ferimento,
    exausto: cond.exausto,
    arrasado: cond.arrasado,
  }
}

/** O que a rolagem do inimigo significa para o heroi atingido. */
export function desfechoAtaqueInimigo(jogada: Jogada, dano: number, atributo: number) {
  const f = jogada.facanha.escolhido
  const face = f.tipo === 'olho' ? FACE_OLHO : f.tipo === 'runa' ? FACE_RUNA : f.valor
  return {
    acertou: jogada.sucesso,
    perfurante: jogada.sucesso && (face === 10 || face === FACE_OLHO),
    dano: jogada.sucesso ? dano : 0,
    golpePesado: atributo,
    icones: jogada.sucesso ? jogada.icones : 0,
  }
}

/** Ferir um heroi: o segundo ferimento o deixa Morrendo (p. 102). */
export function ferirHeroi(p: Personagem): { personagem: Personagem; morrendo: boolean } {
  if (p.ferido) {
    return {
      personagem: { ...p, ferimento: p.ferimento ? `${p.ferimento} · MORRENDO` : 'MORRENDO' },
      morrendo: true,
    }
  }
  return { personagem: { ...p, ferido: true }, morrendo: false }
}
