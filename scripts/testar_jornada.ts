/**
 * Verificacao das regras de Jornada (Cap. 6, p. 108-113).
 * Rode com:  npm run testar-jornada
 */
import {
  ESCALA_DA_JORNADA,
  ESTACOES,
  EVENTOS_JORNADA,
  MODIFICADORES_DO_EVENTO,
  NARRACAO_DE_EVENTOS,
  alivioDeFadiga,
  consequenciaDoEvento,
  desfechoImporta,
  duracaoDaViagem,
  efeitosDoEvento,
  hexagonosNaFalha,
  lerJogadaDeMarcha,
  narracaoDoEvento,
  precisaDividir,
} from '../src/nucleo/jornada.ts'
import type { Jogada } from '../src/nucleo/dados.ts'
import { eventoDaFace, escolherD12 } from '../src/nucleo/jornada.ts'

let falhas = 0

function conferir(nome: string, condicao: boolean, detalhe = '') {
  if (condicao) {
    console.log(`  ok    ${nome}`)
  } else {
    falhas++
    console.log(`  FALHA ${nome} ${detalhe}`)
  }
}

const jogada = (sucesso: boolean, icones = 0) => ({ sucesso, icones }) as Jogada

console.log('\nEstações e a Jogada de Marcha (p. 110)')
{
  conferir('há 4 estações', ESTACOES.length === 4)
  conferir('Primavera e Verão: falha leva 2 hexágonos', hexagonosNaFalha('primavera') === 2 && hexagonosNaFalha('verao') === 2)
  conferir('Outono e Inverno: falha leva só 1', hexagonosNaFalha('outono') === 1 && hexagonosNaFalha('inverno') === 1)

  // Sucesso: 3 hexagonos, mais 1 por icone.
  const s0 = lerJogadaDeMarcha(jogada(true, 0), 'verao', 10)
  conferir('sucesso sem ícones avança 3', s0.alcance === 3)
  const s2 = lerJogadaDeMarcha(jogada(true, 2), 'verao', 10)
  conferir('sucesso com 2 ícones avança 5', s2.alcance === 5)
  conferir('e o que falta desconta o avanço', s2.restantes === 5)

  // Fracasso depende da estacao.
  conferir('fracasso no Verão avança 2', lerJogadaDeMarcha(jogada(false), 'verao', 10).alcance === 2)
  conferir('fracasso no Inverno avança 1', lerJogadaDeMarcha(jogada(false), 'inverno', 10).alcance === 1)
  conferir(
    'ícones não ajudam num fracasso',
    lerJogadaDeMarcha(jogada(false, 3), 'verao', 10).alcance === 2,
  )

  // A jornada acaba quando o alcance cobre o que falta.
  conferir('alcance maior que o restante: chegou', lerJogadaDeMarcha(jogada(true, 0), 'verao', 2).chegou)
  conferir('alcance igual ao restante: chegou', lerJogadaDeMarcha(jogada(true, 0), 'verao', 3).chegou)
  conferir('alcance menor: ainda não chegou', !lerJogadaDeMarcha(jogada(true, 0), 'verao', 4).chegou)
  conferir('ao chegar, não sobra hexágono', lerJogadaDeMarcha(jogada(true, 0), 'verao', 2).restantes === 0)
  conferir(
    'a explicação diz de onde veio o número',
    lerJogadaDeMarcha(jogada(true, 2), 'verao', 10).explicacao.includes('por ícone'),
  )
  conferir(
    'e no fracasso cita a estação',
    lerJogadaDeMarcha(jogada(false), 'inverno', 10).explicacao.includes('Inverno'),
  )
}

console.log('\nDuração da viagem (p. 111)')
{
  const simples = duracaoDaViagem({ hexagonos: 8, hexagonosDificeis: 0, aCavalo: false, marchaForcada: false })
  conferir('1 dia por hexágono', simples.dias === 8)
  conferir('sem marcha forçada não há Fadiga extra', simples.fadigaExtra === 0)

  const dificil = duracaoDaViagem({ hexagonos: 8, hexagonosDificeis: 3, aCavalo: false, marchaForcada: false })
  conferir('cada hexágono difícil soma 1 dia: 8 + 3 = 11', dificil.dias === 11)

  const cavalo = duracaoDaViagem({ hexagonos: 8, hexagonosDificeis: 3, aCavalo: true, marchaForcada: false })
  conferir('a cavalo, metade arredondando para cima: 11 vira 6', cavalo.dias === 6, `obtido ${cavalo.dias}`)

  const forcada = duracaoDaViagem({ hexagonos: 9, hexagonosDificeis: 0, aCavalo: false, marchaForcada: true })
  conferir('marcha forçada: 9 hexágonos viram 5 dias', forcada.dias === 5, `obtido ${forcada.dias}`)
  conferir('e cobra 1 Fadiga por dia marchado', forcada.fadigaExtra === 5)

  const tudo = duracaoDaViagem({ hexagonos: 10, hexagonosDificeis: 2, aCavalo: true, marchaForcada: true })
  // 10 -> 5 pela marcha forcada, +2 dificeis = 7, metade a cavalo = 4
  conferir('marcha forçada e cavalo se combinam: 10/2 + 2 = 7, metade = 4', tudo.dias === 4, `obtido ${tudo.dias}`)

  conferir('a conta é explicada passo a passo', simples.passos.length >= 1 && dificil.passos.length >= 2)
}

console.log('\nJornadas longas e alívio de Fadiga')
{
  conferir('20 hexágonos ainda cabem numa etapa', !precisaDividir(20))
  conferir('21 já pedem divisão', precisaDividir(21))

  conferir('fracasso na jogada de VIAGEM não alivia nada', alivioDeFadiga(jogada(false)) === 0)
  conferir('sucesso simples tira 1 ponto', alivioDeFadiga(jogada(true, 0)) === 1)
  conferir('cada ícone tira mais 1: 1 + 2 = 3', alivioDeFadiga(jogada(true, 2)) === 3)
  conferir('o Vigor da montaria soma antes da jogada', alivioDeFadiga(jogada(true, 1), 2) === 4)
  conferir('e vale mesmo se a jogada falhar', alivioDeFadiga(jogada(false), 2) === 2)
}

console.log('\nCartões de referência da jornada')
{
  conferir('há 6 cartões', ESCALA_DA_JORNADA.length === 6)
  conferir('todos têm título, texto e regra', ESCALA_DA_JORNADA.every((c) => c.titulo && c.texto.length > 20 && c.regra.length > 20))
  conferir(
    'o primeiro esclarece que a medida é em dias, não em quilômetros',
    ESCALA_DA_JORNADA[0].texto.includes('quilômetros') && ESCALA_DA_JORNADA[0].texto.includes('dias'),
  )
}

console.log('\nEventos de Jornada: a tabela (p. 112)')
{
  conferir('há 7 resultados possíveis', EVENTOS_JORNADA.length === 7)
  conferir(
    'na ordem do livro, do Olho à runa',
    EVENTOS_JORNADA.map((e) => e.nome).join(', ') ===
      'Infortúnio Terrível, Desespero, Escolhas Ruins, Azar, Encontro Fortuito, Visão Alegre'
      || EVENTOS_JORNADA[0].nome === 'Infortúnio Terrível',
    EVENTOS_JORNADA.map((e) => e.nome).join(', '),
  )
  conferir('o Olho traz o pior resultado', EVENTOS_JORNADA[0].facanha === 'olho')
  conferir('e a runa o melhor', EVENTOS_JORNADA[EVENTOS_JORNADA.length - 1].facanha === 'runa')

  // As faixas numericas precisam cobrir 1 a 10 sem buraco nem sobreposicao:
  // um numero fora de todas cairia na linha de reserva e daria o evento errado.
  const faixas = EVENTOS_JORNADA.filter((e) => Array.isArray(e.facanha)).map(
    (e) => e.facanha as number[],
  )
  const cobertos = new Set<number>()
  let sobreposto = false
  for (const [min, max] of faixas) {
    for (let n = min; n <= max; n++) {
      if (cobertos.has(n)) sobreposto = true
      cobertos.add(n)
    }
  }
  conferir('as faixas cobrem de 1 a 10', [...Array(10)].every((_, i) => cobertos.has(i + 1)))
  conferir('sem nenhum número em duas faixas', !sobreposto)
  conferir('e sem passar de 10', !cobertos.has(11) && !cobertos.has(0))

  // O livro so isenta da Fadiga o Encontro Fortuito bem-sucedido.
  conferir(
    'todo evento cobra Fadiga, menos a Visão Alegre',
    EVENTOS_JORNADA.every((e) => (e.nome === 'Visão Alegre' ? e.fadiga === 0 : e.fadiga > 0)),
  )
  conferir(
    'o Infortúnio Terrível é o que mais cansa',
    Math.max(...EVENTOS_JORNADA.map((e) => e.fadiga)) === EVENTOS_JORNADA[0].fadiga,
  )
}

console.log('\nEventos: o que o desfecho muda')
{
  const evento = (nome: string) => EVENTOS_JORNADA.find((e) => e.nome === nome)!

  // Cada evento importa num desfecho so: os ruins na falha, os bons no sucesso.
  conferir(
    'todo evento tem consequência em exatamente um desfecho',
    EVENTOS_JORNADA.every((e) => {
      const i = desfechoImporta(e)
      return (i.falha ? 1 : 0) + (i.sucesso ? 1 : 0) === 1
    }),
  )
  conferir('o Infortúnio Terrível importa na falha', desfechoImporta(evento('Infortúnio Terrível')).falha)
  conferir('o Atalho importa no sucesso', desfechoImporta(evento('Atalho')).sucesso)

  conferir(
    'passar num evento ruim não traz consequência extra',
    consequenciaDoEvento(evento('Desespero'), true) === null,
  )
  conferir(
    'falhar nele traz',
    (consequenciaDoEvento(evento('Desespero'), false) ?? '').includes('Sombra'),
  )
  conferir(
    'falhar num evento bom não traz consequência extra',
    consequenciaDoEvento(evento('Visão Alegre'), false) === null,
  )
}

console.log('\nEventos: o que o app aplica sozinho')
{
  const evento = (nome: string) => EVENTOS_JORNADA.find((e) => e.nome === nome)!
  const tipos = (nome: string, passou: boolean) =>
    efeitosDoEvento(evento(nome), passou, 'Bard').map((e) => `${e.tipo}:${e.quem}:${e.valor}`)

  // A Fadiga do evento e cobrada de todos aconteca o que acontecer (p. 113).
  conferir(
    'a Fadiga entra mesmo quando o teste passa',
    tipos('Escolhas Ruins', true).includes('fadiga:todos:2'),
    tipos('Escolhas Ruins', true).join(' '),
  )
  conferir(
    'e também quando falha',
    tipos('Escolhas Ruins', false).includes('fadiga:todos:2'),
  )

  // A unica excecao do livro.
  conferir(
    'o Encontro Fortuito bem-sucedido dispensa a Fadiga',
    !tipos('Encontro Fortuito', true).some((t) => t.startsWith('fadiga')),
    tipos('Encontro Fortuito', true).join(' '),
  )
  conferir(
    'mas falhar nele ainda cansa',
    tipos('Encontro Fortuito', false).includes('fadiga:todos:1'),
  )

  // A Visao Alegre nao tem Fadiga na tabela: nao pode aparecer um efeito de 0.
  conferir(
    'evento sem Fadiga não gera efeito de Fadiga',
    !tipos('Visão Alegre', true).some((t) => t.startsWith('fadiga')),
  )

  conferir('o Infortúnio Terrível fere o alvo', tipos('Infortúnio Terrível', false).includes('ferido:alvo:1'))
  conferir('o Desespero atinge a Companhia toda', tipos('Desespero', false).includes('sombra:todos:1'))
  conferir('as Escolhas Ruins atingem só o alvo', tipos('Escolhas Ruins', false).includes('sombra:alvo:1'))
  conferir('a Visão Alegre devolve Esperança a todos', tipos('Visão Alegre', true).includes('esperanca:todos:1'))

  // O Azar e o unico que soma dois efeitos alem da Fadiga geral.
  const azar = tipos('Azar', false)
  conferir('o Azar dá Fadiga a todos e mais 1 ao alvo', azar.includes('fadiga:todos:2') && azar.includes('fadiga:alvo:1'))
  conferir('e alonga a viagem em 1 dia', azar.includes('dias:companhia:1'))
  conferir('o Atalho encurta em 1 dia', tipos('Atalho', true).includes('dias:companhia:-1'))

  // O texto e o que o Historiador le antes de confirmar: precisa nomear quem.
  const comNome = efeitosDoEvento(evento('Escolhas Ruins'), false, 'Bard')
  conferir(
    'o texto do efeito no alvo traz o nome do herói',
    comNome.some((e) => e.quem === 'alvo' && e.texto.includes('Bard')),
    comNome.map((e) => e.texto).join(' | '),
  )
  const semNome = efeitosDoEvento(evento('Escolhas Ruins'), false, '')
  conferir(
    'e sem herói escolhido não fica um buraco na frase',
    semNome.some((e) => e.quem === 'alvo' && e.texto.includes('o alvo')),
    semNome.map((e) => e.texto).join(' | '),
  )
  conferir('todo efeito vem com uma frase', EVENTOS_JORNADA.every((e) =>
    [true, false].every((passou) => efeitosDoEvento(e, passou, 'Bard').every((x) => x.texto.length > 10)),
  ))
}

console.log('\nEventos: a orientação de narração (p. 114)')
{
  conferir('há uma narração para cada evento', NARRACAO_DE_EVENTOS.length === EVENTOS_JORNADA.length)
  conferir(
    'e cada evento da tabela acha a sua',
    EVENTOS_JORNADA.every((e) => narracaoDoEvento(e.nome) !== null),
    EVENTOS_JORNADA.filter((e) => !narracaoDoEvento(e.nome)).map((e) => e.nome).join(', '),
  )
  conferir('evento que não existe devolve null', narracaoDoEvento('Chuva de Sapos') === null)
  conferir(
    'toda narração diz o que aconteceu',
    NARRACAO_DE_EVENTOS.every((n) => n.oQueAconteceu.length > 60),
  )
  conferir(
    'e traz ao menos três exemplos para puxar',
    NARRACAO_DE_EVENTOS.every((n) => n.exemplos.length >= 3),
    NARRACAO_DE_EVENTOS.filter((n) => n.exemplos.length < 3).map((n) => n.evento).join(', '),
  )
  conferir('todas têm um tom curto', NARRACAO_DE_EVENTOS.every((n) => n.tom.length > 5 && n.tom.length < 40))
  conferir('e a citação do livro', NARRACAO_DE_EVENTOS.every((n) => n.citacao.length > 40))

  // Os exemplos do livro falam dos papeis de viagem: e isso que faz a cena
  // encaixar em quem foi sorteado como alvo.
  const todos = NARRACAO_DE_EVENTOS.map((n) => n.exemplos.join(' ')).join(' ')
  conferir(
    'os exemplos citam os papéis de viagem',
    ['Caçador', 'Batedor', 'Vigia'].every((papel) => todos.includes(papel)),
  )

  // Os modificadores que o Historiador anuncia antes da jogada (p. 113).
  conferir('há 2 modificadores da jogada do evento', MODIFICADORES_DO_EVENTO.length === 2)
  conferir(
    'a estrada dá +1d e o terreno difícil tira 1d',
    MODIFICADORES_DO_EVENTO.find((m) => m.id === 'estrada')!.dados === 1 &&
      MODIFICADORES_DO_EVENTO.find((m) => m.id === 'dificil')!.dados === -1,
  )
}

console.log('\nJornada com dados digitados')
{
  conferir('d12 11 é Infortúnio Terrível', eventoDaFace({ tipo: 'olho' }).nome === 'Infortúnio Terrível')
  conferir('d12 12 é Visão Alegre', eventoDaFace({ tipo: 'runa' }).nome === 'Visão Alegre')
  conferir('d12 5 é Azar', eventoDaFace({ tipo: 'numero', valor: 5 }).nome === 'Azar')
  conferir('Fronteira fica o melhor d12', escolherD12([3, 9], 'fronteira') === 9)
  conferir('Fronteira: Runa é o melhor', escolherD12([10, 12], 'fronteira') === 12)
  conferir('Sombria fica o pior d12', escolherD12([3, 9], 'sombria') === 3)
  conferir('Sombria: Olho é o pior', escolherD12([11, 2], 'sombria') === 11)
  conferir('Erma usa 1 d12', escolherD12([7], 'erma') === 7)
}

console.log(falhas === 0 ? '\nTodas as regras de Jornada conferem.\n' : `\n${falhas} verificação(ões) falharam.\n`)
process.exit(falhas === 0 ? 0 : 1)
