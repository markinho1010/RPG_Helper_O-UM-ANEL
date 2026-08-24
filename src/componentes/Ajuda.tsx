/**
 * Dicas de ajuda para jogadores iniciantes.
 *
 * `<Dica termo="resistencia" />` mostra um marcador discreto que, ao receber o
 * mouse ou o foco do teclado, abre um cartao com a explicacao do campo. Os
 * textos vem de src/catalogo/ajuda.json, que segue o Glossario de Termos do
 * Jogo do livro (p. 24 e 25).
 *
 * `<Envolver termo="pericias">…</Envolver>` faz a mesma coisa sem o marcador,
 * usando o proprio elemento como area de hover — util em listas densas.
 *
 * O cartao e desenhado num portal preso ao body para nao ser cortado por
 * `overflow` nem brigar por z-index com os paineis.
 */
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import ajuda from '../catalogo/ajuda.json'
import './ajuda.css'

type Verbete = { titulo: string; texto: string; regra: string }
const VERBETES = ajuda.verbetes as Record<string, Verbete>

const AjudaContexto = createContext<{ ativa: boolean; alternar: () => void }>({
  ativa: true,
  alternar: () => {},
})

export function ProvedorAjuda({ children }: { children: ReactNode }) {
  const [ativa, setAtiva] = useState(() => localStorage.getItem('ajudaAtiva') !== 'nao')
  const alternar = useCallback(() => {
    setAtiva((v) => {
      localStorage.setItem('ajudaAtiva', v ? 'nao' : 'sim')
      return !v
    })
  }, [])
  return <AjudaContexto.Provider value={{ ativa, alternar }}>{children}</AjudaContexto.Provider>
}

export function useAjuda() {
  return useContext(AjudaContexto)
}

/** Interruptor para quem ja conhece as regras desligar as dicas. */
export function BotaoAjuda() {
  const { ativa, alternar } = useAjuda()
  return (
    <button
      className={`botao ${ativa ? '' : 'claro'} botao-ajuda`}
      onClick={alternar}
      title={ativa ? 'Desligar as dicas de regras' : 'Ligar as dicas de regras'}
      aria-pressed={ativa}
    >
      <span className="botao-ajuda-icone">?</span>
      {ativa ? 'Dicas ligadas' : 'Dicas desligadas'}
    </button>
  )
}

interface ConteudoDica {
  titulo?: string
  texto?: string
  regra?: string
}

function resolver(termo: string | undefined, manual: ConteudoDica): Verbete | null {
  const base = termo ? VERBETES[termo] : undefined
  const titulo = manual.titulo ?? base?.titulo
  const texto = manual.texto ?? base?.texto
  if (!titulo && !texto) return null
  return {
    titulo: titulo ?? '',
    texto: texto ?? '',
    regra: manual.regra ?? base?.regra ?? '',
  }
}

/** Posiciona o cartao perto do gatilho, virando para cima ou para os lados quando falta espaco. */
function posicionar(gatilho: DOMRect) {
  const largura = Math.min(340, window.innerWidth - 24)
  const margem = 12
  const acimaTemEspaco = gatilho.top > window.innerHeight - gatilho.bottom
  let esquerda = gatilho.left + gatilho.width / 2 - largura / 2
  esquerda = Math.max(margem, Math.min(esquerda, window.innerWidth - largura - margem))
  return {
    largura,
    esquerda,
    topo: acimaTemEspaco ? undefined : gatilho.bottom + 8,
    base: acimaTemEspaco ? window.innerHeight - gatilho.top + 8 : undefined,
  }
}

function Cartao({ verbete, gatilho }: { verbete: Verbete; gatilho: DOMRect }) {
  const pos = posicionar(gatilho)
  return createPortal(
    <div
      role="tooltip"
      className="cartao-dica"
      style={{
        width: pos.largura,
        left: pos.esquerda,
        top: pos.topo,
        bottom: pos.base,
      }}
    >
      {verbete.titulo && <strong className="cartao-dica-titulo">{verbete.titulo}</strong>}
      {verbete.texto && <p className="cartao-dica-texto">{verbete.texto}</p>}
      {verbete.regra && <p className="cartao-dica-regra">{verbete.regra}</p>}
    </div>,
    document.body,
  )
}

/** Logica compartilhada entre o marcador e o envolvente. */
function useGatilho(ativa: boolean) {
  const alvo = useRef<HTMLElement | null>(null)
  const [rect, setRect] = useState<DOMRect | null>(null)

  const abrir = useCallback(() => {
    if (!ativa || !alvo.current) return
    setRect(alvo.current.getBoundingClientRect())
  }, [ativa])
  const fechar = useCallback(() => setRect(null), [])

  useEffect(() => {
    if (!rect) return
    // Rolar ou redimensionar deixaria o cartao orfao no lugar errado.
    const sair = () => setRect(null)
    window.addEventListener('scroll', sair, true)
    window.addEventListener('resize', sair)
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && sair()
    window.addEventListener('keydown', tecla)
    return () => {
      window.removeEventListener('scroll', sair, true)
      window.removeEventListener('resize', sair)
      window.removeEventListener('keydown', tecla)
    }
  }, [rect])

  return { alvo, rect, abrir, fechar }
}

export function Dica({
  termo,
  titulo,
  texto,
  regra,
}: { termo?: string } & ConteudoDica) {
  const { ativa } = useAjuda()
  const { alvo, rect, abrir, fechar } = useGatilho(ativa)
  const id = useId()
  const verbete = resolver(termo, { titulo, texto, regra })
  if (!verbete || !ativa) return null

  return (
    <>
      <button
        ref={alvo as React.RefObject<HTMLButtonElement>}
        type="button"
        className="marca-dica"
        aria-label={`O que é ${verbete.titulo}`}
        aria-describedby={rect ? id : undefined}
        onMouseEnter={abrir}
        onMouseLeave={fechar}
        onFocus={abrir}
        onBlur={fechar}
        onClick={(e) => {
          e.preventDefault()
          rect ? fechar() : abrir()
        }}
      >
        ?
      </button>
      {rect && <Cartao verbete={verbete} gatilho={rect} />}
    </>
  )
}

export function Envolver({
  termo,
  titulo,
  texto,
  regra,
  children,
  className,
}: { termo?: string; children: ReactNode; className?: string } & ConteudoDica) {
  const { ativa } = useAjuda()
  const { alvo, rect, abrir, fechar } = useGatilho(ativa)
  const verbete = resolver(termo, { titulo, texto, regra })

  // Com as dicas desligadas o <span> ainda precisa existir quando carrega
  // classes de layout (.pontos, .atributo-na): sem ele a linha se desmonta.
  if (!verbete || !ativa) {
    return className ? <span className={className}>{children}</span> : <>{children}</>
  }

  return (
    <>
      <span
        ref={alvo as React.RefObject<HTMLSpanElement>}
        className={className ? `${className} tem-dica` : 'tem-dica'}
        onMouseEnter={abrir}
        onMouseLeave={fechar}
        onFocusCapture={abrir}
        onBlurCapture={fechar}
      >
        {children}
      </span>
      {rect && <Cartao verbete={verbete} gatilho={rect} />}
    </>
  )
}
