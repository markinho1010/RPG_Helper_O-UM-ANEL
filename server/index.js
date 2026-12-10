/**
 * Servidor de mesa. Guarda o estado compartilhado, distribui as mudancas por
 * WebSocket e persiste em dados/mesa.json.
 *
 * As mudancas chegam granulares (um personagem, o combate, a jornada) para que
 * dois jogadores editando fichas diferentes nao sobrescrevam um ao outro.
 */
import express from 'express'
import { WebSocketServer } from 'ws'
import { createServer } from 'node:http'
import { readFileSync, writeFileSync, mkdirSync, existsSync, renameSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { networkInterfaces } from 'node:os'

// Os mesmos modulos que o navegador usa: um so dono para o formato da mesa
// e para as migracoes de ficha. O Node remove os tipos do TypeScript.
import { mesaVazia } from '../src/nucleo/mesaVazia.ts'
import { migrarPersonagem } from '../src/nucleo/migracoes.ts'

const aqui = dirname(fileURLToPath(import.meta.url))

/**
 * Rodando do repositorio, tudo fica um nivel acima de server/. Empacotado, o
 * codigo vai para uma pasta so de leitura e os dados para a pasta do usuario,
 * entao os dois caminhos entram por ambiente.
 */
const raiz = process.env.OUM_RAIZ || join(aqui, '..')
const pastaDados = process.env.OUM_DADOS || join(raiz, 'dados')
const arquivoMesa = join(pastaDados, 'mesa.json')
const PORTA = Number(process.env.PORT) || 8787


/** O catalogo entra por parametro nas migracoes, que nao leem arquivo. */
const ARMAS_CATALOGO = JSON.parse(
  readFileSync(join(raiz, 'src', 'catalogo', 'equipamento.json'), 'utf8'),
).armas

/**
 * As fichas passam pela mesma migracao que o app do jogador e a importacao do
 * Historiador usam. As demais migracoes abaixo sao da mesa, nao da ficha.
 */
function migrarFichas(mesa) {
  mesa.personagens = (mesa.personagens ?? []).map((p) => migrarPersonagem(p, ARMAS_CATALOGO))
  return mesa
}

function migrarSociedade(mesa) {
  const s = mesa.sociedade
  if (s && typeof s.bonusSociedade !== 'number') s.bonusSociedade = 0
  return mesa
}

function migrarJornada(mesa) {
  const j = mesa.jornada
  if (!j) return mesa
  if (typeof j.hexagonosDificeis !== 'number') j.hexagonosDificeis = 0
  if (typeof j.aCavalo !== 'boolean') j.aCavalo = false
  if (typeof j.marchaForcada !== 'boolean') j.marchaForcada = false
  return mesa
}

function migrarOrdemDeAcoes(mesa) {
  if (mesa.combate && !Array.isArray(mesa.combate.agiram)) mesa.combate.agiram = []
  return mesa
}

/**
 * As migracoes correm em ordem sobre a mesa lida do disco. Uma lista, e nao
 * chamadas aninhadas: acrescentar uma nova e so por aqui no fim.
 */
const MIGRACOES = [
  migrarFichas,
  migrarOrdemDeAcoes,
  migrarJornada,
  migrarSociedade,
]

function carregar() {
  if (!existsSync(arquivoMesa)) return mesaVazia()
  try {
    const bruta = { ...mesaVazia(), ...JSON.parse(readFileSync(arquivoMesa, 'utf8')) }
    return MIGRACOES.reduce((mesa, migrar) => migrar(mesa), bruta)
  } catch (erro) {
    console.error('mesa.json ilegível, começando de uma mesa vazia:', erro.message)
    return mesaVazia()
  }
}

let mesa = carregar()
// Grava uma vez na subida para que o arquivo no disco reflita as migracoes,
// mesmo que ninguem edite nada nesta sessao.


/** Grava de forma atomica para nunca deixar um mesa.json truncado. */
let gravacaoPendente = null
function salvar() {
  if (gravacaoPendente) clearTimeout(gravacaoPendente)
  gravacaoPendente = setTimeout(() => {
    gravacaoPendente = null
    try {
      mkdirSync(pastaDados, { recursive: true })
      const temporario = `${arquivoMesa}.tmp`
      writeFileSync(temporario, JSON.stringify(mesa, null, 2), 'utf8')
      renameSync(temporario, arquivoMesa)
    } catch (erro) {
      console.error('Falha ao salvar a mesa:', erro.message)
    }
  }, 400)
}

salvar()

const app = express()
app.use(express.json({ limit: '4mb' }))

app.get('/api/mesa', (_req, res) => res.json(mesa))

app.post('/api/mesa', (req, res) => {
  aplicar(req.body)
  res.json(mesa)
})

const distExiste = existsSync(join(raiz, 'dist'))
if (distExiste) {
  app.use(express.static(join(raiz, 'dist')))

  // Sao duas aplicacoes, nao uma SPA. O Historiador usa rotas do proprio
  // React apenas dentro de historiador.html, e o app do jogador usa hash —
  // entao qualquer caminho desconhecido volta para a porta de entrada, em vez
  // de devolver a aplicacao errada para quem digitou o endereco torto.
  app.get('*', (req, res) => {
    const alvo = req.path.startsWith('/historiador')
      ? 'historiador.html'
      : req.path.startsWith('/jogador')
        ? 'jogador.html'
        : 'index.html'
    res.sendFile(join(raiz, 'dist', alvo))
  })
}

const servidor = createServer(app)
const wss = new WebSocketServer({ server: servidor, path: '/ws' })

function transmitir() {
  const pacote = JSON.stringify({ tipo: 'mesa', mesa })
  for (const cliente of wss.clients) {
    if (cliente.readyState === 1) cliente.send(pacote)
  }
}

function aplicar(acao) {
  if (!acao || typeof acao !== 'object') return

  switch (acao.tipo) {
    case 'personagem': {
      const i = mesa.personagens.findIndex((p) => p.id === acao.personagem.id)
      if (i >= 0) mesa.personagens[i] = acao.personagem
      else mesa.personagens.push(acao.personagem)
      break
    }
    case 'removerPersonagem':
      mesa.personagens = mesa.personagens.filter((p) => p.id !== acao.id)
      break
    case 'combate':
      mesa.combate = acao.combate
      break
    case 'jornada':
      mesa.jornada = acao.jornada
      break
    case 'conselho':
      mesa.conselho = acao.conselho
      break
    case 'sociedade':
      mesa.sociedade = acao.sociedade
      break
    case 'rolagem':
      mesa.rolagens = [acao.rolagem, ...mesa.rolagens].slice(0, 200)
      break
    case 'limparRolagens':
      mesa.rolagens = []
      break
    case 'notas':
      mesa.notasHistoriador = acao.notas
      break
    case 'nome':
      mesa.nome = acao.nome
      break
    case 'mesaInteira':
      mesa = { ...mesaVazia(), ...acao.mesa }
      break
    default:
      return
  }
  salvar()
  transmitir()
}

wss.on('connection', (soquete) => {
  soquete.send(JSON.stringify({ tipo: 'mesa', mesa }))
  soquete.on('message', (bruto) => {
    try {
      aplicar(JSON.parse(bruto.toString()))
    } catch (erro) {
      console.error('Mensagem inválida:', erro.message)
    }
  })
})

function enderecosLocais() {
  const saida = []
  for (const lista of Object.values(networkInterfaces())) {
    for (const iface of lista ?? []) {
      if (iface.family === 'IPv4' && !iface.internal) saida.push(iface.address)
    }
  }
  return saida
}

// Sem isto, porta ocupada derruba o processo com um rastro de pilha que nao
// diz o que fazer. Quase sempre e outro servidor da mesa ainda aberto.
function aoFalharAoSubir(erro) {
  if (erro.code === 'EADDRINUSE') {
    console.error(
      `\n  A porta ${PORTA} já está em uso — provavelmente há outro servidor da mesa ` +
        'aberto (outro terminal, ou o aplicativo do Historiador).\n' +
        `  Feche o outro, ou rode com outra porta:  PORT=8788 npm run mesa\n`,
    )
    process.exit(1)
  }
  throw erro
}

// Nos dois: o `ws` esta grudado no mesmo servidor HTTP e reemite o erro de
// listen nele proprio. Sem o handler aqui, e o WebSocketServer que derruba o
// processo antes de o nosso recado sair.
servidor.on('error', aoFalharAoSubir)
wss.on('error', aoFalharAoSubir)

// Escuta so nesta maquina: o app e um guia pessoal do Historiador, ninguem
// mais (nem a rede de casa) deve enxergar o servidor.
servidor.listen(PORTA, '127.0.0.1', () => {
  const enderecos = enderecosLocais()
  console.log(`\n  O Um Anel — servidor de mesa na porta ${PORTA}`)
  if (distExiste) {
    console.log('\n  Historiador (nesta máquina):')
    console.log(`    http://localhost:${PORTA}/historiador.html`)
    console.log('\n  Ficha do jogador — funciona sozinha, sem este servidor:')
    for (const ip of enderecos) console.log(`    http://${ip}:${PORTA}/jogador.html`)
    console.log(`    http://localhost:${PORTA}/jogador.html  (nesta máquina)`)
  } else {
    console.log('\n  Modo desenvolvimento: a interface está no Vite (porta 5173).')
    for (const ip of enderecos) console.log(`    http://${ip}:5173`)
    console.log('\n  Para a mesa de verdade, rode: npm run mesa')
  }
  console.log(`\n  Estado salvo em: ${arquivoMesa}\n`)
})
