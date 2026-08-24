/**
 * Verificacao do desenho sobre o mapa.
 * Rode com:  npm run testar-desenho
 *
 * O que importa aqui e o desenho ficar preso ao mapa: os pontos sao guardados
 * em coordenada da imagem, de 0 a 1, e nao em pixel de tela. Se isso escorregar,
 * o X que marcava a caverna passa a marcar outro lugar assim que alguem der
 * zoom — e o jogador so descobre depois de ter rabiscado a viagem inteira.
 *
 * A outra metade e a leitura do que estava guardado: ela nunca pode lancar. Um
 * localStorage estragado custa os rabiscos, nao a ferramenta.
 */
import {
  CORES,
  ESPESSURAS,
  VERSAO_DESENHO,
  acrescentar,
  chaveDoDesenho,
  desenhoVazio,
  desfazer,
  lerDesenho,
  pontoNaImagem,
  temAlgoParaGuardar,
} from '../src/nucleo/desenhoMapa.ts'
import type { Traco } from '../src/nucleo/desenhoMapa.ts'

let falhas = 0

function conferir(nome: string, condicao: boolean, detalhe = '') {
  if (condicao) {
    console.log(`  ok    ${nome}`)
  } else {
    falhas++
    console.log(`  FALHA ${nome} ${detalhe}`)
  }
}

const traco = (pontos: [number, number][], apagador = false): Traco => ({
  cor: '#a8321f',
  espessura: 0.004,
  apagador,
  pontos,
})

console.log('\nDo ponteiro para a imagem')
{
  // Uma moldura de 400x300 começando em (100, 50) na tela.
  const rect = { left: 100, top: 50, width: 400, height: 300 }

  conferir('o canto superior esquerdo é 0,0', pontoNaImagem(rect, 100, 50).join() === '0,0')
  conferir('o canto inferior direito é 1,1', pontoNaImagem(rect, 500, 350).join() === '1,1')
  conferir('o centro é 0.5,0.5', pontoNaImagem(rect, 300, 200).join() === '0.5,0.5')

  // O rect vem de getBoundingClientRect(), que ja inclui o zoom — entao a
  // mesma posicao relativa tem que dar a mesma coordenada em qualquer escala.
  const ampliado = { left: -300, top: -175, width: 1600, height: 1200 }
  conferir(
    'com o mapa ampliado, o centro continua sendo 0.5,0.5',
    pontoNaImagem(ampliado, 500, 425).join() === '0.5,0.5',
  )
  conferir(
    'e um ponto a um quarto continua a um quarto',
    pontoNaImagem(ampliado, 100, 125).join() === pontoNaImagem(rect, 200, 125).join(),
    `${pontoNaImagem(ampliado, 100, 125)} vs ${pontoNaImagem(rect, 200, 125)}`,
  )

  // Arrastar para fora da imagem nao pode gerar coordenada fora dela.
  conferir('à esquerda da imagem, prende em 0', pontoNaImagem(rect, 0, 200)[0] === 0)
  conferir('à direita, prende em 1', pontoNaImagem(rect, 9999, 200)[0] === 1)
  conferir('acima, prende em 0', pontoNaImagem(rect, 300, -500)[1] === 0)
  conferir('abaixo, prende em 1', pontoNaImagem(rect, 300, 9999)[1] === 1)

  // Uma moldura sem tamanho apareceria antes de a imagem carregar.
  conferir(
    'moldura de tamanho zero não vira divisão por zero',
    pontoNaImagem({ left: 0, top: 0, width: 0, height: 0 }, 10, 10).join() === '0,0',
  )
}

console.log('\nDesfazer e acrescentar')
{
  const vazio = desenhoVazio()
  conferir('um desenho novo não tem traço', vazio.tracos.length === 0)
  conferir('e carrega a versão do formato', vazio.versao === VERSAO_DESENHO)

  const um = acrescentar(vazio, traco([[0.1, 0.1]]))
  conferir('acrescentar põe o traço', um.tracos.length === 1)
  conferir('sem mexer no desenho anterior', vazio.tracos.length === 0)

  const dois = acrescentar(um, traco([[0.5, 0.5], [0.6, 0.6]]))
  conferir('e empilha na ordem', dois.tracos.length === 2)

  conferir('desfazer tira o último', desfazer(dois).tracos.length === 1)
  conferir('e é mesmo o último', desfazer(dois).tracos[0] === dois.tracos[0])
  conferir('desfazer duas vezes esvazia', desfazer(desfazer(dois)).tracos.length === 0)
  conferir('desfazer no vazio não quebra', desfazer(vazio).tracos.length === 0)

  // Um clique sem arrasto vale: vira um ponto. Um traço sem ponto nenhum, não.
  conferir('traço sem ponto nenhum é ignorado', acrescentar(vazio, traco([])).tracos.length === 0)
  conferir('traço de um ponto só entra', acrescentar(vazio, traco([[0.2, 0.3]])).tracos.length === 1)
}

console.log('\nO que vale guardar')
{
  conferir('desenho vazio não precisa de chave', !temAlgoParaGuardar(desenhoVazio()))
  conferir(
    'com traço, precisa',
    temAlgoParaGuardar(acrescentar(desenhoVazio(), traco([[0, 0]]))),
  )

  // Cada mapa tem a sua folha.
  conferir(
    'a chave muda com o mapa',
    chaveDoDesenho('./mapas/a.jpg') !== chaveDoDesenho('./mapas/b.jpg'),
  )
  conferir('e é estável para o mesmo mapa', chaveDoDesenho('x') === chaveDoDesenho('x'))
  conferir('e não colide com outras chaves do app', chaveDoDesenho('x').startsWith('oUmAnel:'))
}

console.log('\nLer o que estava guardado')
{
  const bom = JSON.stringify(acrescentar(desenhoVazio(), traco([[0.1, 0.2], [0.3, 0.4]])))
  const lido = lerDesenho(bom)
  conferir('o desenho salvo volta inteiro', lido.tracos.length === 1)
  conferir('com os pontos no lugar', lido.tracos[0].pontos[1].join() === '0.3,0.4')
  conferir('e a borracha preservada', lerDesenho(JSON.stringify(acrescentar(desenhoVazio(), traco([[0, 0]], true)))).tracos[0].apagador)

  // Nada aqui pode lancar: o mapa tem que abrir de qualquer jeito.
  const ruins = [
    null,
    '',
    'não é json',
    '{',
    '42',
    'null',
    '[]',
    '{"versao":1}',
    '{"versao":1,"tracos":"nada"}',
    '{"tracos":[]}',
  ]
  conferir(
    'entrada estragada vira desenho vazio, sem lançar',
    ruins.every((r) => lerDesenho(r as string | null).tracos.length === 0),
  )
  conferir(
    'e sempre com a versão de hoje',
    ruins.every((r) => lerDesenho(r as string | null).versao === VERSAO_DESENHO),
  )

  // Formato futuro: melhor comecar limpo do que desenhar algo torto.
  conferir(
    'desenho de versão futura é descartado',
    lerDesenho(JSON.stringify({ versao: VERSAO_DESENHO + 1, tracos: [traco([[0, 0]])] })).tracos
      .length === 0,
  )

  // Traco quebrado no meio de tracos bons nao pode levar os outros junto.
  const misturado = JSON.stringify({
    versao: VERSAO_DESENHO,
    tracos: [
      traco([[0.1, 0.1]]),
      { cor: '#fff' },
      null,
      { cor: '#fff', espessura: 1, apagador: false, pontos: [['a', 'b']] },
      { cor: '#fff', espessura: 1, apagador: false, pontos: [] },
      traco([[0.9, 0.9]]),
    ],
  })
  const salvos = lerDesenho(misturado)
  conferir('os traços bons sobrevivem ao lixo', salvos.tracos.length === 2, String(salvos.tracos.length))
  conferir(
    'e são os certos',
    salvos.tracos[0].pontos[0].join() === '0.1,0.1' && salvos.tracos[1].pontos[0].join() === '0.9,0.9',
  )
}

console.log('\nPaleta e espessuras')
{
  conferir('há cores para escolher', CORES.length >= 4)
  conferir('todas com nome e valor', CORES.every((c) => c.nome.length > 2 && /^#[0-9a-f]{6}$/i.test(c.valor)))
  conferir('sem cor repetida', new Set(CORES.map((c) => c.valor)).size === CORES.length)

  conferir('há três espessuras', ESPESSURAS.length === 3)
  conferir(
    'em ordem crescente',
    ESPESSURAS.every((e, i) => i === 0 || e.valor > ESPESSURAS[i - 1].valor),
  )
  // Fracao da largura da imagem, e nao pixel: e o que faz o traco acompanhar o
  // zoom em vez de virar um fiapo quando o mapa e ampliado.
  conferir(
    'todas são frações pequenas da largura',
    ESPESSURAS.every((e) => e.valor > 0 && e.valor < 0.05),
  )
}

console.log(falhas === 0 ? '\nO desenho do mapa confere.\n' : `\n${falhas} verificação(ões) falharam.\n`)
process.exit(falhas === 0 ? 0 : 1)
