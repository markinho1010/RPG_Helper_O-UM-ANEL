/**
 * Confere que as duas aplicacoes realmente desenham.
 *
 * Existe uma falha que nao aparece em nenhum outro teste: a janela abre, o
 * titulo esta certo, o processo vive — e a pagina esta em branco, porque um
 * asset nao carregou. Foi o que aconteceu quando os caminhos do Vite saiam
 * absolutos e o Electron abria o app do jogador por file://: `/assets/…` virava
 * a raiz do disco, e nada reclamava.
 *
 * Entao aqui nao basta abrir. Cada janela e carregada de verdade, e depois se
 * pergunta a propria pagina se o React montou alguma coisa dentro do #root.
 * Erros de console e recursos que falharam ao carregar tambem sao coletados.
 *
 * Roda sem janela visivel. Uso:  npm run conferir-apps
 */
const { app, BrowserWindow } = require('electron')
const { join } = require('node:path')
const { pathToFileURL } = require('node:url')

const RAIZ = join(__dirname, '..')
let falhas = 0

function conferir(nome, condicao, detalhe = '') {
  if (condicao) {
    console.log(`  ok    ${nome}`)
  } else {
    falhas++
    console.log(`  FALHA ${nome} ${detalhe}`)
  }
}

/** Abre uma pagina escondida e devolve o que aconteceu nela. */
async function abrir(endereco) {
  const janela = new BrowserWindow({
    show: false,
    width: 1400,
    height: 900,
    webPreferences: { nodeIntegration: false, contextIsolation: true },
  })

  const problemas = []
  janela.webContents.on('console-message', (evento) => {
    if (evento.level === 'error') problemas.push(`console: ${evento.message}`)
  })
  janela.webContents.on('did-fail-load', (_e, codigo, descricao, url) => {
    problemas.push(`não carregou (${codigo} ${descricao}): ${url}`)
  })
  janela.webContents.session.webRequest.onErrorOccurred((detalhes) => {
    problemas.push(`recurso falhou: ${detalhes.url} (${detalhes.error})`)
  })

  try {
    await janela.loadURL(endereco)
  } catch (erro) {
    problemas.push(`loadURL: ${erro.message}`)
  }

  // Dá ao React o tempo de montar antes de perguntar.
  await new Promise((r) => setTimeout(r, 1500))

  const visao = await janela.webContents
    .executeJavaScript(
      `(() => {
         const raiz = document.getElementById('root')
         return {
           filhos: raiz ? raiz.children.length : -1,
           texto: (document.body.innerText || '').trim().slice(0, 400),
           folhas: document.styleSheets.length,
         }
       })()`,
    )
    .catch((erro) => ({ filhos: -1, texto: '', folhas: 0, erro: erro.message }))

  janela.destroy()
  return { ...visao, problemas }
}

/**
 * Quantas imagens a pagina carregou, e quais falharam.
 *
 * `naturalWidth === 0` depois do load e o sinal de que o arquivo nao veio —
 * `<img>` nao lanca erro nem deixa rastro no console para caminho errado.
 */
async function medirImagens(endereco) {
  const janela = new BrowserWindow({ show: false, width: 1400, height: 900 })
  await janela.loadURL(endereco).catch(() => {})
  await new Promise((r) => setTimeout(r, 2000))

  const visao = await janela.webContents
    .executeJavaScript(
      `(() => {
         const imgs = [...document.images]
         return {
           total: imgs.length,
           quebradas: imgs.filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.src),
         }
       })()`,
    )
    .catch(() => ({ total: 0, quebradas: ['não foi possível ler a página'] }))

  janela.destroy()
  return visao
}

async function principal() {
  const arquivo = (nome) => pathToFileURL(join(RAIZ, 'dist', nome)).href

  console.log('\nFicha do Jogador (aberta por file://, como no aplicativo)')
  {
    const r = await abrir(arquivo('jogador.html'))
    conferir('nenhum recurso falhou', r.problemas.length === 0, r.problemas.join(' | '))
    conferir('o React montou dentro do #root', r.filhos > 0, `filhos=${r.filhos}`)
    conferir('a folha de estilo carregou', r.folhas > 0, `folhas=${r.folhas}`)
    conferir('a página tem texto', r.texto.length > 40, JSON.stringify(r.texto.slice(0, 80)))
    // Se os assets nao carregarem, o corpo fica vazio e nada disto aparece.
    // innerText vem com o texto ja transformado pelo CSS, que deixa os titulos
    // em maiusculas — por isso a comparacao ignora a caixa.
    const semCaixa = r.texto.toLowerCase()
    conferir(
      'e é mesmo a tela do jogador',
      semCaixa.includes('meus heróis') || semCaixa.includes('escolha sua ficha'),
      JSON.stringify(r.texto.slice(0, 120)),
    )
  }

  console.log('\nAssistente de criação (onde ficam as ilustrações)')
  {
    // O app do jogador usa HashRouter, entao a etapa de Cultura e alcancavel
    // pela URL — e e la que as imagens sao carregadas.
    const r = await abrir(arquivo('jogador.html') + '#/criar')
    conferir('nenhum recurso falhou', r.problemas.length === 0, r.problemas.join(' | '))
    conferir('a tela do assistente montou', r.filhos > 0, `filhos=${r.filhos}`)

    const imagens = await medirImagens(arquivo('jogador.html') + '#/criar')
    conferir('há ilustrações de Cultura na tela', imagens.total > 0, `total=${imagens.total}`)
    conferir(
      'e todas carregaram de verdade',
      imagens.quebradas.length === 0,
      imagens.quebradas.join(' | '),
    )
  }

  console.log('\nPorta de entrada')
  {
    const r = await abrir(arquivo('index.html'))
    conferir('nenhum recurso falhou', r.problemas.length === 0, r.problemas.join(' | '))
    const semCaixa = r.texto.toLowerCase()
    conferir(
      'aponta para as duas aplicações',
      semCaixa.includes('historiador') && semCaixa.includes('jogador'),
      JSON.stringify(r.texto.slice(0, 120)),
    )
  }

  console.log(
    falhas === 0
      ? '\nAs aplicações desenham.\n'
      : `\n${falhas} verificação(ões) falharam.\n`,
  )
  app.exit(falhas === 0 ? 0 : 1)
}

// Sem isto o Electron encerra sozinho ao fechar a primeira janela, e as
// verificacoes seguintes nunca rodam — sem erro nenhum, so silencio.
app.on('window-all-closed', () => {})

app.whenReady().then(principal)
