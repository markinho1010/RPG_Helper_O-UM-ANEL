import { useRef, useState } from 'react'
import { useMesa } from '../../nucleo/mesa'
import { novoId } from '../../nucleo/personagem'
import type { Adversario, Combatente, Personagem } from '../../nucleo/tipos'
import type { GrupoDeAcao } from '../../nucleo/regras'
import { POSTURAS, bloqueio, condicoes, ordemDasAcoes } from '../../nucleo/regras'
import { porEmCampo } from '../../nucleo/combate'
import { ResultadoJogada } from '../../componentes/comuns'
import { CartaoPosturas, CartaoDanosEspeciais } from '../../componentes/CartoesDeCombate'
import type { Jogada, OpcoesJogada } from '../../nucleo/dados'
import { EntradaDeDados } from '../../componentes/EntradaDeDados'
import bestiario from '../../catalogo/adversarios.json'
import { ColaDoCombate, DepoisDoAtaqueInimigo, HeroiAtaca } from '../../componentes/AtaqueGuiado'
import type { AtaqueInimigo } from '../../componentes/AtaqueGuiado'
import SaibaMais from '../../componentes/SaibaMais'

const ADVERSARIOS = bestiario.adversarios as unknown as Adversario[]

export default function Combate() {
  const { mesa, enviar } = useMesa()
  const [escolhido, setEscolhido] = useState(ADVERSARIOS[0]?.id ?? '')
  const [quantidade, setQuantidade] = useState(1)
  const [pendente, setPendente] = useState<(Omit<AtaqueInimigo, 'jogada'> & { opcoes: OpcoesJogada }) | null>(null)
  const painelAtaque = useRef<HTMLElement | null>(null)
  const [ultima, setUltima] = useState<{ jogada: Jogada; rotulo: string; ataque?: AtaqueInimigo } | null>(null)

  if (!mesa) return null
  const { combate } = mesa

  const atualizarCombate = (mudanca: Partial<typeof combate>) =>
    enviar({ tipo: 'combate', combate: { ...combate, ...mudanca } })

  const adicionar = () => {
    const modelo = ADVERSARIOS.find((a) => a.id === escolhido)
    if (!modelo) return
    const novos = porEmCampo(modelo, quantidade, combate.combatentes)
    atualizarCombate({ combatentes: [...combate.combatentes, ...novos], ativo: true })
  }

  const registrarRolagem = (rotulo: string, jogada: Jogada, ataque?: AtaqueInimigo) => {
    setUltima({ jogada, rotulo, ataque })
    enviar({
      tipo: 'rolagem',
      rolagem: {
        id: novoId(),
        em: Date.now(),
        quem: 'Historiador',
        rotulo,
        total: jogada.total,
        numeroAlvo: jogada.numeroAlvo,
        sucesso: jogada.sucesso,
        icones: jogada.icones,
        detalhe: jogada.motivo,
        oculta: true,
      },
    })
  }

  const atacar = (combatente: Combatente, indiceAtaque: number, alvo: Personagem) => {
    const modelo = ADVERSARIOS.find((a) => a.id === combatente.adversarioId)
    const ataque = modelo?.ataques[indiceAtaque]
    if (!ataque) return
    // O Bloqueio do heroi e o Numero Alvo do ataque inimigo (p. 29).
    const alvoNumero = bloqueio(alvo)
    const postura = alvo.postura
    let dados = ataque.nivel
    if (postura === 'vanguarda') dados += 1
    if (postura === 'defensiva') dados = Math.max(0, dados - 1)

    const rotulo = `${combatente.nome}: ${ataque.nome} contra ${alvo.nome} (Bloqueio ${alvoNumero})`
    setUltima(null)
    setPendente({
      id: novoId(),
      rotulo,
      opcoes: { numeroAlvo: alvoNumero, dadosSucesso: dados, adversario: true },
      combatenteId: combatente.id,
      alvoId: alvo.id,
      dano: ataque.dano,
      ferimento: ataque.ferimento,
      atributo: modelo?.atributo ?? 0,
    })
    setTimeout(() => painelAtaque.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50)
  }

  const lerAtaque = (jogada: Jogada) => {
    if (!pendente) return
    const { opcoes: _o, ...resto } = pendente
    registrarRolagem(pendente.rotulo, jogada, { ...resto, jogada })
    if (!combate.agiram.includes(pendente.combatenteId)) {
      atualizarCombate({ agiram: [...combate.agiram, pendente.combatenteId] })
    }
    setPendente(null)
  }

  return (
    <div className="combate">
      <ColaDoCombate />
      <section className="painel">
        <header>
          <h3>Rodada de Enfrentamento</h3>
          <div className="direita linha">
            <button
              className="botao claro pequeno"
              onClick={() => atualizarCombate({ rodada: Math.max(0, combate.rodada - 1) })}
            >
              −
            </button>
            <strong style={{ fontSize: 18, minWidth: 22, textAlign: 'center' }}>
              {combate.rodada}
            </strong>
            <button
              className="botao claro pequeno"
              title="Avança a rodada e libera todo mundo para agir de novo"
              onClick={() => atualizarCombate({ rodada: combate.rodada + 1, agiram: [] })}
            >
              +
            </button>
            <button
              className="botao claro pequeno perigo"
              onClick={() => {
                if (confirm('Encerrar o combate e limpar os adversários em campo?')) {
                  atualizarCombate({ ativo: false, rodada: 0, combatentes: [], agiram: [] })
                }
              }}
            >
              encerrar
            </button>
          </div>
        </header>

        <div className="sequencia">
          <span>1. Posição</span>
          <span>2. Engajamento</span>
          <span>3. Resolução</span>
        </div>

        <div className="postura-heroi">
          {mesa.personagens.map((p) => {
            const info = p.postura ? POSTURAS[p.postura] : null
            const cond = condicoes(p)
            return (
              <div key={p.id} className={`heroi-linha ${cond.arrasado ? 'em-sombra' : ''}`}>
                <strong>{p.nome}</strong>
                <select
                  className={`escolhe-postura ${p.postura ?? 'nenhuma'}`}
                  value={p.postura ?? ''}
                  onChange={(e) =>
                    enviar({
                      tipo: 'personagem',
                      personagem: { ...p, postura: (e.target.value || null) as Personagem['postura'] },
                    })
                  }
                >
                  <option value="">sem postura</option>
                  {(Object.keys(POSTURAS) as (keyof typeof POSTURAS)[]).map((k) => (
                    <option key={k} value={k}>
                      {POSTURAS[k].nome}
                    </option>
                  ))}
                </select>
                <span className="tenue">{info?.tipo ?? '—'}</span>
                <span className="tenue">Bloqueio {bloqueio(p)}</span>
                <span className="tenue">
                  Resistência {p.resistenciaAtual}/{p.resistenciaMaxima}
                </span>
                {cond.exausto && <span className="aviso-inline">Exausto</span>}
                {cond.arrasado && <span className="aviso-inline sombra">Arrasado</span>}
                {p.ferido && <span className="aviso-inline sangue">Ferido</span>}
              </div>
            )
          })}
        </div>
      </section>

      <section className="painel">
        <header>
          <h3>Ordem das ações</h3>
          <span className="direita">a Companhia inteira age, depois os adversários</span>
        </header>
        <OrdemDasAcoes
          grupos={ordemDasAcoes(mesa.personagens, combate.combatentes)}
          agiram={combate.agiram}
          aoMarcar={(id) =>
            atualizarCombate({
              agiram: combate.agiram.includes(id)
                ? combate.agiram.filter((x) => x !== id)
                : [...combate.agiram, id],
            })
          }
          aoLimpar={() => atualizarCombate({ agiram: [] })}
        />
      </section>

      <HeroiAtaca adversarios={ADVERSARIOS} />

      <section className="painel">
        <header>
          <h3>Adversários em campo</h3>
          <div className="direita linha">
            <select value={escolhido} onChange={(e) => setEscolhido(e.target.value)}>
              {ADVERSARIOS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nome}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              max={12}
              value={quantidade}
              style={{ width: 60 }}
              onChange={(e) => setQuantidade(Math.max(1, Number(e.target.value) || 1))}
            />
            <button className="botao pequeno" onClick={adicionar}>
              pôr em campo
            </button>
          </div>
        </header>

        {combate.combatentes.length === 0 ? (
          <div className="vazio">Nenhum adversário em campo.</div>
        ) : (
          <div className="lista-combatentes">
            {combate.combatentes.map((c) => {
              const modelo = ADVERSARIOS.find((a) => a.id === c.adversarioId)
              if (!modelo) return null
              return (
                <div key={c.id} className={`combatente ${c.abatido ? 'abatido' : ''}`}>
                  <div className="combatente-topo">
                    <strong>{c.nome}</strong>
                    <span className="tenue">
                      Bloqueio +{modelo.bloqueio} · Armadura {modelo.armadura} · Atributo{' '}
                      {modelo.atributo}
                    </span>
                    <button
                      className="botao claro pequeno espaco"
                      onClick={() =>
                        atualizarCombate({
                          combatentes: combate.combatentes.map((x) =>
                            x.id === c.id ? { ...x, abatido: !x.abatido } : x,
                          ),
                        })
                      }
                    >
                      {c.abatido ? 'de volta' : 'abater'}
                    </button>
                    <button
                      className="botao claro pequeno perigo"
                      onClick={() =>
                        atualizarCombate({
                          combatentes: combate.combatentes.filter((x) => x.id !== c.id),
                        })
                      }
                    >
                      ×
                    </button>
                  </div>

                  <div className="combatente-vitais">
                    <ContadorInline
                      rotulo="Resistência"
                      valor={c.resistenciaAtual}
                      maximo={modelo.resistencia}
                      aoMudar={(v) =>
                        atualizarCombate({
                          combatentes: combate.combatentes.map((x) =>
                            x.id === c.id ? { ...x, resistenciaAtual: v } : x,
                          ),
                        })
                      }
                    />
                    <ContadorInline
                      rotulo={modelo.tipoVontade === 'odio' ? 'Ódio' : 'Determinação'}
                      valor={c.vontadeAtual}
                      maximo={modelo.vontade}
                      aoMudar={(v) =>
                        atualizarCombate({
                          combatentes: combate.combatentes.map((x) =>
                            x.id === c.id ? { ...x, vontadeAtual: v } : x,
                          ),
                        })
                      }
                    />
                  </div>

                  <div className="ataques">
                    {modelo.ataques.map((ataque, i) => (
                      <div key={i} className="ataque">
                        <span className="ataque-nome">
                          {ataque.nome} {ataque.nivel} ({ataque.dano}/{ataque.ferimento})
                        </span>
                        {ataque.especiais.length > 0 && (
                          <span className="tenue">{ataque.especiais.join(', ')}</span>
                        )}
                        <div className="alvos">
                          {mesa.personagens.map((p) => (
                            <button
                              key={p.id}
                              className="botao claro pequeno"
                              title={`Atacar ${p.nome} — NA ${bloqueio(p)}`}
                              onClick={() => atacar(c, i, p)}
                            >
                              → {p.nome.split(' ')[0]}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  {modelo.habilidades[0]?.texto && (
                    <details className="habilidades">
                      <summary>Habilidades mortais</summary>
                      <p>{modelo.habilidades[0].texto}</p>
                    </details>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>

      {pendente && (
        <section className="painel guiado" ref={painelAtaque}>
          <header>
            <h3>Ataque do inimigo</h3>
            <button className="botao claro pequeno direita" onClick={() => setPendente(null)}>
              cancelar
            </button>
          </header>
          <p style={{ marginTop: 0 }}>{pendente.rotulo}</p>
          <EntradaDeDados key={pendente.id} opcoes={pendente.opcoes} aoConfirmar={lerAtaque} />
        </section>
      )}

      {ultima && (
        <section className="painel">
          <header>
            <h3>Resultado do ataque</h3>
            <span className="direita">oculta dos jogadores</span>
          </header>
          <ResultadoJogada jogada={ultima.jogada} rotulo={ultima.rotulo} />
          {ultima.ataque && (
            <DepoisDoAtaqueInimigo key={ultima.ataque.id} ataque={ultima.ataque} />
          )}
          <p className="tenue" style={{ marginBottom: 0 }}>
            Para adversários, o Olho de Sauron é sucesso automático e a runa de Gandalf vale zero.
          </p>
        </section>
      )}

      <SaibaMais titulo="Saiba mais: posturas e Danos Especiais">
        <CartaoPosturas />
        <CartaoDanosEspeciais />
      </SaibaMais>
    </div>
  )
}

/**
 * A ordem em que as acoes saem: cada grupo de postura na sequencia do livro, e
 * os adversarios por ultimo. Marcar quem ja agiu evita perder a conta.
 */
function OrdemDasAcoes({
  grupos,
  agiram,
  aoMarcar,
  aoLimpar,
}: {
  grupos: GrupoDeAcao[]
  agiram: string[]
  aoMarcar: (id: string) => void
  aoLimpar: () => void
}) {
  const total = grupos.reduce((s, g) => s + g.atores.length, 0)
  const feitos = agiram.length

  if (total === 0) {
    return <div className="vazio">Ninguém em campo ainda.</div>
  }

  return (
    <>
      <div className="ordem-progresso">
        <span className="tenue">
          {feitos} de {total} já agiram
        </span>
        {feitos > 0 && (
          <button className="botao claro pequeno espaco" onClick={aoLimpar}>
            limpar marcas
          </button>
        )}
      </div>

      <ol className="ordem-grupos">
        {grupos.map((g, i) => (
          <li key={`${g.rotulo}-${i}`} className={`ordem-grupo ${g.postura ?? ''} ${g.inimigos ? 'inimigos' : ''}`}>
            <div className="ordem-grupo-topo">
              <span className="ordem-numero">{i + 1}</span>
              <strong>{g.rotulo}</strong>
              <span className="tenue">{g.nota}</span>
            </div>
            <div className="ordem-atores">
              {g.atores.map((a) => {
                const jaAgiu = agiram.includes(a.id)
                return (
                  <button
                    key={a.id}
                    className={`ordem-ator ${jaAgiu ? 'agiu' : ''}`}
                    onClick={() => aoMarcar(a.id)}
                    title={jaAgiu ? 'Marcar como ainda por agir' : 'Marcar como já tendo agido'}
                  >
                    <span className="ordem-marca">{jaAgiu ? '✓' : ''}</span>
                    <span className="ordem-nome">{a.nome}</span>
                    {a.detalhe && <span className="tenue">{a.detalhe}</span>}
                  </button>
                )
              })}
            </div>
          </li>
        ))}
      </ol>

      <p className="tenue ordem-nota">
        Na sua vez, cada herói faz <strong>uma ação principal</strong> — atacar ou uma Tarefa de
        Combate — e <strong>uma ação secundária</strong>, antes ou depois. Heróis na mesma postura
        decidem entre si quem vai primeiro.
      </p>
    </>
  )
}

function ContadorInline({
  rotulo,
  valor,
  maximo,
  aoMudar,
}: {
  rotulo: string
  valor: number
  maximo: number
  aoMudar: (v: number) => void
}) {
  return (
    <div className="contador-inline">
      <span className="tenue">{rotulo}</span>
      <button className="botao claro pequeno" onClick={() => aoMudar(Math.max(0, valor - 1))}>
        −
      </button>
      <strong>
        {valor}
        <em>/{maximo}</em>
      </strong>
      <button className="botao claro pequeno" onClick={() => aoMudar(valor + 1)}>
        +
      </button>
    </div>
  )
}
