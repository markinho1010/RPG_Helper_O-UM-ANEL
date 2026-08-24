/**
 * Verificacao do arquivo de fichas — a ponte entre as duas aplicacoes.
 * Rode com:  npm run testar-ficha
 *
 * Como o jogador e o Historiador rodam apps separados, este arquivo e o unico
 * caminho entre eles. Ele vai ser aberto no meio da sessao, as vezes com um
 * arquivo errado, as vezes com uma ficha de meses atras. Nada disso pode
 * derrubar a tela nem, pior, gravar algo torto por cima de uma ficha boa.
 */
import {
  FORMATO,
  VERSAO,
  montarArquivo,
  nomeDoArquivo,
  lerArquivoDeFichas,
  planejarImportacao,
  resumoDaChegada,
} from '../src/nucleo/ficha.ts'
import { migrarPersonagem, pareceUmaFicha } from '../src/nucleo/migracoes.ts'
import { ARMAS, protecao, armaduraDe } from '../src/nucleo/regras.ts'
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

const heroi = (nome: string) => criarPersonagem('bardeses', nome, 'Leo')
const ler = (texto: string) => lerArquivoDeFichas(texto, ARMAS)
const comoTexto = (p: Personagem[]) => JSON.stringify(montarArquivo(p))

console.log('\nO envelope do arquivo')
{
  const arquivo = montarArquivo([heroi('Aragorn')])
  conferir('traz a marca do formato', arquivo.formato === FORMATO)
  conferir('e a versão', arquivo.versao === VERSAO)
  conferir('carrega a ficha', arquivo.personagens.length === 1)
  conferir('e a data em ISO', !Number.isNaN(new Date(arquivo.exportadoEm).getTime()))
  conferir('a origem vem preenchida', arquivo.origem.length > 0)
  conferir('e pode ser dita por quem exporta', montarArquivo([], 'teste').origem === 'teste')
}

console.log('\nNome do arquivo')
{
  conferir(
    'um herói dá o nome ao arquivo',
    nomeDoArquivo([heroi('Aragorn')]) === 'ficha-aragorn.json',
    nomeDoArquivo([heroi('Aragorn')]),
  )
  conferir(
    'acento e espaço não passam para o nome do arquivo',
    nomeDoArquivo([heroi('Hanar, filho de Hanar')]) === 'ficha-hanar-filho-de-hanar.json',
    nomeDoArquivo([heroi('Hanar, filho de Hanar')]),
  )
  conferir(
    'nome só com símbolos não gera arquivo sem nome',
    nomeDoArquivo([heroi('???')]) === 'ficha-heroi.json',
    nomeDoArquivo([heroi('???')]),
  )
  conferir(
    'vários viram um arquivo só, com a contagem',
    nomeDoArquivo([heroi('A'), heroi('B'), heroi('C')]) === 'fichas-3-herois.json',
  )
  conferir(
    'e o nome nunca fica descomunal',
    nomeDoArquivo([heroi('x'.repeat(300))]).length < 60,
  )
}

console.log('\nIda e volta')
{
  const original = heroi('Bard')
  const leitura = ler(comoTexto([original]))
  conferir('o arquivo exportado é lido de volta', leitura.ok)
  conferir('com a ficha inteira igual', JSON.stringify(leitura.personagens[0]) === JSON.stringify(original))
  conferir('e a data de exportação preservada', leitura.exportadoEm !== null)
  conferir('sem descartar nada', leitura.descartadas === 0)

  const varios = [heroi('A'), heroi('B')]
  conferir('vários heróis voltam todos', ler(comoTexto(varios)).personagens.length === 2)
}

console.log('\nArquivo que não deveria ser aceito')
{
  const ruim = (texto: string) => ler(texto)

  conferir('texto que não é JSON é recusado', !ruim('isto não é json').ok)
  conferir(
    'e a mensagem explica o que houve',
    ruim('isto não é json').problema!.includes('JSON'),
    ruim('isto não é json').problema ?? '',
  )
  conferir('JSON truncado é recusado', !ruim('{"personagens": [').ok)
  conferir('um número solto é recusado', !ruim('42').ok)
  conferir('null é recusado', !ruim('null').ok)
  conferir('objeto de outro programa é recusado', !ruim('{"nome":"x","itens":[1,2]}').ok)
  conferir('lista vazia é recusada', !ruim('[]').ok)
  conferir(
    'e nenhuma delas devolve ficha nenhuma',
    ['isto não é json', '{"personagens": [', '42', 'null', '[]'].every(
      (t) => ruim(t).personagens.length === 0,
    ),
  )
  conferir(
    'toda recusa vem com uma frase para mostrar na tela',
    ['isto não é json', '42', 'null', '[]'].every((t) => (ruim(t).problema ?? '').length > 20),
  )

  // Um arquivo de uma versao futura pode ter outro formato: melhor recusar do
  // que ler pela metade e gravar algo torto por cima da ficha boa.
  const futuro = JSON.stringify({ formato: FORMATO, versao: VERSAO + 1, personagens: [heroi('X')] })
  conferir('arquivo de versão futura é recusado', !ler(futuro).ok)
  conferir(
    'e a mensagem manda atualizar',
    ler(futuro).problema!.includes('Atualize'),
    ler(futuro).problema ?? '',
  )
}

console.log('\nArquivo sem envelope')
{
  // Quem copiou a ficha de um mesa.json, ou editou o JSON a mao, nao devia
  // esbarrar num erro de formato quando o conteudo esta claramente certo.
  const solta = ler(JSON.stringify(heroi('Gimli')))
  conferir('uma ficha solta é aceita', solta.ok)
  conferir('e vem só ela', solta.personagens.length === 1 && solta.personagens[0].nome === 'Gimli')
  conferir('sem data de exportação', solta.exportadoEm === null)

  const lista = ler(JSON.stringify([heroi('A'), heroi('B')]))
  conferir('uma lista solta é aceita', lista.ok && lista.personagens.length === 2)
}

console.log('\nLixo no meio de fichas boas')
{
  const misturado = JSON.stringify({
    formato: FORMATO,
    versao: VERSAO,
    personagens: [heroi('Bom'), { nome: 'só um nome' }, null, 7],
  })
  const leitura = ler(misturado)
  conferir('o que dá para ler é lido', leitura.ok && leitura.personagens.length === 1)
  conferir('a ficha boa passa', leitura.personagens[0].nome === 'Bom')
  conferir('e o descarte é contado, não escondido', leitura.descartadas === 3, String(leitura.descartadas))
}

console.log('\nFicha antiga passa pela migração ao entrar')
{
  // Uma ficha exportada antes de armadura virar item de catalogo.
  const antiga: any = { ...heroi('Velho') }
  antiga.armadura = 3 // era o numero de Protecao
  antiga.elmo = 1
  antiga.escudo = 2
  delete antiga.valor
  delete antiga.sabedoria
  delete antiga.comprasDaFase
  antiga.equipamentoGuerra = [{ id: 'x', nome: 'Espada', dano: 4, ferimento: 16, carga: 2, proficiencia: 'espadas' }]

  const leitura = ler(JSON.stringify(antiga))
  conferir('a ficha antiga é aceita', leitura.ok)

  const p = leitura.personagens[0]
  conferir('a armadura virou item do catálogo', p.armadura === 'camisa-de-malha', String(p.armadura))
  conferir('e o catálogo a reconhece', armaduraDe(p) !== null && armaduraDe(p) !== undefined)
  // Camisa de malha 3 + elmo 1: os dois campos antigos voltaram a valer.
  conferir('a Proteção volta a ser calculável', protecao(p) === 4, String(protecao(p)))
  conferir('o elmo virou booleano', p.elmo === true)
  conferir('o escudo virou item do catálogo', p.escudo === 'escudo', String(p.escudo))
  conferir('VALOR e SABEDORIA começam em 1', p.valor === 1 && p.sabedoria === 1)
  conferir('comprasDaFase deixa de faltar', p.comprasDaFase.pericias.length === 0)
  conferir(
    'a arma foi ligada à tabela do livro',
    p.equipamentoGuerra[0].armaId === 'espada',
    String(p.equipamentoGuerra[0].armaId),
  )
  conferir('e não virou de duas mãos sozinha', p.equipamentoGuerra[0].duasMaos === false)

  // Migrar duas vezes nao pode estragar o que ja estava certo.
  const denovo = migrarPersonagem(JSON.parse(JSON.stringify(p)), ARMAS)
  conferir('migrar de novo não muda nada', JSON.stringify(denovo) === JSON.stringify(p))
}

console.log('\nO que conta como ficha')
{
  conferir('uma ficha de verdade conta', pareceUmaFicha(heroi('A')))
  conferir('objeto vazio não conta', !pareceUmaFicha({}))
  conferir('null não conta', !pareceUmaFicha(null))
  conferir('texto não conta', !pareceUmaFicha('Aragorn'))
  conferir('faltando os atributos não conta', !pareceUmaFicha({ id: '1', nome: 'x', cultura: 'y' }))

  // Uma ficha antiga legitima nao pode ser recusada por faltar campo que a
  // migracao sabe preencher.
  const antiga: any = { ...heroi('A') }
  delete antiga.valor
  delete antiga.comprasDaFase
  delete antiga.equipamentoGuerra
  conferir('ficha antiga ainda conta como ficha', pareceUmaFicha(antiga))
}

console.log('\nO ciclo da sessão: jogador → Historiador → jogador')
{
  // Este e o caminho de uma sessao inteira. O que nao pode acontecer, em ponto
  // nenhum dele, e a ficha duplicar ou perder o que o outro lado escreveu.
  const nascimento = { ...heroi('Loki'), esperancaAtual: 10, fadiga: 0, sombra: 0 }

  // 1. O jogador cria em casa e exporta.
  const paraOMestre = comoTexto([nascimento])

  // 2. O Historiador importa numa mesa vazia.
  const naMesaDoMestre = ler(paraOMestre).personagens
  const entrada = planejarImportacao(naMesaDoMestre, [])
  conferir('a ficha entra nova na mesa do Historiador', entrada[0].destino === 'novo')

  // 3. Durante a sessao o Historiador marca as condicoes.
  const depoisDaSessao: Personagem = {
    ...naMesaDoMestre[0],
    fadiga: 6,
    sombra: 3,
    esperancaAtual: 7,
    ferido: true,
    ferimento: 'Flecha no ombro',
  }

  // 4. No fim, ele exporta de volta.
  const paraOJogador = comoTexto([depoisDaSessao])
  const devolvida = ler(paraOJogador)
  conferir('a devolução é lida sem problema', devolvida.ok)

  // 5. O jogador importa por cima da propria copia, que ficou parada em casa.
  const plano = planejarImportacao(devolvida.personagens, [nascimento])
  conferir('o app do jogador reconhece que é o mesmo herói', plano[0].destino === 'atualiza')
  conferir('e não cria um segundo Loki', plano.length === 1)
  conferir(
    'o resumo diz de quem é a ficha que será substituída',
    resumoDaChegada(plano[0]).includes('Loki'),
  )

  const final = plano[0].personagem
  conferir('a Fadiga marcada na mesa chega ao jogador', final.fadiga === 6)
  conferir('a Sombra também', final.sombra === 3)
  conferir('a Esperança gasta também', final.esperancaAtual === 7)
  conferir('e o Ferimento, com o texto', final.ferido && final.ferimento === 'Flecha no ombro')

  // O id atravessa as duas viagens: e ele que faz a ficha substituir em vez de duplicar.
  conferir('o id sobrevive à ida e à volta', final.id === nascimento.id)
  conferir(
    'e nada mais se perdeu no caminho',
    JSON.stringify(final) === JSON.stringify(depoisDaSessao),
  )

  // Mandar o mesmo arquivo duas vezes nao pode baguncar nada.
  const denovo = planejarImportacao(ler(paraOJogador).personagens, [final])
  conferir('reimportar o mesmo arquivo não muda nada', denovo[0].destino === 'identico')

  // O Historiador tambem pode devolver a Companhia inteira num arquivo so.
  const b = heroi('Bard')
  const todos = ler(comoTexto([depoisDaSessao, b]))
  conferir('a Companhia inteira cabe num arquivo', todos.personagens.length === 2)
  const planoDoGrupo = planejarImportacao(todos.personagens, [nascimento])
  conferir(
    'e cada herói é julgado por conta própria',
    planoDoGrupo.map((c) => c.destino).join(',') === 'atualiza,novo',
    planoDoGrupo.map((c) => c.destino).join(','),
  )
}

console.log('\nO que a importação vai fazer')
{
  const a = heroi('Aragorn')
  const b = heroi('Bard')
  const naMesa = [a, b]

  const novo = planejarImportacao([heroi('Novo')], naMesa)
  conferir('herói desconhecido entra como novo', novo[0].destino === 'novo')
  conferir('e sem ficha atual para comparar', novo[0].atual === null)

  const igual = planejarImportacao([{ ...a }], naMesa)
  conferir('cópia idêntica é reconhecida', igual[0].destino === 'identico')

  const mudado = planejarImportacao([{ ...a, fadiga: 5 }], naMesa)
  conferir('mesma ficha com mudança vira atualização', mudado[0].destino === 'atualiza')
  conferir('e traz o que está na mesa para comparar', mudado[0].atual?.id === a.id)

  // O mesmo nome com id diferente e outro heroi: substituir seria perder um.
  const homonimo = planejarImportacao([{ ...heroi('Aragorn') }], naMesa)
  conferir('mesmo nome com id diferente entra como novo', homonimo[0].destino === 'novo')

  const mesaVaziaDeHerois = planejarImportacao([a, b], [])
  conferir('numa mesa vazia todos são novos', mesaVaziaDeHerois.every((c) => c.destino === 'novo'))

  conferir('nada a importar dá plano vazio', planejarImportacao([], naMesa).length === 0)

  // O resumo e o que o Historiador le antes de confirmar.
  conferir('todo destino tem um resumo em português', [
    ...novo, ...igual, ...mudado,
  ].every((c) => resumoDaChegada(c).length > 8))
  conferir(
    'e o de substituição nomeia quem será sobrescrito',
    resumoDaChegada(mudado[0]).includes('Aragorn'),
    resumoDaChegada(mudado[0]),
  )
}

console.log(falhas === 0 ? '\nA troca de fichas confere.\n' : `\n${falhas} verificação(ões) falharam.\n`)
process.exit(falhas === 0 ? 0 : 1)
