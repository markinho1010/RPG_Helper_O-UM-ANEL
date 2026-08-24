/**
 * Verificacao do motor de dados contra as regras do livro (Cap. 2, p. 17-23).
 * Rode com:  node scripts/testar_dados.ts
 *
 * Como as jogadas sao aleatorias, cada regra e testada sobre uma amostra
 * grande e verificada por invariante, nao por resultado unico.
 */
import { rolar, valorNumerico, FACE_OLHO, FACE_RUNA } from '../src/nucleo/dados.ts'
import { momentoDaParada, duracaoDaQueda } from '../src/componentes/rolagem-animada.ts'

const AMOSTRA = 40000
let falhas = 0

function conferir(nome: string, condicao: boolean, detalhe = '') {
  if (condicao) {
    console.log(`  ok   ${nome}`)
  } else {
    falhas++
    console.log(`  FALHA ${nome} ${detalhe}`)
  }
}

function amostra(opcoes: Parameters<typeof rolar>[0], n = AMOSTRA) {
  return Array.from({ length: n }, () => rolar(opcoes))
}

console.log('\nDado de Façanha')
{
  const jogadas = amostra({ numeroAlvo: 99, dadosSucesso: 0 })
  const faces = jogadas.map((j) => j.facanha.escolhido)
  const numeros = faces.filter((f) => f.tipo === 'numero')
  const menor = Math.min(...numeros.map(valorNumerico))
  const maior = Math.max(...numeros.map(valorNumerico))
  conferir('faces numéricas ficam entre 1 e 10', menor === 1 && maior === 10, `${menor}..${maior}`)
  conferir('a runa de Gandalf aparece', faces.some((f) => f.tipo === 'runa'))
  conferir('o Olho de Sauron aparece', faces.some((f) => f.tipo === 'olho'))

  // O livro numera as duas faces especiais (p. 16), e a tela ensina isso aos
  // jogadores que usam um d12 comum. Se trocarem, a tela ensina errado.
  conferir('o Olho de Sauron e o 11 do d12', FACE_OLHO === 11, String(FACE_OLHO))
  conferir('a runa de Gandalf e o 12 do d12', FACE_RUNA === 12, String(FACE_RUNA))
  conferir('e as duas faces especiais nao sao a mesma', FACE_OLHO !== FACE_RUNA)
  conferir(
    'runa e Olho valem zero na soma',
    jogadas.every((j) => (j.facanha.escolhido.tipo === 'numero' ? true : j.facanha.valor === 0)),
  )
  const proporcaoRuna = faces.filter((f) => f.tipo === 'runa').length / AMOSTRA
  conferir('cada face sai ~1/12 das vezes', Math.abs(proporcaoRuna - 1 / 12) < 0.01, `runa ${proporcaoRuna.toFixed(4)}`)
}

console.log('\nSucesso automático e falha automática')
{
  const jogadas = amostra({ numeroAlvo: 99, dadosSucesso: 0 })
  const comRuna = jogadas.filter((j) => j.facanha.escolhido.tipo === 'runa')
  conferir(
    'a runa é sucesso mesmo com NA inalcançável',
    comRuna.length > 0 && comRuna.every((j) => j.sucesso),
  )

  const arrasado = amostra({ numeroAlvo: 1, dadosSucesso: 6, arrasado: true })
  const comOlho = arrasado.filter((j) => j.facanha.escolhido.tipo === 'olho')
  conferir(
    'Arrasado: o Olho faz falhar mesmo com NA 1',
    comOlho.length > 0 && comOlho.every((j) => !j.sucesso),
  )

  const naoArrasado = amostra({ numeroAlvo: 1, dadosSucesso: 6, arrasado: false })
  const olhoSemArrasado = naoArrasado.filter((j) => j.facanha.escolhido.tipo === 'olho')
  conferir(
    'sem Arrasado, o Olho não impede o sucesso',
    olhoSemArrasado.some((j) => j.sucesso),
  )
}

console.log('\nOlho de Sauron sem estar Arrasado (p. 17)')
{
  // Fora de Arrasado o Olho nao e falha automatica: ele so conta como zero.
  // Este e o caso que confunde na mesa — a soma "perde" o Dado de Facanha.
  const jogadas = amostra({ numeroAlvo: 13, dadosSucesso: 2 }).filter(
    (j) => j.facanha.escolhido.tipo === 'olho',
  )
  conferir('o caso aparece na amostra', jogadas.length > 0, String(jogadas.length))
  conferir(
    'o Dado de Façanha não soma nada',
    jogadas.every((j) => j.facanha.valor === 0),
  )
  conferir(
    'o total é só a soma dos Dados de Sucesso',
    jogadas.every((j) => j.total === j.dadosSucesso.reduce((s, d) => s + d.valor, 0)),
  )
  conferir(
    'o sucesso acontece exatamente quando o total alcança o NA',
    jogadas.every((j) => j.sucesso === j.total >= 13),
  )
  // Com 2 Dados de Sucesso o maximo e 12: contra NA 13, o Olho torna o acerto
  // aritmeticamente impossivel. Nao e regra especial, e so a soma.
  conferir(
    'com 2 dados contra NA 13, nenhuma dessas acerta',
    jogadas.every((j) => !j.sucesso),
  )
  // Com dados de sobra o Olho custa caro, mas nao impede o sucesso.
  const comFolga = amostra({ numeroAlvo: 13, dadosSucesso: 5 }).filter(
    (j) => j.facanha.escolhido.tipo === 'olho',
  )
  conferir('com 5 dados, a jogada ainda pode acertar', comFolga.some((j) => j.sucesso))
  conferir('e ainda pode falhar', comFolga.some((j) => !j.sucesso))
  // Sem esta frase o jogador acha que o app esqueceu de contar o Dado de Façanha.
  conferir(
    'o motivo explica que o Olho conta como zero',
    jogadas.every((j) => j.motivo.includes('conta como zero')),
    jogadas[0]?.motivo,
  )
  conferir(
    'e ainda mostra a conta do total contra o NA',
    jogadas.every((j) => j.motivo.includes('NA 13')),
  )

  // Arrasado e outra coisa: ai sim a acao falha, qualquer que seja o total.
  const arrasadas = amostra({ numeroAlvo: 13, dadosSucesso: 2, arrasado: true }).filter(
    (j) => j.facanha.escolhido.tipo === 'olho',
  )
  conferir('Arrasado, o Olho faz falhar sempre', arrasadas.every((j) => !j.sucesso))
  conferir(
    'e o motivo aponta a condição, não a conta',
    arrasadas.every((j) => j.motivo.startsWith('Arrasado:')),
  )
}

console.log('\nQueda dos dados (so encenacao, mas nao pode atrasar a mesa)')
{
  conferir('sem dado nenhum, nao ha espera', duracaoDaQueda(0) === 0)
  conferir('nem com contagem negativa', duracaoDaQueda(-3) === 0)

  // O Dado de Facanha e o primeiro a parar: e ele que decide runa e Olho.
  conferir('o Dado de Façanha para primeiro', momentoDaParada(0) < momentoDaParada(1))
  conferir(
    'e cada dado seguinte para depois do anterior',
    [0, 1, 2, 3, 4, 5, 6].every((i) => momentoDaParada(i) < momentoDaParada(i + 1)),
  )
  conferir(
    'o intervalo entre paradas é sempre o mesmo',
    new Set([1, 2, 3, 4, 5, 6].map((i) => momentoDaParada(i) - momentoDaParada(i - 1))).size === 1,
  )

  // A maior reserva possivel e 2 Dados de Facanha (Favorecida) + 6 de Sucesso.
  const maiorReserva = duracaoDaQueda(8)
  conferir('a queda mais longa fica abaixo de 1 segundo', maiorReserva < 1000, `${maiorReserva}ms`)
  conferir('e a mais curta ainda dá para acompanhar', duracaoDaQueda(1) >= 250, `${duracaoDaQueda(1)}ms`)
  conferir(
    'a duração cresce com a quantidade de dados',
    duracaoDaQueda(1) < duracaoDaQueda(3) && duracaoDaQueda(3) < duracaoDaQueda(8),
  )
  conferir(
    'e bate com o momento em que o último dado para',
    duracaoDaQueda(8) === momentoDaParada(7),
  )
}

console.log('\nExausto')
{
  const jogadas = amostra({ numeroAlvo: 99, dadosSucesso: 6, exausto: true })
  const todosDados = jogadas.flatMap((j) => j.dadosSucesso)
  conferir(
    'todo dado com 1, 2 ou 3 é anulado',
    todosDados.filter((d) => d.face <= 3).every((d) => d.anuladoPorExaustao && d.valor === 0),
  )
  conferir(
    'dados com 4, 5 ou 6 continuam contando',
    todosDados.filter((d) => d.face >= 4).every((d) => !d.anuladoPorExaustao && d.valor === d.face),
  )
  const semExaustao = amostra({ numeroAlvo: 99, dadosSucesso: 6 })
  const mediaExausto = jogadas.reduce((s, j) => s + j.total, 0) / AMOSTRA
  const mediaNormal = semExaustao.reduce((s, j) => s + j.total, 0) / AMOSTRA
  conferir('Exausto reduz o total médio', mediaExausto < mediaNormal, `${mediaExausto.toFixed(2)} < ${mediaNormal.toFixed(2)}`)
  conferir(
    'o ícone de Sucesso no 6 sobrevive à Exaustão',
    todosDados.filter((d) => d.face === 6).every((d) => d.icone),
  )
}

console.log('\nFavorecida e Desfavorecida')
{
  const favorecida = amostra({ numeroAlvo: 99, dadosSucesso: 0, favorecida: true })
  conferir('Favorecida joga 2 Dados de Façanha', favorecida.every((j) => j.facanha.rolados.length === 2))
  conferir(
    'Favorecida fica com o melhor dado',
    favorecida.every((j) => {
      const [a, b] = j.facanha.rolados
      const nota = (f: typeof a) => (f.tipo === 'runa' ? 11 : f.tipo === 'olho' ? -1 : f.valor)
      return nota(j.facanha.escolhido) === Math.max(nota(a), nota(b))
    }),
  )

  const desfavorecida = amostra({ numeroAlvo: 99, dadosSucesso: 0, desfavorecida: true })
  conferir(
    'Desfavorecida fica com o pior dado',
    desfavorecida.every((j) => {
      const [a, b] = j.facanha.rolados
      const nota = (f: typeof a) => (f.tipo === 'runa' ? 11 : f.tipo === 'olho' ? -1 : f.valor)
      return nota(j.facanha.escolhido) === Math.min(nota(a), nota(b))
    }),
  )

  const ambas = amostra({ numeroAlvo: 99, dadosSucesso: 0, favorecida: true, desfavorecida: true })
  conferir('Favorecida + Desfavorecida se cancelam: 1 dado', ambas.every((j) => j.facanha.rolados.length === 1))
}

console.log('\nAdversários (runa e Olho invertidos, p. 144)')
{
  const jogadas = amostra({ numeroAlvo: 99, dadosSucesso: 0, adversario: true })
  const comOlho = jogadas.filter((j) => j.facanha.escolhido.tipo === 'olho')
  const comRuna = jogadas.filter((j) => j.facanha.escolhido.tipo === 'runa')
  conferir('o Olho é sucesso automático', comOlho.length > 0 && comOlho.every((j) => j.sucesso))
  conferir('a runa não garante sucesso', comRuna.length > 0 && comRuna.every((j) => !j.sucesso))

  const favorecida = amostra({ numeroAlvo: 99, dadosSucesso: 0, adversario: true, favorecida: true })
  conferir(
    'Favorecida de adversário prefere o Olho à runa',
    favorecida.every((j) => {
      const tipos = j.facanha.rolados.map((f) => f.tipo)
      return !(tipos.includes('olho') && j.facanha.escolhido.tipo !== 'olho')
    }),
  )
}

console.log('\nGrau de sucesso')
{
  const jogadas = amostra({ numeroAlvo: 1, dadosSucesso: 6 })
  const bemSucedidas = jogadas.filter((j) => j.sucesso)
  conferir(
    'o grau acompanha a contagem de ícones',
    bemSucedidas.every(
      (j) => j.grau === (j.icones === 0 ? 0 : j.icones === 1 ? 1 : 2),
    ),
  )
  conferir(
    'ícones são exatamente os dados que mostram 6',
    jogadas.every((j) => j.icones === j.dadosSucesso.filter((d) => d.face === 6).length),
  )
  conferir('fracasso nunca tem grau', jogadas.filter((j) => !j.sucesso).every((j) => j.grau === 0))
}

console.log('\nSucesso Mágico e soma')
{
  const magico = amostra({ numeroAlvo: 99, dadosSucesso: 3, sucessoMagico: true })
  conferir('Sucesso Mágico ignora o Número Alvo', magico.every((j) => j.sucesso))

  const arrasadoMagico = amostra({ numeroAlvo: 99, dadosSucesso: 3, sucessoMagico: true, arrasado: true })
  const olho = arrasadoMagico.filter((j) => j.facanha.escolhido.tipo === 'olho')
  conferir(
    'Arrasado tem precedência sobre o Sucesso Mágico',
    olho.length > 0 && olho.every((j) => !j.sucesso),
  )

  const soma = amostra({ numeroAlvo: 10, dadosSucesso: 4 })
  conferir(
    'total = Dado de Façanha + Dados de Sucesso',
    soma.every(
      (j) => j.total === j.facanha.valor + j.dadosSucesso.reduce((s, d) => s + d.valor, 0),
    ),
  )
  conferir(
    'sucesso numérico exige total ≥ NA',
    soma
      .filter((j) => j.facanha.escolhido.tipo === 'numero')
      .every((j) => j.sucesso === j.total >= j.numeroAlvo),
  )
}

console.log(falhas === 0 ? '\nTodas as regras conferem.\n' : `\n${falhas} verificação(ões) falharam.\n`)
process.exit(falhas === 0 ? 0 : 1)
