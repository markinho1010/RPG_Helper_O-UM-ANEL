/**
 * Combate guiado, no formato dos cartões do Guia do Historiador.
 *
 * O jogador rola os próprios dados (mesa online) e o Historiador só informa o
 * que saiu. O app diz o que pedir, aplica o dano, lembra do Golpe Perfurante e
 * do Golpe Pesado, e rola o que é do Historiador (a Proteção dos inimigos).
 */
import { useState } from 'react'
import { useMesa } from '../nucleo/mesa'
import type { Adversario, Combatente, EstadoCombate, Personagem } from '../nucleo/tipos'
import { rolar } from '../nucleo/dados'
import type { Jogada } from '../nucleo/dados'
import { ResultadoJogada } from './comuns'
import {
  desfechoAtaqueHeroi,
  desfechoAtaqueInimigo,
  feriInimigo,
  ferirHeroi,
  pedidoDeAtaque,
  pedidoProtecaoHeroi,
  pedidoProtecaoInimigo,
} from '../nucleo/ataqueGuiado'
import { protecao } from '../nucleo/regras'
import './ataque-guiado.css'

const FACES: { valor: number; rotulo: string }[] = [
  ...Array.from({ length: 10 }, (_, i) => ({ valor: i + 1, rotulo: String(i + 1) })),
  { valor: 11, rotulo: 'Olho' },
  { valor: 12, rotulo: 'Runa' },
]

const primeiro = (nome: string) => nome.split(' ')[0]

/* ------------------------------------------------------------------ */
/*  Herói ataca                                                        */
/* ------------------------------------------------------------------ */

export function HeroiAtaca({ adversarios }: { adversarios: Adversario[] }) {
  const { mesa, enviar } = useMesa()
  const [heroiId, setHeroiId] = useState('')
  const [armaId, setArmaId] = useState('')
  const [alvoId, setAlvoId] = useState('')
  const [acertou, setAcertou] = useState<boolean | null>(null)
  const [facanha, setFacanha] = useState(1)
  const [icones, setIcones] = useState(0)
  const [registro, setRegistro] = useState<string[]>([])
  const [fase, setFase] = useState<'pedir' | 'resolvido'>('pedir')
  const [iconesRestantes, setIconesRestantes] = useState(0)
  const [perfurantePendente, setPerfurantePendente] = useState(false)
  const [protecaoInimigo, setProtecaoInimigo] = useState<Jogada | null>(null)
  const [alvoFixo, setAlvoFixo] = useState('')

  if (!mesa) return null
  const combate = mesa.combate
  const herois = mesa.personagens
  const vivos = combate.combatentes.filter((c) => !c.abatido)

  const heroi = herois.find((p) => p.id === heroiId) ?? herois[0]
  const item = heroi?.equipamentoGuerra.find((a) => a.id === armaId) ?? heroi?.equipamentoGuerra[0]
  // Depois de aplicar, o alvo fica preso: se ele cair, o painel continua nele.
  const alvo =
    (fase === 'resolvido' ? combate.combatentes.find((c) => c.id === alvoFixo) : undefined) ??
    vivos.find((c) => c.id === alvoId) ??
    vivos[0]
  const modelo = alvo ? adversarios.find((a) => a.id === alvo.adversarioId) : undefined

  if (!heroi || !alvo || !modelo) {
    return (
      <section className="painel guiado">
        <header>
          <h3>Herói ataca</h3>
        </header>
        <div className="vazio">Ponha adversários em campo e importe os heróis para usar o ataque guiado.</div>
      </section>
    )
  }
  if (!item) {
    return (
      <section className="painel guiado">
        <header>
          <h3>Herói ataca</h3>
        </header>
        <div className="vazio">{heroi.nome} não tem arma na ficha.</div>
      </section>
    )
  }

  const pedido = pedidoDeAtaque(heroi, item, modelo)

  const atualizarAlvo = (novo: Combatente, extra: Partial<EstadoCombate> = {}) =>
    enviar({
      tipo: 'combate',
      combate: {
        ...combate,
        ...extra,
        combatentes: combate.combatentes.map((x) => (x.id === novo.id ? novo : x)),
      },
    })

  const recomecar = () => {
    setFase('pedir')
    setAcertou(null)
    setFacanha(1)
    setIcones(0)
    setRegistro([])
    setPerfurantePendente(false)
    setProtecaoInimigo(null)
  }

  const confirmar = () => {
    if (acertou === null) return
    setAlvoFixo(alvo.id)
    const d = desfechoAtaqueHeroi(heroi, item, acertou, facanha, icones)
    const agiram = combate.agiram.includes(heroi.id) ? combate.agiram : [...combate.agiram, heroi.id]
    const linhas: string[] = []
    if (!d.acertou) {
      linhas.push(`${primeiro(heroi.nome)} errou. Nada acontece com ${alvo.nome}.`)
      atualizarAlvo(alvo, { agiram })
    } else {
      const novo = feriInimigo(alvo, modelo, d.dano)
      linhas.push(
        `${alvo.nome} perdeu ${d.dano} de Resistência (${alvo.resistenciaAtual} → ${novo.resistenciaAtual}).`,
      )
      if (novo.abatido) linhas.push(`${alvo.nome} chegou a 0 e está fora de combate.`)
      atualizarAlvo(novo, { agiram })
      if (d.perfurante && !novo.abatido) linhas.push('Golpe Perfurante! Role a Proteção do inimigo abaixo.')
      setPerfurantePendente(d.perfurante && !novo.abatido)
    }
    setIconesRestantes(d.icones)
    setRegistro(linhas)
    setFase('resolvido')
  }

  const golpePesado = () => {
    const d = desfechoAtaqueHeroi(heroi, item, true, 1, 1)
    const novo = feriInimigo(alvo, modelo, d.golpePesado)
    atualizarAlvo(novo)
    setIconesRestantes((n) => n - 1)
    setRegistro((r) => [
      ...r,
      `Golpe Pesado: ${alvo.nome} perde mais ${d.golpePesado} (${alvo.resistenciaAtual} → ${novo.resistenciaAtual}).${novo.abatido ? ' Fora de combate.' : ''}`,
    ])
  }

  const rolarProtecao = () => {
    const jogada = rolar(pedidoProtecaoInimigo(modelo, pedido.ferimento))
    setProtecaoInimigo(jogada)
    setPerfurantePendente(false)
    if (!jogada.sucesso) {
      const novo = feriInimigo(alvo, modelo, 0, true)
      atualizarAlvo(novo)
      setRegistro((r) => [
        ...r,
        novo.abatido
          ? `${alvo.nome} falhou na Proteção e foi ferido mortalmente (Poder ${modelo.poder}). Abatido!`
          : `${alvo.nome} falhou na Proteção: ${novo.ferimentos} de ${modelo.poder} ferimentos.`,
      ])
    } else {
      setRegistro((r) => [...r, `${alvo.nome} passou na Proteção: a armadura segurou.`])
    }
  }

  return (
    <section className="painel guiado">
      <header>
        <h3>Herói ataca</h3>
        <span className="direita">o jogador rola, você informa o resultado</span>
      </header>

      <div className="guiado-escolhas">
        <label>
          Herói
          <select
            value={heroi.id}
            onChange={(e) => {
              setHeroiId(e.target.value)
              setArmaId('')
              recomecar()
            }}
          >
            {herois.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome}
              </option>
            ))}
          </select>
        </label>
        <label>
          Arma
          <select value={item.id} onChange={(e) => (setArmaId(e.target.value), recomecar())}>
            {heroi.equipamentoGuerra.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nome} ({a.dano}/{a.ferimento})
              </option>
            ))}
          </select>
        </label>
        <label>
          Alvo
          <select value={alvo.id} onChange={(e) => (setAlvoId(e.target.value), recomecar())}>
            {vivos.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome} ({c.resistenciaAtual})
              </option>
            ))}
          </select>
        </label>
      </div>

      <ol className="guiado-passos">
        <li>
          <strong>Diga ao jogador:</strong> {pedido.frase}
          <details>
            <summary>de onde vêm esses números</summary>
            <ul>
              {pedido.explicacao.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </details>
        </li>

        <li>
          <strong>O que ele tirou?</strong>
          <div className="guiado-linha">
            <button
              className={`botao pequeno ${acertou === true ? '' : 'claro'}`}
              onClick={() => setAcertou(true)}
              disabled={fase === 'resolvido'}
            >
              Acertou
            </button>
            <button
              className={`botao pequeno ${acertou === false ? '' : 'claro'}`}
              onClick={() => setAcertou(false)}
              disabled={fase === 'resolvido'}
            >
              Errou
            </button>
            <label>
              Dado de Façanha
              <select
                value={facanha}
                onChange={(e) => {
                  const v = Number(e.target.value)
                  setFacanha(v)
                  if (v === 12) setAcertou(true)
                }}
                disabled={fase === 'resolvido'}
              >
                {FACES.map((f) => (
                  <option key={f.valor} value={f.valor}>
                    {f.rotulo}
                  </option>
                ))}
              </select>
            </label>
            <label>
              quantos 6
              <input
                type="number"
                min={0}
                max={8}
                value={icones}
                style={{ width: 56 }}
                onChange={(e) => setIcones(Math.max(0, Number(e.target.value) || 0))}
                disabled={fase === 'resolvido'}
              />
            </label>
          </div>
          <p className="tenue">
            Runa (12) é acerto automático. 10 ou Runa num acerto é Golpe Perfurante.
          </p>
        </li>

        <li>
          {fase === 'pedir' ? (
            <button className="botao" onClick={confirmar} disabled={acertou === null}>
              Aplicar resultado
            </button>
          ) : (
            <div className="guiado-resultado">
              {registro.map((l) => (
                <p key={l}>{l}</p>
              ))}

              {iconesRestantes > 0 && !alvo.abatido && (
                <div className="guiado-linha">
                  <span>
                    {iconesRestantes} ícone(s) para gastar:
                  </span>
                  <button className="botao claro pequeno" onClick={golpePesado}>
                    Golpe Pesado (+{desfechoAtaqueHeroi(heroi, item, true, 1, 1).golpePesado})
                  </button>
                  <span className="tenue">ou outro Dano Especial da tabela abaixo</span>
                </div>
              )}

              {perfurantePendente && (
                <button className="botao" onClick={rolarProtecao}>
                  {alvo.nome} testa Proteção: {modelo.armadura} dado(s) contra {pedido.ferimento}
                </button>
              )}
              {protecaoInimigo && (
                <ResultadoJogada jogada={protecaoInimigo} rotulo={`Proteção de ${alvo.nome}`} />
              )}

              <button className="botao claro pequeno" onClick={recomecar}>
                Próximo ataque
              </button>
            </div>
          )}
        </li>
      </ol>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/*  Inimigo ataca: o que fazer depois da rolagem                      */
/* ------------------------------------------------------------------ */

export interface AtaqueInimigo {
  id: string
  jogada: Jogada
  combatenteId: string
  alvoId: string
  dano: number
  ferimento: number
  atributo: number
  rotulo: string
}

export function DepoisDoAtaqueInimigo({ ataque }: { ataque: AtaqueInimigo }) {
  const { mesa, enviar } = useMesa()
  const [feito, setFeito] = useState<string[]>([])
  const [danoAplicado, setDanoAplicado] = useState(false)
  const [pesados, setPesados] = useState(0)
  const [protecaoFeita, setProtecaoFeita] = useState(false)

  if (!mesa) return null
  const heroi = mesa.personagens.find((p) => p.id === ataque.alvoId)
  const atacante = mesa.combate.combatentes.find((c) => c.id === ataque.combatenteId)
  if (!heroi || !atacante) return null

  const d = desfechoAtaqueInimigo(ataque.jogada, ataque.dano, ataque.atributo)
  const nome = primeiro(heroi.nome)

  const salvar = (p: Personagem, linha: string) => {
    enviar({ tipo: 'personagem', personagem: p })
    setFeito((f) => [...f, linha])
  }

  const perder = (valor: number, motivo: string) => {
    const novo = Math.max(0, heroi.resistenciaAtual - valor)
    salvar({ ...heroi, resistenciaAtual: novo }, `${motivo}: ${nome} perdeu ${valor} (${heroi.resistenciaAtual} → ${novo}).`)
  }

  const protecaoFalhou = () => {
    const r = ferirHeroi(heroi)
    salvar(r.personagem, r.morrendo ? `${nome} já estava Ferido: agora está MORRENDO!` : `${nome} está Ferido.`)
    setProtecaoFeita(true)
  }

  const p = pedidoProtecaoHeroi(heroi, ataque.ferimento)

  return (
    <div className="guiado-resultado">
      {!d.acertou ? (
        <p>
          <strong>Errou.</strong> {nome} não sofre nada.
        </p>
      ) : (
        <>
          <p>
            <strong>Acertou {nome}.</strong>
          </p>
          {!danoAplicado ? (
            <button
              className="botao"
              onClick={() => {
                perder(d.dano, 'Dano')
                setDanoAplicado(true)
              }}
            >
              Tirar {d.dano} de Resistência de {nome}
            </button>
          ) : null}
          {d.icones - pesados > 0 && (
            <div className="guiado-linha">
              <span>{d.icones - pesados} ícone(s) do inimigo:</span>
              <button
                className="botao claro pequeno"
                onClick={() => {
                  perder(d.golpePesado, 'Golpe Pesado')
                  setPesados((n) => n + 1)
                }}
              >
                Golpe Pesado (+{d.golpePesado})
              </button>
            </div>
          )}
          {d.perfurante && !protecaoFeita && (
            <div className="guiado-perfurante">
              <p>
                <strong>Golpe Perfurante!</strong> Diga a {nome}: role 1 Dado de Façanha +{' '}
                {p.dadosSucesso} Dado(s) de Sucesso (Proteção {protecao(heroi)}). Precisa de{' '}
                {p.numeroAlvo} ou mais.
                {p.exausto ? ' Está Exausto: 1, 2 e 3 valem zero.' : ''}
              </p>
              <div className="guiado-linha">
                <button
                  className="botao claro pequeno"
                  onClick={() => {
                    setProtecaoFeita(true)
                    setFeito((f) => [...f, `${nome} passou na Proteção.`])
                  }}
                >
                  Passou
                </button>
                <button className="botao pequeno perigo" onClick={protecaoFalhou}>
                  Falhou
                </button>
              </div>
            </div>
          )}
        </>
      )}
      {feito.map((l, i) => (
        <p key={i} className="tenue">
          ✓ {l}
        </p>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Cola: o cartão "Combate" do Guia do Historiador                    */
/* ------------------------------------------------------------------ */

export function ColaDoCombate() {
  return (
    <details className="painel cola-combate" open>
      <summary>
        <strong>Cola do combate</strong> <span className="tenue">(cartão do seu Guia do Historiador)</span>
      </summary>
      <div className="cola-colunas">
        <div>
          <h4>A rodada</h4>
          <p>Posturas → Engajamento → Heróis agem (Vanguarda, Aberta, Defensiva, Retaguarda) → Inimigos agem → <strong>+</strong> na rodada.</p>
          <p>Cada um: 1 ação principal + 1 secundária.</p>
        </div>
        <div>
          <h4>Herói ataca</h4>
          <ol>
            <li>Jogador rola Façanha + Proficiência contra NA de FORÇA + Bloqueio do inimigo.</li>
            <li>Acertou: inimigo perde o Dano. Cada 6 = 1 ícone.</li>
            <li>10 ou Runa: Golpe Perfurante. Inimigo rola Armadura contra o Ferimento.</li>
            <li>Falhou: 1 ferimento. Ferimentos = Poder: morre.</li>
          </ol>
          <p className="tenue">Use o painel “Herói ataca”: ele faz os passos 2 a 4.</p>
        </div>
        <div>
          <h4>Inimigo ataca</h4>
          <ol>
            <li>Clique em <strong>→ Nome</strong> no cartão do inimigo. Vanguarda +1d, Defensiva −1d.</li>
            <li>Acertou: herói perde o Dano. Cada 6: Golpe Pesado (+ Atributo do inimigo).</li>
            <li>10 ou Olho: Golpe Perfurante. Jogador rola Proteção contra o Ferimento.</li>
            <li>Falhou: Ferido. Já estava Ferido: Morrendo.</li>
          </ol>
          <p className="tenue">A armadura nunca reduz o Dano: só serve no passo 3.</p>
        </div>
      </div>
    </details>
  )
}
