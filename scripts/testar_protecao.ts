/**
 * Verificacao das regras de equipamento defensivo (p. 48, 99 e 100).
 * Rode com:  npm run testar-protecao
 */
import {
  ARMADURAS,
  ELMO,
  ESCUDOS,
  bloqueio,
  cargaEquipamento,
  cargaProtecao,
  cargaTotal,
  estaExausto,
  protecao,
  requisitoNaoAtendido,
} from '../src/nucleo/regras.ts'
import { criarPersonagem } from '../src/nucleo/personagem.ts'
import type { Personagem } from '../src/nucleo/tipos.ts'

let falhas = 0

function conferir(nome: string, condicao: boolean, detalhe = '') {
  if (condicao) {
    console.log(`  ok    ${nome}`)
  } else {
    falhas++
    console.log(`  FALHA ${nome} ${detalhe}`)
  }
}

const heroi = (mudancas: Partial<Personagem> = {}, cultura = 'bardeses'): Personagem => ({
  ...criarPersonagem(cultura, 'Teste'),
  ...mudancas,
})

console.log('\nTabela de armaduras (p. 100)')
{
  const esperado = [
    ['camisa-de-couro', 1, 3],
    ['colete-de-couro', 2, 6],
    ['camisa-de-malha', 3, 9],
    ['cota-de-malha', 4, 12],
  ] as const
  for (const [id, prot, carga] of esperado) {
    const a = ARMADURAS.find((x) => x.id === id)!
    conferir(
      `${a.nome}: ${prot}d, carga ${carga}`,
      a.protecao === prot && a.carga === carga,
      `obtido ${a.protecao}d/${a.carga}`,
    )
  }
  conferir('Elmo: +1d, carga 4', ELMO.protecao === 1 && ELMO.carga === 4)
}

console.log('\nTabela de escudos (p. 100)')
{
  const esperado = [
    ['broquel', 1, 2],
    ['escudo', 2, 4],
    ['escudo-grande', 3, 6],
  ] as const
  for (const [id, bloq, carga] of esperado) {
    const s = ESCUDOS.find((x) => x.id === id)!
    conferir(
      `${s.nome}: +${bloq} Bloqueio, carga ${carga}`,
      s.bloqueio === bloq && s.carga === carga,
      `obtido +${s.bloqueio}/${s.carga}`,
    )
  }
}

console.log('\nProteção = armadura + elmo')
{
  conferir('sem nada: 0d', protecao(heroi()) === 0)
  conferir(
    'Cota de Malha: 4d',
    protecao(heroi({ armadura: 'cota-de-malha' })) === 4,
  )
  conferir(
    'Cota de Malha + elmo: 5d',
    protecao(heroi({ armadura: 'cota-de-malha', elmo: true })) === 5,
  )
  conferir('só elmo: 1d', protecao(heroi({ elmo: true })) === 1)
}

console.log('\nBloqueio recebe o escudo')
{
  const base = heroi()
  const comEscudo = heroi({ escudo: 'escudo-grande' })
  conferir(
    'Escudo Grande soma +3 ao Bloqueio base',
    bloqueio(comEscudo) === bloqueio(base) + 3,
    `${bloqueio(comEscudo)} vs ${bloqueio(base)}`,
  )
  conferir('sem escudo, Bloqueio é o base', bloqueio(base) === base.bloqueioBase)
}

console.log('\nCarga do equipamento defensivo')
{
  const completo = heroi({ armadura: 'cota-de-malha', elmo: true, escudo: 'escudo-grande' })
  conferir('Cota 12 + elmo 4 + escudo 6 = 22', cargaProtecao(completo) === 22, `obtido ${cargaProtecao(completo)}`)

  // O bug que motivou a mudanca: a carga defensiva precisa chegar na Carga total.
  conferir(
    'a Carga defensiva entra em cargaEquipamento',
    cargaEquipamento(completo) === 22,
    `obtido ${cargaEquipamento(completo)}`,
  )

  const comItens = heroi({
    armadura: 'camisa-de-couro',
    equipamentoGuerra: [
      { id: 'a', nome: 'Espada', dano: 4, ferimento: 16, carga: 2, proficiencia: 'espadas' },
    ],
    equipamentoViagem: [{ nome: 'Corda', carga: 1 }],
  })
  conferir(
    'soma armadura 3 + arma 2 + viagem 1 = 6',
    cargaEquipamento(comItens) === 6,
    `obtido ${cargaEquipamento(comItens)}`,
  )

  const comFadiga = heroi({ armadura: 'cota-de-malha', fadiga: 3 })
  conferir('a Fadiga soma à Carga total', cargaTotal(comFadiga) === 15, `obtido ${cargaTotal(comFadiga)}`)
}

console.log('\nBênção Formidável dos anões (p. 32)')
{
  const anao = heroi({ armadura: 'cota-de-malha', elmo: true, escudo: 'escudo-grande' }, 'anoes')
  // Armadura 12 -> 6, elmo 4 -> 2, escudo 6 fica inteiro.
  conferir('metade da armadura e do elmo, escudo inteiro: 6+2+6=14', cargaProtecao(anao) === 14, `obtido ${cargaProtecao(anao)}`)

  const anaoImpar = heroi({ armadura: 'camisa-de-malha' }, 'anoes')
  conferir('arredonda para cima: carga 9 vira 5', cargaProtecao(anaoImpar) === 5, `obtido ${cargaProtecao(anaoImpar)}`)

  const humano = heroi({ armadura: 'cota-de-malha', elmo: true, escudo: 'escudo-grande' }, 'bardeses')
  conferir('a bênção não vale para outras Culturas', cargaProtecao(humano) === 22)
}

console.log('\nExausto passa a considerar a armadura')
{
  // Bardes com FORCA 5: Resistencia maxima 25.
  const semArmadura = heroi()
  conferir('descansado e sem armadura não está Exausto', !estaExausto(semArmadura))

  const pesado = heroi({ armadura: 'cota-de-malha', elmo: true, escudo: 'escudo-grande' })
  conferir(
    'com 22 de Carga, cair a 22 de Resistência deixa Exausto',
    estaExausto({ ...pesado, resistenciaAtual: 22 }),
  )
  conferir(
    'com 23 de Resistência ainda não está Exausto',
    !estaExausto({ ...pesado, resistenciaAtual: 23 }),
  )
  conferir(
    'antes da correção isso passava batido (Carga seria 0)',
    cargaTotal(pesado) === 22 && cargaTotal({ ...pesado, armadura: null, elmo: false, escudo: null }) === 0,
  )
}

console.log('\nRequisitos de Padrão de Vida (p. 100)')
{
  const malha = ARMADURAS.find((a) => a.id === 'camisa-de-malha')!
  const cota = ARMADURAS.find((a) => a.id === 'cota-de-malha')!
  const couro = ARMADURAS.find((a) => a.id === 'camisa-de-couro')!

  conferir('Frugal não alcança a Camisa de Malha', requisitoNaoAtendido(heroi({ padraoVida: 'frugal' }), malha) !== null)
  conferir('Comum alcança a Camisa de Malha', requisitoNaoAtendido(heroi({ padraoVida: 'comum' }), malha) === null)
  conferir('Comum não alcança a Cota de Malha', requisitoNaoAtendido(heroi({ padraoVida: 'comum' }), cota) !== null)
  conferir('Próspero alcança a Cota de Malha', requisitoNaoAtendido(heroi({ padraoVida: 'prospero' }), cota) === null)
  conferir('Rico alcança tudo', requisitoNaoAtendido(heroi({ padraoVida: 'rico' }), cota) === null)
  conferir('couro não pede padrão nenhum', requisitoNaoAtendido(heroi({ padraoVida: 'pobre' }), couro) === null)
}

console.log(
  falhas === 0 ? '\nTodas as regras de proteção conferem.\n' : `\n${falhas} verificação(ões) falharam.\n`,
)
process.exit(falhas === 0 ? 0 : 1)
