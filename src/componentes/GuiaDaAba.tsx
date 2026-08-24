/**
 * Orientacao curta no topo de cada aba do Historiador: a sequencia do livro e
 * o que costuma passar batido. Quem ja conhece recolhe, e a escolha fica
 * guardada por aba.
 */
import { useState } from 'react'
import historiador from '../catalogo/historiador.json'
import './guia-aba.css'

type IdAba = keyof typeof historiador.orientacoes

export default function GuiaDaAba({ aba }: { aba: IdAba }) {
  const guia = historiador.orientacoes[aba]
  const chave = `guiaAberto:${aba}`
  const [aberto, setAberto] = useState(() => localStorage.getItem(chave) !== 'nao')

  const alternar = () => {
    setAberto((v) => {
      localStorage.setItem(chave, v ? 'nao' : 'sim')
      return !v
    })
  }

  if (!guia) return null

  return (
    <section className={`guia-aba ${aberto ? '' : 'recolhido'}`}>
      <button className="guia-aba-topo" onClick={alternar} aria-expanded={aberto}>
        <span className="guia-aba-marca">?</span>
        <strong>{guia.titulo}</strong>
        <span className="guia-aba-seta">{aberto ? 'recolher' : 'mostrar'}</span>
      </button>

      {aberto && (
        <div className="guia-aba-corpo">
          <ol>
            {guia.passos.map((passo) => (
              <li key={passo}>{passo}</li>
            ))}
          </ol>
          {guia.lembrete && <p className="guia-aba-lembrete">{guia.lembrete}</p>}
        </div>
      )}
    </section>
  )
}
