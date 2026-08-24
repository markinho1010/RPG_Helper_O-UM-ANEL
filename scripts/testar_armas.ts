/**
 * Verificacao da tabela de armas e das regras de ataque (p. 67, 98 e 100).
 * Rode com:  npm run testar-armas
 */
import {
  ARMAS,
  DANOS_ESPECIAIS,
  armaDoCatalogo,
  armaProibida,
  cargaEquipamento,
  dadosDeAtaque,
  danosEspeciaisDe,
  ehDuasMaos,
  ferimentoDaArma,
  itemDeArma,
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

const pegar = (id: string) => armaDoCatalogo(id)!
const item = (id: string, duasMaos = false) => itemDeArma(pegar(id), duasMaos, 'x')

console.log('\nTabela de armas (p. 100)')
{
  const esperado: [string, number, number | null, number, string][] = [
    ['desarmado', 1, null, 0, 'briga'],
    ['adaga', 2, 14, 0, 'briga'],
    ['cassetete', 3, 12, 0, 'briga'],
    ['tacape', 4, 14, 1, 'briga'],
    ['espada-curta', 3, 16, 1, 'espadas'],
    ['espada', 4, 16, 2, 'espadas'],
    ['espada-longa', 5, 16, 3, 'espadas'],
    ['lanca-curta', 3, 14, 2, 'lancas'],
    ['lanca', 4, 14, 3, 'lancas'],
    ['lanca-longa', 5, 16, 4, 'lancas'],
    ['machado', 5, 18, 2, 'machados'],
    ['machado-de-haste-longa', 6, 18, 3, 'machados'],
    ['machado-grande', 7, 20, 4, 'machados'],
    ['picareta', 7, 18, 3, 'machados'],
    ['arco', 3, 14, 2, 'arcos'],
    ['arco-grande', 4, 16, 4, 'arcos'],
  ]
  conferir(`a tabela tem as ${esperado.length} armas do livro`, ARMAS.length === esperado.length, `tem ${ARMAS.length}`)
  for (const [id, dano, ferimento, carga, prof] of esperado) {
    const a = pegar(id)
    conferir(
      `${a.nome}: ${dano}/${ferimento ?? '—'}, carga ${carga}, ${prof}`,
      a.dano === dano && a.ferimento === ferimento && a.carga === carga && a.proficiencia === prof,
      `obtido ${a.dano}/${a.ferimento}, carga ${a.carga}, ${a.proficiencia}`,
    )
  }
}

console.log('\nArmas versáteis: o Ferimento muda com as duas mãos')
{
  conferir('Espada Longa: 16 com uma mão, 18 com duas', ferimentoDaArma(pegar('espada-longa'), false) === 16 && ferimentoDaArma(pegar('espada-longa'), true) === 18)
  conferir('Lança: 14 com uma mão, 16 com duas', ferimentoDaArma(pegar('lanca'), false) === 14 && ferimentoDaArma(pegar('lanca'), true) === 16)
  conferir('Machado de Haste Longa: 18 e 20', ferimentoDaArma(pegar('machado-de-haste-longa'), false) === 18 && ferimentoDaArma(pegar('machado-de-haste-longa'), true) === 20)
  conferir('Espada comum não muda com duas mãos', ferimentoDaArma(pegar('espada'), true) === 16)
  conferir('o item guarda o Ferimento já resolvido', item('espada-longa', true).ferimento === 18)

  conferir('Machado Grande é sempre de duas mãos', ehDuasMaos(item('machado-grande')))
  conferir('Espada Longa só conta como duas mãos se empunhada assim', !ehDuasMaos(item('espada-longa', false)) && ehDuasMaos(item('espada-longa', true)))
}

console.log('\nDados de ataque')
{
  const guerreiro = heroi()
  guerreiro.proficiencias.espadas = { nivel: 3, favorecida: false }
  guerreiro.proficiencias.arcos = { nivel: 2, favorecida: false }
  conferir('arma normal usa a Proficiência dela', dadosDeAtaque(guerreiro, item('espada')).dados === 3)
  // Briga: maior Proficiencia, menos 1d (p. 67).
  conferir('Briga usa a maior Proficiência menos 1d', dadosDeAtaque(guerreiro, item('adaga')).dados === 2, `obtido ${dadosDeAtaque(guerreiro, item('adaga')).dados}`)

  const inabil = heroi()
  for (const k of ['machados', 'arcos', 'lancas', 'espadas'] as const) {
    inabil.proficiencias[k] = { nivel: 0, favorecida: false }
  }
  conferir('Briga nunca cai abaixo de zero dados', dadosDeAtaque(inabil, item('desarmado')).dados === 0)

  const favorecido = heroi()
  favorecido.proficiencias.lancas = { nivel: 2, favorecida: true }
  conferir('Proficiência Favorecida deixa o ataque Favorecido', dadosDeAtaque(favorecido, item('lanca')).favorecida)
}

console.log('\nDanos Especiais por arma (p. 98)')
{
  const h = heroi()
  h.atributos.forca = 5

  const comEspada = danosEspeciaisDe(h, item('espada'))
  conferir('Golpe Pesado vale para qualquer arma', comEspada.some((d) => d.nome === 'Golpe Pesado'))
  conferir('Golpe Pesado usa a FORÇA do herói', comEspada.find((d) => d.nome === 'Golpe Pesado')!.texto.includes('de 5'))

  const comMachadoGrande = danosEspeciaisDe(h, item('machado-grande'))
  conferir('arma de duas mãos soma +1 ao Golpe Pesado', comMachadoGrande.find((d) => d.nome === 'Golpe Pesado')!.texto.includes('de 6'))

  conferir('Defender com Espadas vale +2', comEspada.find((d) => d.nome === 'Defender')!.texto.includes('+2'))
  conferir('Defender com Lanças vale +3', danosEspeciaisDe(h, item('lanca')).find((d) => d.nome === 'Defender')!.texto.includes('+3'))
  conferir('Defender com Machados vale +1', danosEspeciaisDe(h, item('machado')).find((d) => d.nome === 'Defender')!.texto.includes('+1'))
  conferir('arma à distância não tem Defender', !danosEspeciaisDe(h, item('arco')).some((d) => d.nome === 'Defender'))

  conferir('Perfurar com Espadas vale +1', comEspada.find((d) => d.nome === 'Perfurar')!.texto.includes('+1'))
  conferir('Perfurar com Arcos vale +2', danosEspeciaisDe(h, item('arco')).find((d) => d.nome === 'Perfurar')!.texto.includes('+2'))
  conferir('Perfurar com Lanças vale +3', danosEspeciaisDe(h, item('lanca')).find((d) => d.nome === 'Perfurar')!.texto.includes('+3'))
  conferir('Machados não têm Perfurar', !danosEspeciaisDe(h, item('machado')).some((d) => d.nome === 'Perfurar'))

  conferir('sem escudo não há Pancada de Escudo', !comEspada.some((d) => d.nome === 'Pancada de Escudo'))
  const comEscudo = heroi({ escudo: 'escudo' })
  conferir('com escudo aparece a Pancada de Escudo', danosEspeciaisDe(comEscudo, item('espada')).some((d) => d.nome === 'Pancada de Escudo'))
}

console.log('\nRestrições culturais')
{
  const anao = heroi({}, 'anoes')
  conferir('anões não usam Arco Grande (Naugrim)', armaProibida(anao, 'arco-grande') !== null)
  conferir('anões não usam Lança Longa', armaProibida(anao, 'lanca-longa') !== null)
  conferir('anões usam Machado normalmente', armaProibida(anao, 'machado') === null)

  const hobbit = heroi({}, 'hobbits')
  conferir('hobbits usam Espada Curta (Pequeninos)', armaProibida(hobbit, 'espada-curta') === null)
  conferir('hobbits não usam Espada Longa', armaProibida(hobbit, 'espada-longa') !== null)
  conferir('hobbits não usam Machado Grande', armaProibida(hobbit, 'machado-grande') !== null)

  const bardes = heroi({}, 'bardeses')
  conferir('culturas sem restrição usam tudo', ARMAS.every((a) => armaProibida(bardes, a.id) === null))
}

console.log('\nA Carga da arma continua entrando na conta')
{
  const h = heroi({ armadura: 'camisa-de-couro' })
  h.equipamentoGuerra = [item('machado-grande'), item('adaga')]
  // couro 3 + machado grande 4 + adaga 0
  conferir('armadura 3 + machado grande 4 + adaga 0 = 7', cargaEquipamento(h) === 7, `obtido ${cargaEquipamento(h)}`)
}

console.log('\nA tabela de Danos Especiais (p. 99)')
{
  conferir('há 4 Danos Especiais', DANOS_ESPECIAIS.length === 4)
  conferir(
    'na ordem do livro',
    DANOS_ESPECIAIS.map((d) => d.nome).join(', ') ===
      'Golpe Pesado, Defender, Perfurar, Pancada de Escudo',
    DANOS_ESPECIAIS.map((d) => d.nome).join(', '),
  )
  conferir('todos dizem com que armas valem', DANOS_ESPECIAIS.every((d) => d.armas.length > 5))
  conferir('e o que fazem', DANOS_ESPECIAIS.every((d) => d.texto.length > 40))

  const dano = (nome: string) => DANOS_ESPECIAIS.find((d) => d.nome === nome)!

  // Os dois que mudam de valor conforme a Proficiencia, conferidos um a um.
  const defender = dano('Defender').porProficiencia!
  conferir('Defender: Machados +1', defender.machados === 1)
  conferir('Defender: Briga +1', defender.briga === 1)
  conferir('Defender: Espadas +2', defender.espadas === 2)
  conferir('Defender: Lanças +3', defender.lancas === 3)
  conferir('e Defender não vale para Arcos', !('arcos' in defender))

  const perfurar = dano('Perfurar').porProficiencia!
  conferir('Perfurar: Espadas +1', perfurar.espadas === 1)
  conferir('Perfurar: Arcos +2', perfurar.arcos === 2)
  conferir('Perfurar: Lanças +3', perfurar.lancas === 3)
  conferir('e Perfurar não vale para Machados', !('machados' in perfurar))

  // Os outros dois nao dependem da arma, entao nao podem ter tabela.
  conferir('Golpe Pesado não varia por Proficiência', dano('Golpe Pesado').porProficiencia === null)
  conferir('Pancada de Escudo também não', dano('Pancada de Escudo').porProficiencia === null)

  conferir(
    'Golpe Pesado é o único que vale para qualquer arma',
    dano('Golpe Pesado').armas.includes('qualquer arma'),
  )
  conferir(
    'Perfurar avisa que runa e Olho não são afetados',
    dano('Perfurar').texto.includes('runa') && dano('Perfurar').texto.includes('Olho'),
  )
  conferir(
    'Pancada de Escudo traz a condição da FORÇA',
    dano('Pancada de Escudo').texto.includes('FORÇA'),
  )
}

console.log(falhas === 0 ? '\nTodas as regras de arma conferem.\n' : `\n${falhas} verificação(ões) falharam.\n`)
process.exit(falhas === 0 ? 0 : 1)
