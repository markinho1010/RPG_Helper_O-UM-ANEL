/**
 * Painel do Historiador: a tela que abre primeiro.
 *
 * As outras abas resolvem uma coisa cada uma. Esta responde as tres perguntas
 * de quem esta comecando — onde a mesa esta, o que fazer agora, e como o jogo
 * se organiza — e leva para a aba certa em um clique.
 */
import { useState } from 'react'
import { useMesa } from '../../nucleo/mesa'
import { cenaAtual, proximosPassos, alertasDaCompanhia } from '../../nucleo/painel'
import type { IdAba, Passo, Urgencia } from '../../nucleo/painel'
import historiador from '../../catalogo/historiador.json'
import './painel.css'
import SaibaMais from '../../componentes/SaibaMais'

const MARCA: Record<Urgencia, string> = { acao: '▸', atencao: '!', perigo: '✦' }

export default function Painel({ irPara }: { irPara: (aba: IdAba) => void }) {
  const { mesa } = useMesa()
  if (!mesa) return null

  const cena = cenaAtual(mesa)
  const passos = proximosPassos(mesa)
  const alertas = alertasDaCompanhia(mesa.personagens)
  const emSociedade = mesa.sociedade.ativa

  return (
    <div className="painel-mestre">
      <section className="painel agora">
        <header>
          <h3>Onde a mesa está</h3>
          <span className="direita">{mesa.personagens.length} herói(s) na Companhia</span>
        </header>

        <div className="agora-corpo">
          <div className="agora-cena">
            <span className="agora-rotulo">Cena em curso</span>
            <strong>{cena.nome}</strong>
            <p>{cena.detalhe}</p>
            {cena.aba && (
              <button className="botao pequeno" onClick={() => irPara(cena.aba as IdAba)}>
                abrir a aba {cena.nome}
              </button>
            )}
          </div>

          <div className="agora-passos">
            <span className="agora-rotulo">O que fazer agora</span>
            {passos.length === 0 ? (
              <p className="agora-livre">
                Nada pendente nas regras. Descreva a situação, ouça o plano da Companhia e decida
                se o caso pede dados.
              </p>
            ) : (
              <ul className="lista-passos">
                {passos.map((p) => (
                  <ItemPasso key={p.id} passo={p} irPara={irPara} />
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      <section className="painel">
        <header>
          <h3>A Companhia agora</h3>
          {alertas.length > 0 && (
            <button className="botao claro pequeno direita" onClick={() => irPara('companhia')}>
              ver as fichas
            </button>
          )}
        </header>
        {alertas.length === 0 ? (
          <p className="tenue" style={{ margin: 0 }}>
            Ninguém Ferido, Exausto ou Arrasado. As jogadas saem sem penalidade.
          </p>
        ) : (
          <ul className="lista-alertas">
            {alertas.map((a, i) => (
              <li key={i} className={a.urgencia}>
                <span className="marca">{MARCA[a.urgencia]}</span>
                <strong>{a.heroi}</strong>
                <span>{a.texto}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <SaibaMais titulo="Saiba mais: ciclo da campanha, tipos de cena e primeira sessão">
      <Ciclo emSociedade={emSociedade} />

      <section className="painel">
        <header>
          <h3>Que tipo de cena é esta?</h3>
          <span className="direita">clique para abrir a ferramenta</span>
        </header>
        <div className="grade-cenas">
          {historiador.tiposDeCena.map((t) => (
            <button
              key={t.id}
              className={`cartao-cena ${cena.id === t.id ? 'atual' : ''}`}
              onClick={() => t.aba && irPara(t.aba as IdAba)}
              disabled={!t.aba}
            >
              <div className="cartao-cena-topo">
                <strong>{t.nome}</strong>
                {cena.id === t.id && <span className="etiqueta-atual">em curso</span>}
              </div>
              <p className="cena-quando">{t.quando}</p>
              <p className="cena-resolucao">
                <em>Como resolve:</em> {t.resolucao}
              </p>
              <p className="cena-ferramenta">{t.ferramenta}</p>
            </button>
          ))}
        </div>
      </section>

      <div className="painel-duplo">
        <section className="painel">
          <header>
            <h3>{historiador.conduzirUmaCena.titulo}</h3>
          </header>
          <ol className="passos-cena">
            {historiador.conduzirUmaCena.passos.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ol>
          <p className="nota-dourada">{historiador.conduzirUmaCena.lembrete}</p>
        </section>

        <section className="painel">
          <header>
            <h3>Quando pedir uma jogada</h3>
          </header>
          <p className="regra-dados">{historiador.quandoJogarOsDados.regra}</p>
          <div className="categorias-dados">
            {historiador.quandoJogarOsDados.categorias.map((c) => (
              <div key={c.nome} className="categoria-dado">
                <strong>{c.nome}</strong>
                <span className="jogue">{c.jogue}</span>
                <span className="nao-jogue">{c.naoJogue}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <PrimeiraSessao />
      </SaibaMais>
    </div>
  )
}

function ItemPasso({ passo, irPara }: { passo: Passo; irPara: (aba: IdAba) => void }) {
  return (
    <li className={passo.urgencia}>
      <span className="marca">{MARCA[passo.urgencia]}</span>
      <div>
        <span className="passo-texto">{passo.texto}</span>
        {passo.porque && <span className="passo-porque">{passo.porque}</span>}
      </div>
      {passo.aba && (
        <button className="botao claro pequeno" onClick={() => irPara(passo.aba as IdAba)}>
          ir
        </button>
      )}
    </li>
  )
}

/** O ciclo das duas fases, com a que esta aberta em destaque. */
function Ciclo({ emSociedade }: { emSociedade: boolean }) {
  const ciclo = historiador.cicloDeJogo

  return (
    <section className="painel">
      <header>
        <h3>O ciclo da campanha</h3>
      </header>
      <p className="tenue resumo-ciclo">{ciclo.resumo}</p>

      <div className="fluxo">
        {ciclo.fases.map((fase, i) => {
          const ativa = fase.id === 'sociedade' ? emSociedade : !emSociedade
          return (
            <div key={fase.id} className="fluxo-item">
              <article className={`fase ${ativa ? 'ativa' : ''}`}>
                <div className="fase-topo">
                  <strong>{fase.nome}</strong>
                  <span className="fase-duracao">{fase.duracao}</span>
                </div>
                <p className="fase-resumo">{fase.resumo}</p>
                <ol className="fase-etapas">
                  {fase.etapas.map((e) => (
                    <li key={e.nome}>
                      <strong>{e.nome}</strong>
                      <span>{e.texto}</span>
                    </li>
                  ))}
                </ol>
                {ativa && <span className="fase-aqui">a mesa está aqui</span>}
              </article>
              {i === 0 && <span className="fluxo-seta">→</span>}
            </div>
          )
        })}
        <span className="fluxo-volta">↺ e recomeça</span>
      </div>

      <p className="nota-dourada">{ciclo.elo}</p>
    </section>
  )
}

/** Roteiro da primeira sessao. O que ja foi feito fica marcado neste navegador. */
function PrimeiraSessao() {
  const [aberto, setAberto] = useState(() => localStorage.getItem('primeiraSessao:aberto') === 'sim')
  const [feitos, setFeitos] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('primeiraSessao:feitos') || '[]')
    } catch {
      return []
    }
  })

  const alternarPainel = () => {
    setAberto((v) => {
      localStorage.setItem('primeiraSessao:aberto', v ? 'nao' : 'sim')
      return !v
    })
  }

  const marcar = (passo: string) => {
    setFeitos((atuais) => {
      const novos = atuais.includes(passo)
        ? atuais.filter((p) => p !== passo)
        : [...atuais, passo]
      localStorage.setItem('primeiraSessao:feitos', JSON.stringify(novos))
      return novos
    })
  }

  const lista = historiador.primeiraSessao

  return (
    <section className="painel">
      <header>
        <h3>Nunca mestrei O Um Anel</h3>
        <button className="botao claro pequeno direita" onClick={alternarPainel}>
          {aberto ? 'recolher' : `abrir o roteiro (${feitos.length}/${lista.length})`}
        </button>
      </header>

      {aberto && (
        <ul className="roteiro">
          {lista.map((passo) => (
            <li key={passo} className={feitos.includes(passo) ? 'feito' : ''}>
              <label>
                <input
                  type="checkbox"
                  checked={feitos.includes(passo)}
                  onChange={() => marcar(passo)}
                />
                <span>{passo}</span>
              </label>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
