/**
 * Esvazia o dist/ antes de um build.
 *
 * O `emptyOutDir` do Vite nao esta dando conta nesta pasta, e o `fs.rmSync` do
 * Node tambem nao: os dois retornam sucesso e os arquivos continuam la. O
 * resultado era um dist acumulando assets de builds antigos sem ninguem
 * perceber, ate aparecerem dentro dos instaladores.
 *
 * Entao aqui nao se confia no retorno de nada: apaga, confere, e se sobrou,
 * tenta pelo comando do proprio sistema — que funciona onde o Node falhou.
 *
 * Uso:  node scripts/limpar_dist.mjs [--exigir]
 *       --exigir  falha se sobrar arquivo, em vez de so avisar. E o que os
 *                 empacotamentos usam: instalador com asset velho e defeito.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, rmSync, statSync } from 'node:fs'
import { join } from 'node:path'

const ALVO = 'dist'
const EXIGIR = process.argv.includes('--exigir')

/** Todos os arquivos abaixo da pasta, em qualquer profundidade. */
function arquivosDe(pasta) {
  const saida = []
  for (const nome of readdirSync(pasta)) {
    const caminho = join(pasta, nome)
    if (statSync(caminho).isDirectory()) saida.push(...arquivosDe(caminho))
    else saida.push(caminho)
  }
  return saida
}

function sobraram() {
  return existsSync(ALVO) ? arquivosDe(ALVO) : []
}

/** A remocao do sistema operacional, para quando a do Node nao pegou. */
function apagarPeloSistema() {
  try {
    if (process.platform === 'win32') {
      execFileSync(
        'powershell',
        ['-NoProfile', '-Command', `Remove-Item -Path '${ALVO}' -Recurse -Force`],
        { stdio: 'ignore' },
      )
    } else {
      execFileSync('rm', ['-rf', ALVO], { stdio: 'ignore' })
    }
  } catch {
    // O que importa e a conferencia adiante, nao o codigo de saida daqui.
  }
}

if (!existsSync(ALVO)) process.exit(0)

const antes = sobraram().length
rmSync(ALVO, { recursive: true, force: true })

if (sobraram().length > 0) apagarPeloSistema()

const presos = sobraram()
const apagados = antes - presos.length
if (apagados > 0) console.log(`  dist limpo: ${apagados} arquivo(s) removido(s).`)

if (presos.length > 0) {
  const conta = `${presos.length} arquivo(s) do dist não puderam ser removidos`
  const causa =
    'Normalmente é algum processo segurando a pasta: feche o "npm run mesa", o app do\n' +
    '  Historiador, ou um explorador de arquivos aberto no dist, e rode de novo.'

  for (const p of presos.slice(0, 5)) console.error(`    ${p}`)

  if (EXIGIR) {
    console.error(`\n  ${conta}.\n  ${causa}`)
    console.error('\n  Empacotar assim colocaria assets antigos dentro do instalador.\n')
    process.exit(1)
  }

  console.warn(`\n  Aviso: ${conta}.\n  ${causa}`)
  console.warn('  O build funciona, mas o dist fica com arquivos velhos sobrando.\n')
}
