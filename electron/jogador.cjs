/**
 * O aplicativo do jogador.
 *
 * E so uma janela sobre a pagina estatica: esta ponta nao tem servidor, nao
 * abre porta e nao fala com a rede. A ficha fica no armazenamento local desta
 * instalacao, e sai daqui apenas quando o jogador exporta um arquivo.
 *
 * Por isso a janela e criada sem integracao com o Node e com o isolamento
 * ligado — a pagina nao precisa de nada disso, e desligar reduz o que um
 * arquivo importado poderia alcancar.
 */
const { app, BrowserWindow, shell, Menu } = require('electron')
const { join } = require('node:path')

function criarJanela() {
  const janela = new BrowserWindow({
    width: 1500,
    height: 950,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#241d15',
    title: 'O Um Anel — Ficha do Jogador',
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  })

  // Evita a janela branca enquanto o React monta.
  janela.once('ready-to-show', () => janela.show())

  // Qualquer link para fora abre no navegador do sistema, nunca numa janela
  // do aplicativo sem barra de endereco.
  janela.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  janela.loadFile(join(__dirname, '..', 'dist', 'jogador.html'))
  return janela
}

// O menu padrao do Electron e em ingles e cheio de coisa que nao se aplica.
function montarMenu() {
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      {
        label: 'Ficha',
        submenu: [
          { role: 'reload', label: 'Recarregar' },
          { type: 'separator' },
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

app.whenReady().then(() => {
  montarMenu()
  criarJanela()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) criarJanela()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
