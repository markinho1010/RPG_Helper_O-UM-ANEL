import { useMesa } from '../../nucleo/mesa'
import type { EstadoSociedade, Personagem } from '../../nucleo/tipos'
import {
  COMPROMISSOS,
  RECUPERACAO_SOMBRA,
  REGRAS_COMPROMISSOS,
  YULE,
  bonusYule,
  compromissosDisponiveis,
  esperancaRecuperada,
  CUSTO_CURAR_CICATRIZES,
  comprasFeitas,
  curarCicatriz,
  liberarCompras,
  nivelDeSociedade,
  podeCurarCicatrizes,
  limiteCompromissos,
  sombraRemovida,
} from '../../nucleo/sociedade'
import opcoes from '../../catalogo/opcoes.json'
import { Dica } from '../../componentes/Ajuda'

export default function Sociedade() {
  const { mesa, enviar } = useMesa()
  if (!mesa) return null

  const s = mesa.sociedade
  const atualizar = (mudanca: Partial<EstadoSociedade>) =>
    enviar({ tipo: 'sociedade', sociedade: { ...s, ...mudanca } })

  const salvar = (p: Personagem, mudanca: Partial<Personagem>) =>
    enviar({ tipo: 'personagem', personagem: { ...p, ...mudanca } })

  const disponiveis = compromissosDisponiveis(mesa.personagens, s.yule)
  const limite = limiteCompromissos(mesa.personagens, s.yule)
  const escolhidos = s.compromissos.map((x) => x.id)
  const sociedade = nivelDeSociedade(mesa.personagens, opcoes.patronos, s.bonusSociedade)

  /** Recuperação Espiritual: Esperança e Sombra de todos, de uma vez (p. 119). */
  const aplicarRecuperacao = () => {
    for (const p of mesa.personagens) {
      salvar(p, {
        esperancaAtual: p.esperancaAtual + esperancaRecuperada(p, s.yule),
        sombra: p.sombra - sombraRemovida(p, s.sombraRemovida),
      })
    }
    atualizar({ recuperacaoAplicada: true })
  }

  /** No Yule cada herói ganha pontos de Perícia iguais à ASTÚCIA (p. 120). */
  const aplicarBonusYule = () => {
    for (const p of mesa.personagens) {
      salvar(p, {
        idade: p.idade === null ? null : p.idade + 1,
        experiencia: {
          ...p.experiencia,
          pontosPericia: p.experiencia.pontosPericia + bonusYule(p),
        },
      })
    }
    atualizar({ bonusYuleAplicado: true })
  }

  if (!s.ativa) {
    return (
      <section className="painel">
        <header>
          <h3>
            Fase de Sociedade
            <Dica termo="faseSociedade" />
          </h3>
        </header>
        <p className="tenue" style={{ marginTop: 0 }}>
          O descanso entre aventuras. Deve durar de uma semana a uma estação inteira.
        </p>

        <ol className="etapas-sociedade">
          <li>
            <strong>Definir a duração</strong>
            <span>de uma semana a uma estação</span>
          </li>
          <li>
            <strong>Escolher o destino</strong>
            <span>um refúgio que a Companhia já conheça</span>
          </li>
          <li>
            <strong>Fazer as atualizações</strong>
            <span>Esperança, Sombra e a experiência gasta nas fichas</span>
          </li>
          <li>
            <strong>Escolher os Compromissos</strong>
            <span>o que cada um faz com o tempo livre</span>
          </li>
        </ol>
        <div className="campos-jornada">
          <div className="campo">
            <label>Duração</label>
            <input
              type="text"
              value={s.duracao}
              placeholder="duas semanas, uma estação…"
              onChange={(e) => atualizar({ duracao: e.target.value })}
            />
          </div>
          <div className="campo">
            <label>Destino</label>
            <input
              type="text"
              value={s.destino}
              placeholder="Bri, Valfenda…"
              onChange={(e) => atualizar({ destino: e.target.value })}
            />
          </div>
        </div>

        <label className={`escolha-yule ${s.yule ? 'ativa' : ''}`}>
          <input
            type="checkbox"
            checked={s.yule}
            onChange={(e) => atualizar({ yule: e.target.checked })}
          />
          <span>
            <strong>Esta fase é o Yule</strong> — o fim do ano, mais ou menos a cada três Fases de
            Sociedade. Muda bastante coisa: a Esperança volta por inteiro em vez de só o CORAÇÃO,
            cada herói ganha pontos de Perícia iguais à ASTÚCIA e envelhece um ano, e{' '}
            <strong>cada jogador escolhe um Compromisso</strong> em vez de um só para o grupo.
          </span>
        </label>
        <button
          className="botao"
          style={{ marginTop: 14 }}
          onClick={() => {
            // Uma fase nova devolve a todos o direito de subir 1 nivel em cada
            // Pericia e Proficiencia, e um de VALOR ou SABEDORIA (p. 119).
            for (const p of mesa.personagens) salvar(p, liberarCompras(p))
            atualizar({
              ativa: true,
              compromissos: [],
              sombraRemovida: 0,
              recuperacaoAplicada: false,
              bonusYuleAplicado: false,
            })
          }}
        >
          Abrir a Fase de Sociedade
        </button>
      </section>
    )
  }

  return (
    <div className="sociedade">
      <section className="painel">
        <header>
          <h3>
            Fase de Sociedade
            <Dica termo="faseSociedade" />
          </h3>
          <span className="direita">
            {s.yule ? YULE.nome : 'fase comum'}
            {s.destino && ` · ${s.destino}`}
            {s.duracao && ` · ${s.duracao}`}
          </span>
        </header>

        {s.yule && (
          <div className="aviso-yule">
            <strong>{YULE.nome}</strong> — {YULE.texto}
            <ul>
              {YULE.efeitos.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>
        )}

        <button
          className="botao claro pequeno"
          onClick={() => {
            if (confirm('Encerrar a Fase de Sociedade?')) atualizar({ ativa: false })
          }}
        >
          encerrar a fase
        </button>
      </section>

      <section className="painel">
        <header>
          <h3>Nível de Sociedade</h3>
          <span className="direita">o vínculo de confiança entre os companheiros</span>
        </header>
        <div className="nivel-sociedade">
          <strong>{sociedade.total}</strong>
          <ul>
            {sociedade.parcelas.map((p) => (
              <li key={p.rotulo}>
                <span>{p.rotulo}</span>
                <em>+{p.valor}</em>
              </li>
            ))}
          </ul>
        </div>
        <p className="tenue" style={{ marginBottom: 0 }}>
          É gasto na Fase de Sociedade e nas vantagens do Patrono. O Compromisso{' '}
          <strong>Fortalecer a Sociedade</strong> soma +1 até a próxima fase.
        </p>
      </section>

      <section className="painel">
        <header>
          <h3>Recuperação Espiritual</h3>
          <span className="direita">Esperança e Sombra de toda a Companhia</span>
        </header>

        <h4 className="sub">Quanto a Companhia abalou a Sombra?</h4>
        <div className="resistencias">
          <button
            className={`cartao-escolha ${s.sombraRemovida === 0 ? 'ativa' : ''}`}
            onClick={() => atualizar({ sombraRemovida: 0 })}
          >
            <strong>0</strong>
            <span className="cartao-nome">Nada digno de nota</span>
            <span className="tenue">A Fase de Aventura não terminou em vitória contra a Sombra.</span>
          </button>
          {RECUPERACAO_SOMBRA.map((r) => (
            <button
              key={r.pontos}
              className={`cartao-escolha ${s.sombraRemovida === r.pontos ? 'ativa' : ''}`}
              onClick={() => atualizar({ sombraRemovida: r.pontos })}
            >
              <strong>{r.pontos}</strong>
              <span className="cartao-nome">−{r.pontos} de Sombra</span>
              <span className="tenue">{r.texto}</span>
            </button>
          ))}
        </div>

        <table className="tabela-referencia" style={{ marginTop: 14 }}>
          <thead>
            <tr>
              <th>Herói</th>
              <th>Esperança</th>
              <th>Sombra</th>
              <th>Observação</th>
            </tr>
          </thead>
          <tbody>
            {mesa.personagens.map((p) => {
              const esperanca = esperancaRecuperada(p, s.yule)
              const sombra = sombraRemovida(p, s.sombraRemovida)
              return (
                <tr key={p.id}>
                  <td>
                    <strong>{p.nome}</strong>
                  </td>
                  <td className="numero">
                    {p.esperancaAtual} → {p.esperancaAtual + esperanca}
                  </td>
                  <td className="numero">
                    {p.sombra} → {p.sombra - sombra}
                  </td>
                  <td className="tenue">
                    {p.cultura === 'patrulheiros' && 'Fidelidade dos Dúnedain: metade do CORAÇÃO. '}
                    {p.cultura === 'elfos' && s.sombraRemovida > 1 && 'A Longa Derrota: no máximo 1 de Sombra.'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>

        <div className="linha" style={{ marginTop: 12 }}>
          <button className="botao" onClick={aplicarRecuperacao} disabled={s.recuperacaoAplicada}>
            {s.recuperacaoAplicada ? 'Recuperação aplicada' : 'Aplicar à Companhia'}
          </button>
          {s.recuperacaoAplicada && (
            <button className="botao claro pequeno" onClick={() => atualizar({ recuperacaoAplicada: false })}>
              liberar de novo
            </button>
          )}
        </div>

        {s.yule && (
          <div className="linha" style={{ marginTop: 10 }}>
            <button className="botao" onClick={aplicarBonusYule} disabled={s.bonusYuleAplicado}>
              {s.bonusYuleAplicado
                ? 'Bônus de Yule aplicado'
                : 'Aplicar bônus de Yule (+ASTÚCIA em Pontos de Perícia, +1 ano)'}
            </button>
          </div>
        )}
      </section>

      <section className="painel">
        <header>
          <h3>
            Compromissos
            <Dica termo="compromissos" />
          </h3>
          <span className="direita">
            {escolhidos.length} de {limite.total} escolhido(s)
          </span>
        </header>

        <ul className="regras-compromissos">
          {REGRAS_COMPROMISSOS.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>

        <div className="grade-compromissos">
          {disponiveis.map((c) => {
            const escolhido = escolhidos.includes(c.id)
            const chamado = c.chamadoExtra
              ? opcoes.chamados.find((x) => x.id === c.chamadoExtra)?.nome
              : null
            const dono = s.compromissos.find((x) => x.id === c.id)?.heroi ?? ''
              return (
                <div
                  key={c.id}
                  className={`compromisso ${escolhido ? 'ativa' : ''} ${c.extraLiberado ? 'extra' : ''}`}
                >
                  <button
                    className="compromisso-escolher"
                    onClick={() =>
                      atualizar({
                        compromissos: escolhido
                          ? s.compromissos.filter((x) => x.id !== c.id)
                          : [...s.compromissos, { id: c.id, heroi: '' }],
                        // Desmarcar Fortalecer a Sociedade devolve o +1.
                        bonusSociedade:
                          c.id === 'fortalecer-a-sociedade' && escolhido ? 0 : s.bonusSociedade,
                      })
                    }
                  >
                    <div className="compromisso-topo">
                      <strong>{c.nome}</strong>
                      {c.yule && <span className="etiqueta-yule">Yule</span>}
                      {c.extraLiberado && <span className="etiqueta-extra">extra: {chamado}</span>}
                    </div>
                    <span className="tenue">{c.texto}</span>
                    <span className="compromisso-regra">{c.regra}</span>
                  </button>

                  {escolhido && (
                    <div className="compromisso-detalhe">
                      <label className="campo">
                        <span>De quem é</span>
                        <select
                          value={dono}
                          onChange={(e) =>
                            atualizar({
                              compromissos: s.compromissos.map((x) =>
                                x.id === c.id ? { ...x, heroi: e.target.value } : x,
                              ),
                            })
                          }
                        >
                          <option value="">a Companhia</option>
                          {mesa.personagens.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.nome}
                            </option>
                          ))}
                        </select>
                      </label>

                      {c.id === 'fortalecer-a-sociedade' && (
                        <button
                          className={s.bonusSociedade > 0 ? 'botao pequeno' : 'botao claro pequeno'}
                          onClick={() =>
                            atualizar({ bonusSociedade: s.bonusSociedade > 0 ? 0 : 1 })
                          }
                        >
                          {s.bonusSociedade > 0 ? '+1 aplicado à Sociedade' : 'aplicar +1 à Sociedade'}
                        </button>
                      )}

                      {c.id === 'curar-cicatrizes' && (
                        <div className="curar-cicatrizes">
                          {mesa.personagens.filter((p) => p.cicatrizesSombra > 0).length === 0 ? (
                            <span className="tenue">Ninguém tem Cicatriz de Sombra para curar.</span>
                          ) : (
                            mesa.personagens
                              .filter((p) => p.cicatrizesSombra > 0)
                              .map((p) => {
                                const efeito = podeCurarCicatrizes(p)
                                return (
                                  <button
                                    key={p.id}
                                    className="botao claro pequeno"
                                    disabled={!efeito.pode}
                                    title={
                                      efeito.motivo ??
                                      `Gasta ${CUSTO_CURAR_CICATRIZES} Pontos de Aventura e remove 1 Cicatriz`
                                    }
                                    onClick={() => salvar(p, curarCicatriz(p))}
                                  >
                                    {p.nome}: {p.cicatrizesSombra} cicatriz(es) · −1 por{' '}
                                    {CUSTO_CURAR_CICATRIZES}
                                  </button>
                                )
                              })
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
          })}
        </div>

        {disponiveis.length < COMPROMISSOS.length && (
          <p className="tenue">
            Os compromissos de Yule aparecem apenas quando a fase é marcada como Yule.
          </p>
        )}
      </section>

      <section className="painel">
        <header>
          <h3>Experiência acumulada</h3>
          <span className="direita">os jogadores gastam na própria ficha</span>
        </header>
        <table className="tabela-referencia">
          <thead>
            <tr>
              <th>Herói</th>
              <th>Pontos de Perícia</th>
              <th>Pontos de Aventura</th>
              <th>Valor</th>
              <th>Sabedoria</th>
              <th>Comprou nesta fase</th>
            </tr>
          </thead>
          <tbody>
            {mesa.personagens.map((p) => (
              <tr key={p.id}>
                <td>
                  <strong>{p.nome}</strong>
                </td>
                <td className="numero">{p.experiencia.pontosPericia}</td>
                <td className="numero">{p.experiencia.pontosAventura}</td>
                <td className="numero">{p.valor}</td>
                <td className="numero">{p.sabedoria}</td>
                <td className="tenue">
                  {comprasFeitas(p) === 0
                    ? 'nada ainda'
                    : [
                        ...p.comprasDaFase.pericias,
                        ...p.comprasDaFase.proficiencias,
                        ...(p.comprasDaFase.heroico ? [p.comprasDaFase.heroico.toUpperCase()] : []),
                      ].join(', ')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="linha" style={{ marginTop: 10 }}>
          <button
            className="botao claro pequeno"
            title="Devolve a todos o direito de subir mais um nível em cada coisa"
            onClick={() => {
              for (const p of mesa.personagens) salvar(p, liberarCompras(p))
            }}
          >
            liberar as compras de novo
          </button>
        </div>
      </section>

      <section className="painel">
        <header>
          <h3>Anotações da fase</h3>
        </header>
        <textarea value={s.notas} onChange={(e) => atualizar({ notas: e.target.value })} />
      </section>
    </div>
  )
}
