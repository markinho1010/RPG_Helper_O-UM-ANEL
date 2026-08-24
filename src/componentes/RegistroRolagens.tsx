import type { RegistroRolagem } from '../nucleo/tipos'
import { ICONE_SUCESSO } from './comuns'
import './registro.css'

export default function RegistroRolagens({
  rolagens,
  mostrarOcultas,
  aoLimpar,
}: {
  rolagens: RegistroRolagem[]
  /** O Historiador ve as proprias rolagens secretas; os jogadores nao. */
  mostrarOcultas: boolean
  aoLimpar?: () => void
}) {
  const visiveis = mostrarOcultas ? rolagens : rolagens.filter((r) => !r.oculta)

  return (
    <section className="painel registro">
      <header>
        <h3>Rolagens da mesa</h3>
        {aoLimpar && (
          <button className="botao claro pequeno direita" onClick={aoLimpar}>
            limpar
          </button>
        )}
      </header>
      {visiveis.length === 0 ? (
        <div className="vazio">Nenhuma rolagem ainda.</div>
      ) : (
        <ul className="lista-rolagens">
          {visiveis.slice(0, 40).map((r) => (
            <li key={r.id} className={r.sucesso ? 'sucesso' : 'fracasso'}>
              <span className="rolagem-hora">
                {new Date(r.em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
              </span>
              <span className="rolagem-quem">{r.quem}</span>
              <span className="rolagem-rotulo">{r.rotulo}</span>
              {r.oculta && <span className="rolagem-oculta">oculta</span>}
              <span className="rolagem-total">
                {r.total} <span className="tenue">vs {r.numeroAlvo}</span>
              </span>
              {r.icones > 0 && (
                <span className="rolagem-icones">
                  {ICONE_SUCESSO.repeat(Math.min(r.icones, 4))}
                </span>
              )}
              <span className="rolagem-veredito">{r.sucesso ? 'sucesso' : 'fracasso'}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
