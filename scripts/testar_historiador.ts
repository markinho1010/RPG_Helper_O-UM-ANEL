/**
 * Verificacao das ferramentas do Historiador (Cap. 8).
 * Rode com:  npm run testar-historiador
 */
import historiador from '../src/catalogo/historiador.json'
import {
  ORDEM_DAS_POSTURAS,
  POSTURAS,
  cabeNaRetaguarda,
  ordemDasAcoes,
} from '../src/nucleo/regras.ts'
import { criarPersonagem } from '../src/nucleo/personagem.ts'
import type { Personagem, Postura } from '../src/nucleo/tipos.ts'

let falhas = 0

function conferir(nome: string, condicao: boolean, detalhe = '') {
  if (condicao) {
    console.log(`  ok    ${nome}`)
  } else {
    falhas++
    console.log(`  FALHA ${nome} ${detalhe}`)
  }
}

const niveis = historiador.niveisDeRisco
const orientacoes = historiador.orientacoes

console.log('\nNíveis de Risco (p. 130-131)')
{
  conferir('há 3 níveis', niveis.length === 3)
  conferir(
    'na ordem Padrão, Perigoso, Imprudente',
    niveis.map((n) => n.id).join(',') === 'padrao,perigoso,imprudente',
  )

  const porId = (id: string) => niveis.find((n) => n.id === id)!
  conferir(
    'Padrão: falha simples ou sucesso com infortúnio',
    porId('padrao').consequencia === 'Falha simples ou sucesso com infortúnio',
  )
  conferir('Perigoso: falha com infortúnio', porId('perigoso').consequencia === 'Falha com infortúnio')
  conferir('Imprudente: Desastre', porId('imprudente').consequencia === 'Desastre!')

  // O livro obriga o Historiador a avisar acima de Padrao.
  conferir('Padrão não exige aviso aos jogadores', porId('padrao').aviso === false)
  conferir('Perigoso exige aviso', porId('perigoso').aviso === true)
  conferir('Imprudente exige aviso', porId('imprudente').aviso === true)
  conferir(
    'e o texto do aviso manda descrever o perigo antes da jogada',
    historiador.avisoObrigatorio.includes('antes da jogada'),
  )

  conferir(
    'todos explicam o que acontece na falha',
    niveis.every((n) => n.oQueAcontece.length > 40),
  )
  conferir(
    'todos trazem exemplos de ação e de consequência',
    niveis.every((n) => n.exemplosAcao.length >= 2 && n.exemplosConsequencia.length >= 2),
  )
  conferir(
    'os exemplos de ação do Imprudente são os do livro',
    porId('imprudente').exemplosAcao.some((e) => e.includes('dragão')),
  )
}

console.log('\nOrientação contextual das abas')
{
  const esperadas = ['companhia', 'combate', 'jornada', 'conselho', 'sociedade', 'bestiario']
  conferir(
    'há orientação para as 6 abas de jogo',
    esperadas.every((a) => a in orientacoes),
    Object.keys(orientacoes).join(', '),
  )
  conferir(
    'todas têm título, passos e lembrete',
    Object.values(orientacoes).every(
      (o) => o.titulo.length > 5 && o.passos.length >= 3 && o.lembrete.length > 20,
    ),
  )

  // Os passos precisam refletir as sequencias do livro.
  conferir(
    'a do Combate traz Posição, Engajamento e Resolução',
    orientacoes.combate.passos.join(' ').includes('Posição') &&
      orientacoes.combate.passos.join(' ').includes('Engajamento') &&
      orientacoes.combate.passos.join(' ').includes('Resolução'),
  )
  conferir(
    'a do Conselho cita as três Resistências',
    orientacoes.conselho.passos.join(' ').includes('3 razoável'),
  )
  conferir(
    'a da Jornada lembra que a Fadiga entra na Carga',
    orientacoes.jornada.lembrete.includes('Carga'),
  )
  conferir(
    'a do Bestiário lembra da inversão do Olho e da runa',
    orientacoes.bestiario.passos.join(' ').includes('Olho de Sauron é sucesso automático'),
  )
  conferir(
    'a da Companhia lembra dos efeitos de Exausto e Arrasado',
    orientacoes.companhia.passos.join(' ').includes('Exausto') &&
      orientacoes.companhia.passos.join(' ').includes('Arrasado'),
  )
}


console.log('\nOrdem das ações na rodada (p. 97)')
{
  const heroi = (nome: string, postura: Postura | null): Personagem => ({
    ...criarPersonagem('bardeses', nome),
    postura,
  })
  const inimigo = (id: string, nome: string, abatido = false) => ({ id, nome, abatido })

  // A ordem das posturas e da mais ousada a mais cautelosa.
  conferir(
    'as posturas agem em Vanguarda, Aberta, Defensiva, Retaguarda',
    ORDEM_DAS_POSTURAS.join(',') === 'vanguarda,aberta,defensiva,retaguarda',
  )

  const grupos = ordemDasAcoes(
    [
      heroi('Retaguardeiro', 'retaguarda'),
      heroi('Defensor', 'defensiva'),
      heroi('Vanguardeiro', 'vanguarda'),
      heroi('Aberto', 'aberta'),
    ],
    [inimigo('i1', 'Orc')],
  )
  conferir(
    'os grupos saem na ordem certa, com os inimigos por último',
    grupos.map((g) => g.rotulo).join(' → ') === 'Vanguarda → Aberta → Defensiva → Retaguarda → Adversários',
    grupos.map((g) => g.rotulo).join(' → '),
  )
  conferir('só o último grupo é de inimigos', grupos.filter((g) => g.inimigos).length === 1)
  conferir('e ele é mesmo o último', grupos[grupos.length - 1].inimigos)

  // Posturas sem ninguem nao viram grupo vazio.
  const dois = ordemDasAcoes([heroi('A', 'vanguarda'), heroi('B', 'vanguarda')], [])
  conferir('posturas sem heróis não geram grupo', dois.length === 1)
  conferir('heróis na mesma postura ficam juntos', dois[0].atores.length === 2)

  // Quem ainda nao escolheu aparece separado, para o mestre cobrar.
  const semPostura = ordemDasAcoes([heroi('A', 'vanguarda'), heroi('B', null)], [])
  conferir('quem não escolheu postura vira um grupo à parte', semPostura.length === 2)
  conferir(
    'e o grupo avisa que a postura vem antes do engajamento',
    semPostura[1].nota.includes('antes do engajamento'),
  )

  // Adversarios abatidos saem da ordem.
  const comAbatido = ordemDasAcoes(
    [heroi('A', 'aberta')],
    [inimigo('i1', 'Orc'), inimigo('i2', 'Orc caído', true)],
  )
  const grupoInimigos = comAbatido.find((g) => g.inimigos)!
  conferir('adversário abatido não entra na ordem', grupoInimigos.atores.length === 1)
  conferir('e o que restou é o que está de pé', grupoInimigos.atores[0].nome === 'Orc')

  const soAbatidos = ordemDasAcoes([heroi('A', 'aberta')], [inimigo('i1', 'Orc', true)])
  conferir('se todos caíram, não há grupo de adversários', !soAbatidos.some((g) => g.inimigos))

  // Sem ninguem em campo nao ha ordem.
  conferir('sem heróis nem inimigos, a lista é vazia', ordemDasAcoes([], []).length === 0)

  // A nota de cada grupo traz a Tarefa de Combate daquela postura.
  const vanguarda = ordemDasAcoes([heroi('A', 'vanguarda')], [])[0]
  conferir('a nota da Vanguarda cita a Tarefa de Combate dela', vanguarda.nota.includes('Intimidar Inimigo'))
}

console.log('\nO cartao das Posturas (p. 96)')
{
  const todas = ORDEM_DAS_POSTURAS.map((k) => POSTURAS[k])

  conferir('as quatro têm atitude descrita', todas.every((p) => p.postura.length > 40))
  conferir('e uma Tarefa de combate', todas.every((p) => p.tarefa.length > 5))
  conferir('três são corpo a corpo e uma à distância', todas.filter((p) => p.tipo === 'à distância').length === 1)
  conferir('e a de distância é a Retaguarda', POSTURAS.retaguarda.tipo === 'à distância')

  // A Vanguarda e a mais ousada: ganha e paga na mesma moeda.
  conferir('Vanguarda ganha (1d) no ataque', POSTURAS.vanguarda.vantagem.includes('(1d)'))
  conferir('e concede (1d) a quem a ataca', POSTURAS.vanguarda.desvantagem.includes('(1d)'))
  conferir('e isso bate com o bônus que a jogada aplica', POSTURAS.vanguarda.bonusAtaque === 1)

  // A Aberta e a unica sem saldo dos dois lados.
  conferir(
    'Aberta não tem vantagem nem desvantagem',
    POSTURAS.aberta.vantagem === '' && POSTURAS.aberta.desvantagem === '',
  )
  conferir(
    'e é a única assim',
    todas.filter((p) => p.vantagem === '' && p.desvantagem === '').length === 1,
  )
  conferir('nenhuma outra dá bônus de ataque', todas.filter((p) => p.bonusAtaque !== 0).length === 1)

  // A Defensiva e o espelho da Vanguarda.
  conferir('Defensiva tira (1d) de quem a ataca', POSTURAS.defensiva.vantagem.includes('(1d)'))
  conferir(
    'e custa (1d) por oponente que a enfrenta',
    POSTURAS.defensiva.desvantagem.includes('cada oponente'),
  )

  // Só a Retaguarda tem exigência para ser escolhida.
  conferir('só a Retaguarda tem requisito', todas.filter((p) => p.requisito !== '').length === 1)
  conferir('e ele fala do dobro de inimigos', POSTURAS.retaguarda.requisito.includes('dobro'))
  conferir(
    'e dos dois companheiros no corpo a corpo',
    POSTURAS.retaguarda.requisito.includes('outros dois'),
  )
  conferir(
    'a vantagem dela é não poder ser engajada',
    POSTURAS.retaguarda.vantagem.includes('engajad'),
  )
}

console.log('\nQuem cabe na Retaguarda (p. 96)')
{
  // Duas condicoes independentes, e as duas passavam batido na tela.
  conferir(
    'inimigos até o dobro dos heróis: cabe',
    cabeNaRetaguarda(3, 6, 0).cabe,
  )
  conferir(
    'acima do dobro: não cabe',
    !cabeNaRetaguarda(3, 7, 0).cabe,
    cabeNaRetaguarda(3, 7, 0).motivo,
  )
  conferir(
    'e o motivo diz os números',
    cabeNaRetaguarda(3, 7, 0).motivo.includes('7') && cabeNaRetaguarda(3, 7, 0).motivo.includes('3'),
  )

  // Cada um na Retaguarda precisa de dois no corpo a corpo: a Companhia
  // inteira tem que ser ao menos o triplo de quem esta la atras.
  conferir('com 3 heróis, o primeiro cabe', cabeNaRetaguarda(3, 2, 0).cabe)
  conferir('mas o segundo não', !cabeNaRetaguarda(3, 2, 1).cabe, cabeNaRetaguarda(3, 2, 1).motivo)
  conferir('com 6 heróis cabem dois', cabeNaRetaguarda(6, 2, 1).cabe)
  conferir('e o terceiro não', !cabeNaRetaguarda(6, 2, 2).cabe)
  conferir('com 2 heróis não cabe ninguém', !cabeNaRetaguarda(2, 1, 0).cabe)
  conferir(
    'e o motivo diz quantos cabem',
    cabeNaRetaguarda(4, 2, 1).motivo.includes('1'),
    cabeNaRetaguarda(4, 2, 1).motivo,
  )

  // Quem cabe nao recebe motivo nenhum: motivo e so para recusa.
  conferir('quando cabe, não vem motivo', cabeNaRetaguarda(3, 2, 0).motivo === '')
}

console.log(falhas === 0 ? '\nTodas as ferramentas do Historiador conferem.\n' : `\n${falhas} verificação(ões) falharam.\n`)
process.exit(falhas === 0 ? 0 : 1)
