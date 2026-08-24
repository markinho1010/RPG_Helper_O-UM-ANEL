import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'

/**
 * Duas aplicacoes, um repositorio.
 *
 * `jogador.html` e autonomo: nao fala com servidor nenhum, e por isso pode ser
 * copiado para qualquer lugar. `historiador.html` depende do servidor da mesa.
 * `index.html` e so a porta de entrada que aponta para os dois.
 */
// A versao vem do package.json para nao haver duas fontes dela: o instalador ja
// tira o numero de la, e a tela precisa mostrar o mesmo.
const pacote = JSON.parse(readFileSync(resolve(__dirname, 'package.json'), 'utf8'))

export default defineConfig({
  define: {
    __VERSAO__: JSON.stringify(pacote.version),
  },
  // Caminhos relativos, e nao absolutos.
  //
  // O app do jogador e aberto por file:// dentro do Electron. Com o padrao do
  // Vite os assets sairiam como `/assets/…`, que sob file:// aponta para a raiz
  // do disco — a pagina abre em branco, sem erro visivel. Relativo funciona nos
  // dois casos, file:// e servido por HTTP.
  base: './',
  plugins: [react()],
  server: {
    // 0.0.0.0 para os jogadores acessarem pela rede local
    host: true,
    port: 5173,
    proxy: {
      '/api': 'http://localhost:8787',
      '/ws': { target: 'ws://localhost:8787', ws: true },
    },
  },
  build: {
    outDir: 'dist',
    // Sem isto o dist acumula os assets de builds antigos.
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: resolve(__dirname, 'index.html'),
        jogador: resolve(__dirname, 'jogador.html'),
        historiador: resolve(__dirname, 'historiador.html'),
      },
    },
  },
})
