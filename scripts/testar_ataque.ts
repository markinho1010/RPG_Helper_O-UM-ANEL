/**
 * Verificacao do ataque guiado.
 * Rode com:  npm run testar-ataque
 */
import bestiario from '../src/catalogo/adversarios.json'
import { criarPersonagem } from '../src/nucleo/personagem.ts'
import { itemDeArma, armaDoCatalogo } from '../src/nucleo/regras.ts'
import {
  desfechoAtaqueHeroi, desfechoAtaqueInimigo, feriInimigo, ferirHeroi,
  pedidoDeAtaque, pedidoProtecaoHeroi, pedidoProtecaoInimigo,
} from '../src/nucleo/ataqueGuiado.ts'
import { porEmCampo } from '../src/nucleo/combate.ts'
import type { Adversario } from '../src/nucleo/tipos.ts'
import type { Jogada } from '../src/nucleo/dados.ts'
import { lerJogada } from '../src/nucleo/dados.ts'

let falhas = 0
function conferir(nome: string, ok: boolean, detalhe = '') {
  if (ok) console.log(`  ok    ${nome}`)
  else { falhas++; console.log(`  FALHA ${nome} ${detalhe}`) }
}

const ADV = bestiario.adversarios as unknown as Adversario[]
const orc = ADV.find((a) => a.nome === 'Soldado Orc')!
const base = criarPersonagem('bardeses', 'Ragnar Odinson')
const ragnar = {
  ...base,
  atributos: { forca: 5, coracao: 6, astucia: 3 },
  proficiencias: { ...base.proficiencias, machados: { nivel: 1, favorecida: false } },
  postura: 'vanguarda' as const,
  armadura: 'colete-de-couro',
}
const machado = itemDeArma(armaDoCatalogo('machado')!, false, 'm1')

console.log('\nO que pedir ao jogador')
{
  const p = pedidoDeAtaque(ragnar, machado, orc)
  conferir('Machados 1 + Vanguarda = 2 dados', p.dadosSucesso === 2, String(p.dadosSucesso))
  conferir('NA = 20 − FORÇA 5 + Bloqueio 1 = 16', p.numeroAlvo === 16, String(p.numeroAlvo))
  conferir('dano e ferimento da arma', p.dano === 5 && p.ferimento === 18)
  conferir('a frase cita os números', p.frase.includes('2 Dado') && p.frase.includes('16'))
}

console.log('\nDesfecho do ataque do herói')
{
  const erro = desfechoAtaqueHeroi(ragnar, machado, false, 10, 2)
  conferir('errar não causa dano', erro.dano === 0 && !erro.perfurante && erro.icones === 0)
  const comum = desfechoAtaqueHeroi(ragnar, machado, true, 7, 1)
  conferir('acerto comum tira o Dano', comum.dano === 5 && !comum.perfurante)
  conferir('Golpe Pesado = FORÇA (uma mão)', comum.golpePesado === 5)
  conferir('10 perfura', desfechoAtaqueHeroi(ragnar, machado, true, 10, 0).perfurante)
  conferir('Runa perfura', desfechoAtaqueHeroi(ragnar, machado, true, 12, 0).perfurante)
  conferir('Olho não perfura para herói', !desfechoAtaqueHeroi(ragnar, machado, true, 11, 0).perfurante)
  const longa = { ...itemDeArma(armaDoCatalogo('espada-longa')!, true, 'e1') }
  conferir('duas mãos: Golpe Pesado +1', desfechoAtaqueHeroi(ragnar, longa, true, 5, 1).golpePesado === 6)
}

console.log('\nFerir o inimigo')
{
  const [o] = porEmCampo(orc, 1, [])
  const a = feriInimigo(o, orc, 5)
  conferir('perde Resistência', a.resistenciaAtual === 7 && !a.abatido)
  const b = feriInimigo(a, orc, 0, true)
  conferir('um ferimento mata Poder 1', b.abatido && b.ferimentos === 1)
  const c = feriInimigo(o, orc, 99)
  conferir('Resistência 0 tira de combate', c.abatido && c.resistenciaAtual === 0)
  const chefe = ADV.find((x) => x.poder >= 2)!
  const [k] = porEmCampo(chefe, 1, [])
  conferir('Poder 2 aguenta um ferimento', !feriInimigo(k, chefe, 0, true).abatido)
  const pr = pedidoProtecaoInimigo(orc, 18)
  conferir('Proteção do orc: Armadura contra o Ferimento', pr.dadosSucesso === 2 && pr.numeroAlvo === 18 && pr.adversario)
}

console.log('\nAtaque do inimigo')
{
  const jogada = (face: { tipo: 'numero'; valor: number } | { tipo: 'olho' } | { tipo: 'runa' }, sucesso: boolean, icones = 0) =>
    ({ facanha: { rolados: [face], escolhido: face, valor: 0 }, sucesso, icones } as unknown as Jogada)
  conferir('Olho acerta e perfura', desfechoAtaqueInimigo(jogada({ tipo: 'olho' }, true), 3, 3).perfurante)
  conferir('10 perfura', desfechoAtaqueInimigo(jogada({ tipo: 'numero', valor: 10 }, true), 3, 3).perfurante)
  conferir('Runa não perfura para inimigo', !desfechoAtaqueInimigo(jogada({ tipo: 'runa' }, true), 3, 3).perfurante)
  const d = desfechoAtaqueInimigo(jogada({ tipo: 'numero', valor: 5 }, true, 2), 3, 3)
  conferir('Golpe Pesado do inimigo = Atributo', d.golpePesado === 3 && d.icones === 2 && d.dano === 3)
  conferir('erro não fere', desfechoAtaqueInimigo(jogada({ tipo: 'numero', valor: 10 }, false), 3, 3).dano === 0)
  const p = pedidoProtecaoHeroi(ragnar, 16)
  conferir('Proteção do herói: dados da armadura contra o Ferimento', p.dadosSucesso === 2 && p.numeroAlvo === 16)
  const f1 = ferirHeroi(ragnar)
  conferir('primeiro ferimento: Ferido', f1.personagem.ferido && !f1.morrendo)
  conferir('segundo ferimento: Morrendo', ferirHeroi(f1.personagem).morrendo)
}

console.log('\nDados digitados')
{
  const j = lerJogada({ numeroAlvo: 16, dadosSucesso: 2 }, { facanha: [7], sucesso: [6, 4] })
  conferir('soma d12 + d6', j.total === 17 && j.sucesso && j.icones === 1)
  conferir('não anima', j.informada === true)
  const runa = lerJogada({ numeroAlvo: 30, dadosSucesso: 1 }, { facanha: [12], sucesso: [1] })
  conferir('Runa acerta o herói', runa.sucesso)
  const olhoOrc = lerJogada({ numeroAlvo: 30, dadosSucesso: 1, adversario: true }, { facanha: [11], sucesso: [1] })
  conferir('Olho acerta o inimigo', olhoOrc.sucesso)
  const exausto = lerJogada({ numeroAlvo: 10, dadosSucesso: 2, exausto: true }, { facanha: [5], sucesso: [3, 4] })
  conferir('Exausto zera o 3', exausto.total === 9 && !exausto.sucesso)
  const fav = lerJogada({ numeroAlvo: 10, dadosSucesso: 0, favorecida: true }, { facanha: [2, 9], sucesso: [] })
  conferir('Favorecida fica o melhor d12', fav.total === 9)
  const arr = lerJogada({ numeroAlvo: 1, dadosSucesso: 1, arrasado: true }, { facanha: [11], sucesso: [6] })
  conferir('Arrasado: Olho falha', !arr.sucesso)
}

console.log(falhas ? `\n${falhas} verificação(ões) falharam.` : '\nO ataque guiado confere.')
if (falhas) process.exit(1)
