/**
 * O aplicativo do Historiador.
 *
 * Diferente do app do jogador, este sobe o servidor de mesa dentro de si — e
 * ele que guarda combate, jornada, anotacoes e rolagens entre uma sessao e
 * outra. A janela entao carrega a pagina pelo proprio servidor (http://…), e
 * nao por arquivo, para o WebSocket encontrar o endereco certo sem gambiarra.
 *
 * O servidor escuta so em 127.0.0.1 (uso pessoal do Historiador): ninguem da
 * rede local enxerga a mesa, e o menu de endereco para jogadores fica desligado.
 */
const { app, BrowserWindow, dialog, shell, Menu, clipboard } = require('electron')
const { join } = require('node:path')
const { pathToFileURL } = require('node:url')
const { mkdirSync } = require('node:fs')
const { networkInterfaces } = require('node:os')
const { createConnection } = require('node:net')

const PORTA = Number(process.env.PORT) || 8787

/**
 * Empacotado, o codigo fica em resources/app (so leitura) e os dados na pasta
 * do usuario. Em desenvolvimento, os dois ficam no repositorio.
 */
function caminhos() {
  const empacotado = app.isPackaged
  const raiz = empacotado ? join(process.resourcesPath, 'app') : join(__dirname, '..')
  const dados = empacotado ? join(app.getPath('userData'), 'dados') : join(raiz, 'dados')
  return { raiz, dados }
}

function enderecosLocais() {
  const saida = []
  for (const lista of Object.values(networkInterfaces())) {
    for (const iface of lista ?? []) {
      if (iface.family === 'IPv4' && !iface.internal) saida.push(iface.address)
    }
  }
  return saida
}

/**
 * Se alguem ja responde nessa porta.
 *
 * O erro de `listen` chega por evento, muito depois de a importacao do servidor
 * resolver — nao da para captura-lo com try/catch em volta dela. Sondar antes e
 * o jeito de transformar "porta ocupada" numa mensagem em vez de um aplicativo
 * que abre e some.
 */
function portaOcupada(porta) {
  return new Promise((resolver) => {
    const tentativa = createConnection({ host: '127.0.0.1', port: porta })
    const responder = (valor) => {
      tentativa.destroy()
      resolver(valor)
    }
    tentativa.on('connect', () => responder(true))
    tentativa.on('error', () => responder(false))
    tentativa.setTimeout(700, () => responder(false))
  })
}

async function subirServidor() {
  if (await portaOcupada(PORTA)) {
    const erro = new Error(`A porta ${PORTA} já está em uso.`)
    erro.code = 'EADDRINUSE'
    throw erro
  }

  const { raiz, dados } = caminhos()
  mkdirSync(dados, { recursive: true })

  // O servidor le estes dois na importacao, entao precisam estar postos antes.
  process.env.OUM_RAIZ = raiz
  process.env.OUM_DADOS = dados
  process.env.PORT = String(PORTA)

  // O bundle e gerado por `npm run construir-servidor`: assim nada de
  // TypeScript precisa ser interpretado dentro do aplicativo.
  //
  // pathToFileURL e nao interpolacao: no Windows, `file://C:/…` faz o `C:` ser
  // lido como nome de servidor, e a importacao falha sem dizer por que.
  await import(pathToFileURL(join(__dirname, 'servidor.mjs')).href)
}

function criarJanela() {
  const janela = new BrowserWindow({
    width: 1600,
    height: 1000,
    minWidth: 1000,
    minHeight: 640,
    backgroundColor: '#241d15',
    title: 'O Um Anel — Historiador',
    show: false,
    webPreferences: { nodeIntegration: false, contextIsolation: true },
  })

  janela.once('ready-to-show', () => janela.show())
  janela.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  janela.loadURL(`http://127.0.0.1:${PORTA}/historiador.html`)
  return janela
}

function montarMenu() {
  // Servidor so em 127.0.0.1: nao ha endereco que os jogadores possam abrir.
  const paraJogadores = []

  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      {
        label: 'Mesa',
        submenu: [
          {
            label: 'Copiar endereço para os jogadores',
            enabled: paraJogadores.length > 0,
            click: () => {
              clipboard.writeText(paraJogadores.join('\n'))
              dialog.showMessageBox({
                type: 'info',
                title: 'Endereço copiado',
                message: 'Os jogadores podem abrir a Ficha do Jogador no navegador:',
                detail:
                  `${paraJogadores.join('\n')}\n\n` +
                  'Isso é opcional — quem tiver o aplicativo da Ficha do Jogador instalado não precisa deste endereço.',
              })
            },
          },
          {
            label: 'Abrir a pasta dos dados',
            click: () => shell.openPath(caminhos().dados),
          },
          { type: 'separator' },
          { role: 'reload', label: 'Recarregar' },
          { role: 'quit', label: 'Sair' },
        ],
      },
      {
        label: 'Editar',
        submenu: [
          { role: 'undo', label: 'Desfazer' },
          { role: 'redo', label: 'Refazer' },
          { type: 'separator' },
          { role: 'cut', label: 'Recortar' },
          { role: 'copy', label: 'Copiar' },
          { role: 'paste', label: 'Colar' },
          { role: 'selectAll', label: 'Selecionar tudo' },
        ],
      },
      {
        label: 'Exibir',
        submenu: [
          { role: 'resetZoom', label: 'Tamanho normal' },
          { role: 'zoomIn', label: 'Aumentar' },
          { role: 'zoomOut', label: 'Diminuir' },
          { type: 'separator' },
          { role: 'togglefullscreen', label: 'Tela cheia' },
          { role: 'toggleDevTools', label: 'Ferramentas de desenvolvedor' },
        ],
      },
    ]),
  )
}

// Duas copias do Historiador brigariam pela porta e pelo mesa.json. A segunda
// so traz a primeira para a frente.
if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    const [janela] = BrowserWindow.getAllWindows()
    if (janela) {
      if (janela.isMinimized()) janela.restore()
      janela.focus()
    }
  })

  app.whenReady().then(async () => {
    try {
      await subirServidor()
    } catch (erro) {
      // Porta ocupada e o caso comum: quase sempre e um `npm run mesa` esquecido
      // num terminal. Dizer isso poupa muito tempo de quem for procurar.
      const ocupada = String(erro?.code) === 'EADDRINUSE' || /EADDRINUSE/.test(String(erro))
      dialog.showErrorBox(
        'Não foi possível iniciar a mesa',
        ocupada
          ? `A porta ${PORTA} já está em uso. Provavelmente há outro servidor da mesa rodando ` +
              '(um "npm run mesa" aberto num terminal, ou outra cópia deste aplicativo). ' +
              'Feche o outro e abra novamente.'
          : `O servidor da mesa não subiu.\n\n${erro?.stack || erro}`,
      )
      app.quit()
      return
    }

    montarMenu()
    criarJanela()

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) criarJanela()
    })
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
}
