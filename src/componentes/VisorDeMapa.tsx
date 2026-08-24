/**
 * Visor dos mapas da campanha, com zoom e arrasto.
 *
 * As imagens saem do PDF do livro por scripts/extrair_mapas.py e ficam em
 * public/mapas/. Se o arquivo nao estiver la, o visor explica como gera-lo em
 * vez de mostrar uma imagem quebrada.
 */
import { useEffect, useRef, useState } from 'react'
import CamadaDeDesenho from './CamadaDeDesenho'
import type { Ferramenta } from './CamadaDeDesenho'
import {
  CORES,
  ESPESSURAS,
  acrescentar,
  chaveDoDesenho,
  desenhoVazio,
  desfazer,
  lerDesenho,
  temAlgoParaGuardar,
} from '../nucleo/desenhoMapa'
import type { Desenho } from '../nucleo/desenhoMapa'
import './visor-mapa.css'

interface Mapa {
  arquivo: string
  nome: string
  descricao: string
}

/** Os dois mapas do livro. O indice em public/mapas/mapas.json traz o mesmo. */
export const MAPA_DOS_JOGADORES = './mapas/mapa-dos-jogadores.jpg'
const MAPAS: Mapa[] = [
  {
    arquivo: './mapas/mapa-da-jornada.jpg',
    nome: 'Mapa da Jornada',
    descricao: 'Com a grade hexagonal, as cores das regiões e as Áreas Perigosas numeradas.',
  },
  {
    arquivo: './mapas/mapa-dos-jogadores.jpg',
    nome: 'Mapa dos Jogadores',
    descricao: 'Eriador com os nomes em inglês e em português, sem a grade.',
  },
]

const ZOOM_MIN = 0.4
const ZOOM_MAX = 6

export default function VisorDeMapa({
  apenas,
  titulo = 'Mapa da campanha',
}: {
  /**
   * Quais mapas mostrar. O app do jogador recebe só o Mapa dos Jogadores: o da
   * Jornada traz a grade hexagonal e as Áreas Perigosas numeradas, que são
   * informação do Historiador.
   */
  apenas?: string[]
  titulo?: string
} = {}) {
  const mapasVisiveis = apenas ? MAPAS.filter((m) => apenas.includes(m.arquivo)) : MAPAS
  const [aberto, setAberto] = useState(false)
  const [qual, setQual] = useState(0)
  const [zoom, setZoom] = useState(1)
  const [deslocamento, setDeslocamento] = useState({ x: 0, y: 0 })
  const [faltando, setFaltando] = useState(false)
  const [expandido, setExpandido] = useState(false)
  const arrasto = useRef<{ x: number; y: number; dx: number; dy: number } | null>(null)

  // Ferramentas de desenho. 'mover' é o estado normal: arrastar o mapa.
  const [ferramenta, setFerramenta] = useState<Ferramenta>('mover')
  const [cor, setCor] = useState(CORES[1].valor)
  const [espessura, setEspessura] = useState(ESPESSURAS[1].valor)
  const [desenho, setDesenho] = useState<Desenho>(desenhoVazio())
  const [tamanhoDaImagem, setTamanhoDaImagem] = useState<{ largura: number; altura: number } | null>(
    null,
  )

  const mapa = mapasVisiveis[qual] ?? mapasVisiveis[0]

  const reiniciar = () => {
    setZoom(1)
    setDeslocamento({ x: 0, y: 0 })
  }

  // Um desenho por mapa: trocar de mapa troca a folha, não continua na mesma.
  useEffect(() => {
    if (!mapa) return
    try {
      setDesenho(lerDesenho(localStorage.getItem(chaveDoDesenho(mapa.arquivo))))
    } catch {
      setDesenho(desenhoVazio())
    }
  }, [mapa?.arquivo])

  const guardar = (novo: Desenho) => {
    setDesenho(novo)
    if (!mapa) return
    try {
      const chave = chaveDoDesenho(mapa.arquivo)
      // Um desenho apagado por completo não precisa ocupar uma chave.
      if (temAlgoParaGuardar(novo)) localStorage.setItem(chave, JSON.stringify(novo))
      else localStorage.removeItem(chave)
    } catch (erro) {
      // Cota estourada ou modo privado: o desenho da sessão continua na tela,
      // mas não vai sobreviver a um recarregamento.
      console.error('Não foi possível guardar o desenho do mapa:', erro)
    }
  }

  // Esc fecha a visao expandida.
  useEffect(() => {
    if (!expandido) return
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && setExpandido(false)
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [expandido])

  const aoRolar = (e: React.WheelEvent) => {
    e.preventDefault()
    setZoom((z) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z * (e.deltaY < 0 ? 1.15 : 1 / 1.15))))
  }

  const comecarArrasto = (e: React.MouseEvent) => {
    // Com lápis ou borracha na mão, arrastar é desenhar — não mover o mapa.
    if (ferramenta !== 'mover') return
    arrasto.current = { x: e.clientX, y: e.clientY, dx: deslocamento.x, dy: deslocamento.y }
  }

  const arrastar = (e: React.MouseEvent) => {
    const a = arrasto.current
    if (!a) return
    setDeslocamento({ x: a.dx + (e.clientX - a.x), y: a.dy + (e.clientY - a.y) })
  }

  const soltar = () => {
    arrasto.current = null
  }

  const controles = (
    <div className="mapa-controles">
      {mapasVisiveis.length > 1 && mapasVisiveis.map((m, i) => (
        <button
          key={m.arquivo}
          className={qual === i ? 'botao pequeno' : 'botao claro pequeno'}
          onClick={() => {
            setQual(i)
            setFaltando(false)
            reiniciar()
          }}
        >
          {m.nome}
        </button>
      ))}
      <span className="espaco" />
      <button className="botao claro pequeno" onClick={() => setZoom((z) => Math.max(ZOOM_MIN, z / 1.3))}>
        −
      </button>
      <span className="mapa-zoom">{Math.round(zoom * 100)}%</span>
      <button className="botao claro pequeno" onClick={() => setZoom((z) => Math.min(ZOOM_MAX, z * 1.3))}>
        +
      </button>
      <button className="botao claro pequeno" onClick={reiniciar}>
        centralizar
      </button>
      <button className="botao claro pequeno" onClick={() => setExpandido((v) => !v)}>
        {expandido ? 'reduzir' : 'tela cheia'}
      </button>
    </div>
  )

  const lapiseira = (
    <div className="mapa-ferramentas">
      <div className="grupo-ferramenta">
        {(
          [
            ['mover', 'mover', 'Arrastar o mapa'],
            ['lapis', 'lápis', 'Desenhar sobre o mapa'],
            ['borracha', 'borracha', 'Apagar o que foi desenhado'],
          ] as const
        ).map(([id, rotulo, titulo]) => (
          <button
            key={id}
            className={ferramenta === id ? 'botao pequeno' : 'botao claro pequeno'}
            title={titulo}
            onClick={() => setFerramenta(id)}
          >
            {rotulo}
          </button>
        ))}
      </div>

      {/* A cor e a espessura não fazem sentido com a borracha escolhida. */}
      {ferramenta === 'lapis' && (
        <>
          <div className="grupo-ferramenta cores">
            {CORES.map((c) => (
              <button
                key={c.valor}
                className={`tinta ${cor === c.valor ? 'ativa' : ''}`}
                style={{ background: c.valor }}
                title={c.nome}
                aria-label={c.nome}
                onClick={() => setCor(c.valor)}
              />
            ))}
          </div>

          <div className="grupo-ferramenta">
            {ESPESSURAS.map((e) => (
              <button
                key={e.valor}
                className={espessura === e.valor ? 'botao pequeno' : 'botao claro pequeno'}
                onClick={() => setEspessura(e.valor)}
              >
                {e.nome}
              </button>
            ))}
          </div>
        </>
      )}

      <span className="espaco" />

      <button
        className="botao claro pequeno"
        disabled={desenho.tracos.length === 0}
        onClick={() => guardar(desfazer(desenho))}
      >
        desfazer
      </button>
      <button
        className="botao claro pequeno perigo"
        disabled={desenho.tracos.length === 0}
        onClick={() => {
          if (confirm('Apagar tudo o que foi desenhado neste mapa?')) guardar(desenhoVazio())
        }}
      >
        limpar
      </button>
    </div>
  )

  const tela = (
    <div
      className="mapa-tela"
      onWheel={aoRolar}
      onMouseDown={comecarArrasto}
      onMouseMove={arrastar}
      onMouseUp={soltar}
      onMouseLeave={soltar}
    >
      {faltando ? (
        <div className="mapa-ausente">
          <strong>O mapa ainda não foi extraído</strong>
          <p>
            Os mapas saem do PDF do livro. Com o PDF na raiz do projeto, rode:
          </p>
          <code>pip install pymupdf</code>
          <code>python scripts/extrair_mapas.py</code>
          <p className="tenue">
            Você também pode largar qualquer imagem em <code>public/mapas/</code> com o nome
            esperado, se preferir usar um mapa seu.
          </p>
        </div>
      ) : (
        <div
          className="mapa-camadas"
          style={{
            transform: `translate(${deslocamento.x}px, ${deslocamento.y}px) scale(${zoom})`,
          }}
        >
          <img
            src={mapa.arquivo}
            alt={mapa.nome}
            draggable={false}
            onError={() => setFaltando(true)}
            onLoad={(e) =>
              setTamanhoDaImagem({
                largura: e.currentTarget.naturalWidth,
                altura: e.currentTarget.naturalHeight,
              })
            }
          />
          <CamadaDeDesenho
            desenho={desenho}
            ferramenta={ferramenta}
            cor={cor}
            espessura={espessura}
            tamanhoDaImagem={tamanhoDaImagem}
            aoTerminarTraco={(traco) => guardar(acrescentar(desenho, traco))}
          />
        </div>
      )}
    </div>
  )

  return (
    <section className="painel mapa-painel">
      <header>
        <h3>{titulo}</h3>
        <button className="botao claro pequeno direita" onClick={() => setAberto((v) => !v)}>
          {aberto ? 'recolher' : 'abrir'}
        </button>
      </header>

      {aberto && (
        <>
          {controles}
          {lapiseira}
          <p className="tenue mapa-descricao">
            {mapa.descricao} Arraste para mover, use a roda do mouse para ampliar.
          </p>
          {tela}
        </>
      )}

      {expandido && (
        <div className="mapa-cortina" onClick={(e) => e.target === e.currentTarget && setExpandido(false)}>
          <div className="mapa-expandido">
            {controles}
            {lapiseira}
            {tela}
          </div>
        </div>
      )}
    </section>
  )
}
