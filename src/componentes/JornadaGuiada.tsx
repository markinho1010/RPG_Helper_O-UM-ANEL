/**
 * Jornada guiada, no formato do cartão "Jornada" do Guia do Historiador:
 * Antes de partir → Repita até chegar (Marcha, Evento) → Chegada.
 *
 * O app não sorteia: diz o que rolar, recebe as faces e aplica a regra.
 */
import { useState } from 'react'
import { useMesa } from '../nucleo/mesa'
import { novoId } from '../nucleo/personagem'
import type { EstadoJornada, IdPericia, PapelJornada, Personagem } from '../nucleo/tipos'
import { montarJogadaPericia, nomeDaPericia } from '../nucleo/regras'
import { faceDoD12 } from '../nucleo/dados'
import type { Jogada } from '../nucleo/dados'
import {
  alivioDeFadiga,
  consequenciaDoEvento,
  efeitosDoEvento,
  EVENTOS_JORNADA,
  lerJogadaDeMarcha,
  narracaoDoEvento,
  eventoDaFace,
  escolherD12,
} from '../nucleo/jornada'
import type { Evento } from '../nucleo/jornada'
import tabelas from '../catalogo/tabelas.json'
import { EntradaDeDados } from './EntradaDeDados'
import { ResultadoJogada } from './comuns'
import './jornada-guiada.css'

const PAPEIS = tabelas.papeisJornada
const REGIOES = tabelas.regioes
const primeiro = (n: string) => n.split(' ')[0]

/* ------------------------------------------------------------------ */

export function ColaDaJornada() {
  return (
    <details className="painel cola-combate" open>
      <summary>
        <strong>Cola da jornada</strong> <span className="tenue">(cartão do seu Guia do Historiador)</span>
      </summary>
      <div className="cola-colunas">
        <div>
          <h4>Antes de partir</h4>
          <p>Papéis: Guia (VIAGEM) · Batedor (EXPLORAÇÃO) · Vigia (VIGILÂNCIA) · Caçador (CAÇADA).</p>
          <p>Conte os hexágonos da rota. Anote a estação.</p>
        </div>
        <div>
          <h4>Repita até chegar</h4>
          <ol>
            <li>Guia rola VIAGEM. Falhou: evento a 2 hex. (primavera/verão) ou 1 (outono/inverno). Passou: 3 + 1 por ícone.</li>
            <li>d6, quem enfrenta: 1–2 Batedor · 3–4 Vigia · 5–6 Caçador.</li>
            <li>d12, qual evento: Fronteira 2 d12 (melhor) · Erma 1 d12 · Sombria 2 d12 (pior).</li>
            <li>Descreva e pergunte “o que você faz?”. Terreno difícil −1d · estrada +1d.</li>
            <li>Aplique o resultado. Todos ganham a Fadiga do evento.</li>
          </ol>
        </div>
        <div>
          <h4>Chegada</h4>
          <p>Montaria: −Fadiga igual ao Vigor. Cada um rola VIAGEM: −1 Fadiga, −1 por ícone.</p>
          <p>A Fadiga que sobra soma à Carga até descansar em lugar seguro.</p>
          <h4>Área Perigosa (número no hexágono)</h4>
          <p>A Companhia para ao entrar e enfrenta tantos Eventos quanto o número antes de sair.</p>
        </div>
      </div>
    </details>
  )
}

/* ------------------------------------------------------------------ */

export function PapeisDaCompanhia() {
  const { mesa, enviar } = useMesa()
  if (!mesa) return null
  const guias = mesa.personagens.filter((p) => p.papelJornada === 'guia')
  return (
    <div className="papeis-guiados">
      {mesa.personagens.map((p) => (
        <label key={p.id}>
          <span>{p.nome}</span>
          <select
            value={p.papelJornada ?? ''}
            onChange={(e) =>
              enviar({
                tipo: 'personagem',
                personagem: { ...p, papelJornada: (e.target.value || null) as Personagem['papelJornada'] },
              })
            }
          >
            <option value="">— sem papel —</option>
            {PAPEIS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.nome} ({nomeDaPericia(r.pericia as IdPericia)} {p.pericias[r.pericia as IdPericia]?.nivel ?? 0})
              </option>
            ))}
          </select>
        </label>
      ))}
      {guias.length !== 1 && (
        <p className="aviso-requisito">
          {guias.length === 0 ? 'Escolha um Guia: só ele faz a Jogada de Marcha.' : 'Só pode haver um Guia.'}
        </p>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */

interface EventoEmCurso {
  id: string
  d6: number
  d12: number
  faces: number[]
  evento: Evento
  papel: PapelJornada
  pericia: IdPericia
  heroiId: string
  modificador: number
  teste: Jogada | null
  fadiga: number
}

export function NaEstrada() {
  const { mesa, enviar } = useMesa()
  const [etapa, setEtapa] = useState<'marcha' | 'evento'>('marcha')
  const [marcha, setMarcha] = useState<{ jogada: Jogada; leitura: ReturnType<typeof lerJogadaDeMarcha> } | null>(null)
  const [d6, setD6] = useState<number | null>(null)
  const [d12, setD12] = useState<(number | null)[]>([null, null])
  const [ev, setEv] = useState<EventoEmCurso | null>(null)
  const [chave, setChave] = useState(0)

  if (!mesa) return null
  const { jornada } = mesa
  const atualizar = (m: Partial<EstadoJornada>) => enviar({ tipo: 'jornada', jornada: { ...jornada, ...m } })
  const regiao = REGIOES.find((r) => r.id === jornada.regiao) ?? REGIOES[1]
  const doisD12 = regiao.jogada !== 'normal'
  const guia = mesa.personagens.find((p) => p.papelJornada === 'guia') ?? null
  const faltam = Math.max(0, jornada.hexagonosTotais - jornada.hexagonosPercorridos)
  const perigo = jornada.perigoRestante ?? 0
  const chegou = jornada.hexagonosTotais > 0 && faltam === 0 && perigo === 0

  const lerMarcha = (jogada: Jogada) => setMarcha({ jogada, leitura: lerJogadaDeMarcha(jogada, jornada.estacao, faltam) })

  const avancar = () => {
    if (!marcha) return
    atualizar({
      ativa: true,
      hexagonosPercorridos: Math.min(jornada.hexagonosTotais, jornada.hexagonosPercorridos + marcha.leitura.alcance),
    })
    setMarcha(null)
    if (!marcha.leitura.chegou) setEtapa('evento')
  }

  const lerEvento = () => {
    if (d6 === null || d12.slice(0, doisD12 ? 2 : 1).some((x) => x === null)) return
    const faces = d12.slice(0, doisD12 ? 2 : 1) as number[]
    const valor = escolherD12(faces, regiao.id)
    const evento = eventoDaFace(faceDoD12(valor))
    const alvo = tabelas.alvoDoEvento.find((a) => d6 >= a.dado[0] && d6 <= a.dado[1]) ?? tabelas.alvoDoEvento[0]
    const candidatos = mesa.personagens.filter((p) => p.papelJornada === alvo.papel)
    setEv({
      id: novoId(),
      d6,
      d12: valor,
      faces,
      evento,
      papel: alvo.papel as PapelJornada,
      pericia: alvo.pericia as IdPericia,
      heroiId: candidatos[0]?.id ?? mesa.personagens[0]?.id ?? '',
      modificador: 0,
      teste: null,
      fadiga: evento.fadiga,
    })
  }

  const registrar = () => {
    if (!ev || !ev.teste) return
    const passou = ev.teste.sucesso
    const heroi = mesa.personagens.find((p) => p.id === ev.heroiId) ?? null
    const efeitos = efeitosDoEvento({ ...ev.evento, fadiga: ev.fadiga }, passou, heroi?.nome ?? '')
    const somas = new Map<string, { fadiga: number; sombra: number; esperanca: number; ferido: boolean }>()
    const soma = (id: string) => {
      if (!somas.has(id)) somas.set(id, { fadiga: 0, sombra: 0, esperanca: 0, ferido: false })
      return somas.get(id)!
    }
    let dias = 0
    for (const e of efeitos) {
      const atingidos = e.quem === 'todos' ? mesa.personagens : heroi ? [heroi] : []
      if (e.tipo === 'dias') dias += e.valor
      for (const h of atingidos) {
        if (e.tipo === 'fadiga') soma(h.id).fadiga += e.valor
        if (e.tipo === 'sombra') soma(h.id).sombra += e.valor
        if (e.tipo === 'esperanca') soma(h.id).esperanca += e.valor
        if (e.tipo === 'ferido') soma(h.id).ferido = true
      }
    }
    for (const [id, s] of somas) {
      const b = mesa.personagens.find((p) => p.id === id)!
      enviar({
        tipo: 'personagem',
        personagem: {
          ...b,
          fadiga: b.fadiga + s.fadiga,
          sombra: b.sombra + s.sombra,
          esperancaAtual: Math.min(b.esperancaMaxima, b.esperancaAtual + s.esperanca),
          ferido: b.ferido || s.ferido,
        },
      })
    }
    atualizar({
      ativa: true,
      diasDeViagem: Math.max(0, jornada.diasDeViagem + dias),
      perigoRestante: Math.max(0, perigo - 1),
      eventos: [
        ...jornada.eventos,
        {
          id: ev.id,
          alvo: ev.papel,
          pericia: ev.pericia,
          evento: ev.evento.nome,
          fadiga: ev.fadiga,
          resultado: `${passou ? 'sucesso' : 'fracasso'} · ${heroi?.nome ?? '—'}`,
        },
      ],
    })
    setEv(null)
    setD6(null)
    setD12([null, null])
    setChave((k) => k + 1)
    setEtapa(perigo - 1 > 0 ? 'evento' : 'marcha')
  }

  const heroi = ev ? mesa.personagens.find((p) => p.id === ev.heroiId) ?? null : null
  const candidatos = ev ? mesa.personagens.filter((p) => p.papelJornada === ev.papel) : []
  const narrar = ev ? narracaoDoEvento(ev.evento.nome) : null

  return (
    <section className="painel guiado">
      <header>
        <h3>2. Na estrada</h3>
        <span className="direita">
          {regiao.nome}: {doisD12 ? `2 d12 no evento (fica o ${regiao.jogada === 'favorecida' ? 'melhor' : 'pior'})` : '1 d12 no evento'}
        </span>
      </header>

      <div className="estrada-progresso">
        <div className="estrada-barra">
          <div
            className="estrada-barra-cheia"
            style={{ width: `${jornada.hexagonosTotais ? (100 * jornada.hexagonosPercorridos) / jornada.hexagonosTotais : 0}%` }}
          />
        </div>
        <span>
          <strong>{jornada.hexagonosPercorridos}</strong> de {jornada.hexagonosTotais} hexágonos · faltam {faltam}
        </span>
        <label className="perigo-campo" title="Número dentro do hexágono da Área Perigosa">
          Área Perigosa: eventos a enfrentar
          <input
            type="number"
            min={0}
            max={9}
            value={perigo}
            onChange={(e) => {
              const n = Math.max(0, Number(e.target.value) || 0)
              atualizar({ perigoRestante: n })
              if (n > 0) setEtapa('evento')
            }}
          />
        </label>
      </div>

      {jornada.hexagonosTotais === 0 ? (
        <div className="vazio">Preencha o total de hexágonos em “1. Antes de partir”.</div>
      ) : chegou ? (
        <div className="vazio">A Companhia chegou! Siga para “3. Chegada”.</div>
      ) : etapa === 'marcha' ? (
        <div>
          <h4>A. Jogada de Marcha</h4>
          {!guia ? (
            <p className="aviso-requisito">Escolha um Guia em “1. Antes de partir”.</p>
          ) : !marcha ? (
            <>
              <p>
                <strong>{primeiro(guia.nome)}</strong> (Guia) rola VIAGEM.
              </p>
              <EntradaDeDados key={`m${chave}`} opcoes={montarJogadaPericia(guia, 'viagem')} aoConfirmar={lerMarcha} />
            </>
          ) : (
            <div className="guiado-resultado">
              <ResultadoJogada jogada={marcha.jogada} rotulo={`VIAGEM de ${primeiro(guia.nome)}`} />
              <p>
                <strong>
                  {marcha.leitura.chegou
                    ? `Alcance ${marcha.leitura.alcance}: chega ao destino sem novo evento.`
                    : `Próximo evento a ${marcha.leitura.alcance} hexágono(s).`}
                </strong>
              </p>
              <div className="guiado-linha">
                <button className="botao" onClick={avancar}>
                  {marcha.leitura.chegou ? 'Chegar ao destino' : `Avançar ${marcha.leitura.alcance} e ir ao evento`}
                </button>
                <button className="botao claro pequeno" onClick={() => setMarcha(null)}>
                  refazer
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div>
          <h4>
            B. Evento de Jornada{perigo > 0 ? ` · Área Perigosa: faltam ${perigo}` : ''}
          </h4>
          {!ev ? (
            <>
              <p>
                Role <strong>1 d6</strong> (quem enfrenta) e <strong>{doisD12 ? '2 d12' : '1 d12'}</strong> (qual evento).
              </p>
              <div className="entrada-linha">
                <label>
                  d6
                  <select value={d6 ?? ''} onChange={(e) => setD6(e.target.value ? Number(e.target.value) : null)}>
                    <option value="">–</option>
                    {[1, 2, 3, 4, 5, 6].map((v) => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                  </select>
                </label>
                {Array.from({ length: doisD12 ? 2 : 1 }, (_, i) => (
                  <label key={i}>
                    d12
                    <select
                      value={d12[i] ?? ''}
                      onChange={(e) => {
                        const n = [...d12]
                        n[i] = e.target.value ? Number(e.target.value) : null
                        setD12(n)
                      }}
                    >
                      <option value="">–</option>
                      {Array.from({ length: 12 }, (_, k) => k + 1).map((v) => (
                        <option key={v} value={v}>
                          {v === 11 ? '11 · Olho' : v === 12 ? '12 · Runa' : v}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
                <button className="botao" onClick={lerEvento}>
                  Ver o evento
                </button>
                <button className="botao claro pequeno" onClick={() => setEtapa('marcha')}>
                  voltar à marcha
                </button>
              </div>
            </>
          ) : (
            <div className="guiado-resultado">
              <p className="evento-titulo">
                <strong>{ev.evento.nome}</strong> · d12 {ev.d12 === 11 ? 'Olho' : ev.d12 === 12 ? 'Runa' : ev.d12} ·
                enfrenta o <strong>{PAPEIS.find((r) => r.id === ev.papel)?.nome}</strong> ({nomeDaPericia(ev.pericia)}) ·
                Fadiga {ev.evento.fadiga}
              </p>
              {narrar && (
                <p className="tenue">
                  <em>{narrar.tom}.</em> {narrar.oQueAconteceu} Ex.: {narrar.exemplos[0]}.
                </p>
              )}
              <div className="guiado-linha">
                <label>
                  Quem rola
                  <select value={ev.heroiId} onChange={(e) => setEv({ ...ev, heroiId: e.target.value, teste: null })}>
                    {(candidatos.length ? candidatos : mesa.personagens).map((p) => (
                      <option key={p.id} value={p.id}>{p.nome}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Terreno
                  <select
                    value={ev.modificador}
                    onChange={(e) => setEv({ ...ev, modificador: Number(e.target.value), teste: null })}
                  >
                    <option value={0}>normal</option>
                    <option value={1}>estrada (+1d)</option>
                    <option value={-1}>difícil (−1d)</option>
                  </select>
                </label>
              </div>
              {heroi && !ev.teste && (
                <>
                  <p>
                    Pergunte “o que você faz?”. <strong>{primeiro(heroi.nome)}</strong> rola {nomeDaPericia(ev.pericia)}.
                  </p>
                  <EntradaDeDados
                    key={`${ev.id}-${ev.heroiId}-${ev.modificador}`}
                    opcoes={montarJogadaPericia(heroi, ev.pericia, { modificador: ev.modificador })}
                    aoConfirmar={(j) => setEv({ ...ev, teste: j })}
                  />
                </>
              )}
              {ev.teste && heroi && (
                <>
                  <ResultadoJogada jogada={ev.teste} rotulo={`${nomeDaPericia(ev.pericia)} de ${primeiro(heroi.nome)}`} />
                  <p>
                    <strong>{ev.teste.sucesso ? 'Passou.' : 'Falhou.'}</strong>{' '}
                    {consequenciaDoEvento(ev.evento, ev.teste.sucesso) ?? 'Nada além da Fadiga.'}
                  </p>
                  <div className="guiado-linha">
                    <label>
                      Fadiga para todos
                      <input
                        type="number"
                        min={0}
                        max={9}
                        value={ev.fadiga}
                        style={{ width: 60 }}
                        onChange={(e) => setEv({ ...ev, fadiga: Math.max(0, Number(e.target.value) || 0) })}
                      />
                    </label>
                    <button className="botao" onClick={registrar}>
                      Aplicar e registrar
                    </button>
                    <button className="botao claro pequeno" onClick={() => setEv({ ...ev, teste: null })}>
                      refazer teste
                    </button>
                  </div>
                </>
              )}
              <button className="botao claro pequeno" onClick={() => setEv(null)}>
                descartar evento
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

/* ------------------------------------------------------------------ */

export function TabelaDeEventos() {
  return (
    <section className="painel">
      <header>
        <h3>Tabela de Eventos (d12)</h3>
        <span className="direita">p. 112</span>
      </header>
      <table className="tabela-eventos">
        <thead>
          <tr>
            <th>d12</th>
            <th>Evento</th>
            <th>Fadiga</th>
            <th>O que acontece</th>
          </tr>
        </thead>
        <tbody>
          {EVENTOS_JORNADA.map((e) => {
            const f = e.facanha
            const d =
              f === 'olho' ? '11 · Olho' : f === 'runa' ? '12 · Runa' : (f as number[])[0] === (f as number[])[1] ? String((f as number[])[0]) : `${(f as number[])[0]}–${(f as number[])[1]}`
            return (
              <tr key={e.nome}>
                <td>{d}</td>
                <td><strong>{e.nome}</strong></td>
                <td>{e.fadiga}</td>
                <td>
                  {e.seFalhar && <span>Falha: {e.seFalhar} </span>}
                  {e.seAcertar && <span>Sucesso: {e.seAcertar}</span>}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="tenue">d6 quem enfrenta: 1–2 Batedor (EXPLORAÇÃO) · 3–4 Vigia (VIGILÂNCIA) · 5–6 Caçador (CAÇADA).</p>
    </section>
  )
}

/* ------------------------------------------------------------------ */

export function Chegada() {
  const { mesa, enviar } = useMesa()
  const [feitos, setFeitos] = useState<Record<string, string>>({})
  const [vigor, setVigor] = useState<Record<string, number>>({})
  if (!mesa) return null
  const { jornada } = mesa

  const aplicar = (p: Personagem, j: Jogada) => {
    const alivio = alivioDeFadiga(j, vigor[p.id] ?? 0)
    const nova = Math.max(0, p.fadiga - alivio)
    enviar({ tipo: 'personagem', personagem: { ...p, fadiga: nova } })
    setFeitos((f) => ({ ...f, [p.id]: `−${alivio} de Fadiga (${p.fadiga} → ${nova})` }))
  }

  return (
    <section className="painel guiado">
      <header>
        <h3>3. Chegada</h3>
        <span className="direita">{jornada.diasDeViagem} dia(s) de viagem</span>
      </header>
      <p className="tenue">
        Montaria tira Fadiga igual ao Vigor. Depois cada herói rola VIAGEM: −1 Fadiga, −1 por ícone. O que sobra
        fica até um descanso em lugar seguro.
      </p>
      <div className="chegada-lista">
        {mesa.personagens.map((p) => (
          <div key={p.id} className="chegada-heroi">
            <strong>{p.nome}</strong> <span className="tenue">Fadiga {p.fadiga}</span>
            {feitos[p.id] ? (
              <p>✓ {feitos[p.id]}</p>
            ) : (
              <>
                <label className="chegada-vigor">
                  Vigor da montaria
                  <input
                    type="number"
                    min={0}
                    max={3}
                    value={vigor[p.id] ?? 0}
                    style={{ width: 56 }}
                    onChange={(e) => setVigor((v) => ({ ...v, [p.id]: Math.max(0, Number(e.target.value) || 0) }))}
                  />
                </label>
                <EntradaDeDados opcoes={montarJogadaPericia(p, 'viagem')} aoConfirmar={(j) => aplicar(p, j)} rotuloBotao="Aplicar" />
              </>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}
