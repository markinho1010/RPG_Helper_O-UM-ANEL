import { useState } from 'react'
import { useMesa } from '../../nucleo/mesa'
import type { EstadoJornada } from '../../nucleo/tipos'
import { nomeDaPericia } from '../../nucleo/regras'
import tabelas from '../../catalogo/tabelas.json'
import { ESCALA_DA_JORNADA, ESTACOES, NARRACAO_DE_EVENTOS, duracaoDaViagem, precisaDividir } from '../../nucleo/jornada'
import VisorDeMapa from '../../componentes/VisorDeMapa'
import SaibaMais from '../../componentes/SaibaMais'
import { Chegada, ColaDaJornada, NaEstrada, PapeisDaCompanhia, TabelaDeEventos } from '../../componentes/JornadaGuiada'

const PAPEIS = tabelas.papeisJornada
const REGIOES = tabelas.regioes

/** Calcula os dias de viagem a partir dos hexagonos e do ritmo escolhido. */
function CalculadoraDeDuracao({
  jornada,
  aoAplicar,
}: {
  jornada: EstadoJornada
  aoAplicar: (dias: number) => void
}) {
  const conta = duracaoDaViagem({
    hexagonos: jornada.hexagonosTotais,
    hexagonosDificeis: jornada.hexagonosDificeis,
    aCavalo: jornada.aCavalo,
    marchaForcada: jornada.marchaForcada,
  })

  if (jornada.hexagonosTotais === 0) return null

  return (
    <span className="calculadora-duracao" title={conta.passos.join(' ')}>
      <strong>{conta.dias}</strong> dia(s)
      {conta.fadigaExtra > 0 && <em> · +{conta.fadigaExtra} de Fadiga</em>}
      <button className="botao claro pequeno" onClick={() => aoAplicar(conta.dias)}>
        usar
      </button>
    </span>
  )
}

export default function Jornada() {
  const { mesa, enviar } = useMesa()
  if (!mesa) return null
  const { jornada } = mesa

  const atualizar = (mudanca: Partial<EstadoJornada>) =>
    enviar({ tipo: 'jornada', jornada: { ...jornada, ...mudanca } })

  const regiao = REGIOES.find((r) => r.id === jornada.regiao) ?? REGIOES[1]

  return (
    <div className="jornada">
      <ColaDaJornada />

      <section className="painel">
        <header>
          <h3>1. Antes de partir</h3>
          <span className="direita">{regiao.descricao}</span>
        </header>

        <div className="campos-jornada">
          <div className="campo">
            <label>Destino</label>
            <input
              type="text"
              value={jornada.destino}
              onChange={(e) => atualizar({ destino: e.target.value })}
            />
          </div>
          <div className="campo">
            <label>Estação</label>
            <select value={jornada.estacao} onChange={(e) => atualizar({ estacao: e.target.value })}>
              <option value="">—</option>
              {ESTACOES.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nome}
                </option>
              ))}
            </select>
          </div>
          <div className="campo">
            <label>Região atual</label>
            <select
              value={jornada.regiao}
              onChange={(e) => atualizar({ regiao: e.target.value as EstadoJornada['regiao'] })}
            >
              {REGIOES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.nome}
                </option>
              ))}
            </select>
          </div>
          <div className="campo">
            <label>Hexágonos percorridos</label>
            <div className="linha">
              <input
                type="number"
                min={0}
                value={jornada.hexagonosPercorridos}
                onChange={(e) => atualizar({ hexagonosPercorridos: Number(e.target.value) || 0 })}
              />
              <span className="tenue">de</span>
              <input
                type="number"
                min={0}
                value={jornada.hexagonosTotais}
                onChange={(e) => atualizar({ hexagonosTotais: Number(e.target.value) || 0 })}
              />
            </div>
          </div>
          <div className="campo">
            <label>Hexágonos difíceis</label>
            <input
              type="number"
              min={0}
              value={jornada.hexagonosDificeis}
              onChange={(e) => atualizar({ hexagonosDificeis: Number(e.target.value) || 0 })}
            />
          </div>
          <div className="campo">
            <label>Dias de viagem</label>
            <input
              type="number"
              min={0}
              value={jornada.diasDeViagem}
              onChange={(e) => atualizar({ diasDeViagem: Number(e.target.value) || 0 })}
            />
          </div>
        </div>

        <div className="linha opcoes-viagem">
          <label className="caixa-elmo">
            <input
              type="checkbox"
              checked={jornada.aCavalo}
              onChange={(e) => atualizar({ aCavalo: e.target.checked })}
            />
            toda a Companhia a cavalo
          </label>
          <label className="caixa-elmo">
            <input
              type="checkbox"
              checked={jornada.marchaForcada}
              onChange={(e) => atualizar({ marchaForcada: e.target.checked })}
            />
            marcha forçada
          </label>
          <CalculadoraDeDuracao jornada={jornada} aoAplicar={(dias) => atualizar({ diasDeViagem: dias })} />
        </div>

        {precisaDividir(jornada.hexagonosTotais) && (
          <p className="aviso-requisito">
            Acima de 20 hexágonos o livro pede que a jornada seja dividida em etapas, tratadas como
            viagens separadas.
          </p>
        )}

        <h4 className="sub">Papéis de cada herói</h4>
        <PapeisDaCompanhia />
      </section>

      <NaEstrada />

      <TabelaDeEventos />

      <Chegada />

      {jornada.eventos.length > 0 && (
        <section className="painel">
          <header>
            <h3>Diário da jornada</h3>
            <button
              className="botao claro pequeno direita"
              onClick={() =>
                confirm('Encerrar a jornada e limpar o diário?') &&
                atualizar({ eventos: [], diasDeViagem: 0, hexagonosPercorridos: 0, perigoRestante: 0, ativa: false })
              }
            >
              encerrar jornada
            </button>
          </header>
          <ol>
            {jornada.eventos.map((e) => (
              <li key={e.id}>
                <strong>{e.evento}</strong> · {PAPEIS.find((p) => p.id === e.alvo)?.nome} ({nomeDaPericia(e.pericia)}) ·{' '}
                {e.resultado} · {e.fadiga} de Fadiga
              </li>
            ))}
          </ol>
        </section>
      )}

      <VisorDeMapa />

      <SaibaMais titulo="Saiba mais: como narrar e escala da viagem">
        <ComoNarrarCadaEvento />
        <section className="painel">
          <header>
            <h3>Escala e ritmo da viagem</h3>
            <span className="direita">o livro mede em dias, não em quilômetros</span>
          </header>
          <div className="cartoes-escala">
            {ESCALA_DA_JORNADA.map((c) => (
              <div key={c.titulo} className="cartao-escala">
                <strong>{c.titulo}</strong>
                <span className="tenue">{c.texto}</span>
                <span className="cartao-escala-regra">{c.regra}</span>
              </div>
            ))}
          </div>
        </section>
      </SaibaMais>
    </div>
  )
}

function ComoNarrarCadaEvento() {
  const chave = 'narracaoEventosAberta'
  const [aberto, setAberto] = useState(() => localStorage.getItem(chave) === 'sim')

  return (
    <section className="painel">
      <header>
        <h3>Como narrar cada evento</h3>
        <button
          className="botao claro pequeno direita"
          onClick={() =>
            setAberto((v) => {
              localStorage.setItem(chave, v ? 'nao' : 'sim')
              return !v
            })
          }
        >
          {aberto ? 'recolher' : 'abrir as 7'}
        </button>
      </header>

      <p className="tenue" style={{ marginTop: 0 }}>
        O livro pede que você improvise uma cena curta a partir de quem foi o alvo e de qual
        perícia foi testada (p. 114). Estes são os ganchos que ele dá para cada evento.
      </p>

      {aberto && (
        <div className="grade-narracao">
          {NARRACAO_DE_EVENTOS.map((n) => (
            <article key={n.evento} className="cartao-narracao">
              <div className="cartao-narracao-topo">
                <strong>{n.evento}</strong>
                <span>{n.tom}</span>
              </div>
              <p>{n.oQueAconteceu}</p>
              <ul>
                {n.exemplos.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
