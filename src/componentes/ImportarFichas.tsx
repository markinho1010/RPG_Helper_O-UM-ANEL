/**
 * Abrir um arquivo de fichas.
 *
 * Serve as duas pontas: o Historiador recebendo os herois dos jogadores, e o
 * jogador trazendo de volta a propria ficha noutro computador.
 *
 * Nada entra na mesa sem o Historiador ver antes o que vai acontecer com cada
 * heroi. Importar as cegas e a maneira mais facil de sobrescrever uma ficha
 * que estava em dia e so descobrir no meio da sessao.
 */
import { useRef, useState } from 'react'
import { lerArquivoDeFichas, planejarImportacao, resumoDaChegada } from '../nucleo/ficha'
import type { Chegada } from '../nucleo/ficha'
import { ARMAS } from '../nucleo/regras'
import type { Personagem } from '../nucleo/tipos'
import { haQuantoTempo } from './arquivo'
import './importar-fichas.css'

interface Previa {
  arquivo: string
  chegadas: Chegada[]
  exportadoEm: string | null
  descartadas: number
}

export default function ImportarFichas({
  naMesa,
  aoImportar,
  titulo = 'Importar fichas',
  ajuda,
}: {
  naMesa: Personagem[]
  aoImportar: (personagens: Personagem[]) => void
  titulo?: string
  ajuda?: string
}) {
  const entrada = useRef<HTMLInputElement>(null)
  const [previa, setPrevia] = useState<Previa | null>(null)
  const [problema, setProblema] = useState<string | null>(null)
  const [feito, setFeito] = useState<string | null>(null)

  const escolher = async (arquivo: File) => {
    setProblema(null)
    setFeito(null)
    setPrevia(null)

    const texto = await arquivo.text()
    const leitura = lerArquivoDeFichas(texto, ARMAS)
    if (!leitura.ok) {
      setProblema(leitura.problema)
      return
    }

    setPrevia({
      arquivo: arquivo.name,
      chegadas: planejarImportacao(leitura.personagens, naMesa),
      exportadoEm: leitura.exportadoEm,
      descartadas: leitura.descartadas,
    })
  }

  const confirmar = () => {
    if (!previa) return
    // As identicas nao precisam ser gravadas de novo.
    const aplicar = previa.chegadas.filter((c) => c.destino !== 'identico').map((c) => c.personagem)
    aoImportar(aplicar)
    setFeito(
      aplicar.length === 0
        ? 'Nada mudou: as fichas do arquivo já estavam iguais na mesa.'
        : `${aplicar.length} ficha(s) importada(s).`,
    )
    setPrevia(null)
  }

  const cancelar = () => {
    setPrevia(null)
    setProblema(null)
  }

  const quando = previa ? haQuantoTempo(previa.exportadoEm) : null

  return (
    <section className="painel importar-fichas">
      <header>
        <h3>{titulo}</h3>
      </header>

      {ajuda && (
        <p className="tenue" style={{ marginTop: 0 }}>
          {ajuda}
        </p>
      )}

      <input
        ref={entrada}
        type="file"
        accept="application/json,.json"
        style={{ display: 'none' }}
        onChange={(e) => {
          const arquivo = e.target.files?.[0]
          if (arquivo) escolher(arquivo)
          // Zera para o mesmo arquivo poder ser escolhido de novo depois de editado.
          e.target.value = ''
        }}
      />

      <button className="botao" onClick={() => entrada.current?.click()}>
        Escolher arquivo…
      </button>

      {problema && (
        <div className="aviso-importacao ruim">
          <strong>Não deu para ler esse arquivo.</strong>
          <p>{problema}</p>
        </div>
      )}

      {feito && <div className="aviso-importacao bom">{feito}</div>}

      {previa && (
        <div className="previa-importacao">
          <div className="previa-topo">
            <strong>{previa.arquivo}</strong>
            {quando && <span className="tenue">exportado {quando}</span>}
          </div>

          <ul className="lista-chegadas">
            {previa.chegadas.map((c) => (
              <li key={c.personagem.id} className={c.destino}>
                <span className="marca-destino">
                  {c.destino === 'novo' ? '+' : c.destino === 'atualiza' ? '↻' : '='}
                </span>
                <div>
                  <strong>{c.personagem.nome || 'Sem nome'}</strong>
                  <span>{resumoDaChegada(c)}</span>
                </div>
              </li>
            ))}
          </ul>

          {previa.descartadas > 0 && (
            <p className="tenue">
              {previa.descartadas} item(ns) do arquivo não pareciam fichas e foram ignorados.
            </p>
          )}

          <div className="acoes-importacao">
            <button className="botao claro" onClick={cancelar}>
              Cancelar
            </button>
            <button className="botao" onClick={confirmar}>
              {previa.chegadas.some((c) => c.destino === 'atualiza')
                ? 'Importar e substituir'
                : 'Importar'}
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
