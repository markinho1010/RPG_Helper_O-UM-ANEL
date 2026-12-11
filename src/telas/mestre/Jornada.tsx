import { useState } from 'react'
import { useMesa } from '../../nucleo/mesa'
import { novoId } from '../../nucleo/personagem'
import type { EstadoJornada, IdPericia, PapelJornada, Personagem } from '../../nucleo/tipos'
import { montarJogadaPericia, nomeDaPericia } from '../../nucleo/regras'
import { rolar, rolarDadoFacanha } from '../../nucleo/dados'
import type { FaceFacanha, Jogada } from '../../nucleo/dados'
import { faceComoTexto } from '../../componentes/comuns'
import tabelas from '../../catalogo/tabelas.json'
import {
  ESCALA_DA_JORNADA,
  ESTACOES,
  MODIFICADORES_DO_EVENTO,
  consequenciaDoEvento,
  duracaoDaViagem,
  efeitosDoEvento,
  lerJogadaDeMarcha,
  NARRACAO_DE_EVENTOS,
  narracaoDoEvento,
  precisaDividir,
} from '../../nucleo/jornada'
import { ResultadoJogada } from '../../componentes/comuns'
import VisorDeMapa from '../../componentes/VisorDeMapa'
import SaibaMais from '../../componentes/SaibaMais'

const PAPEIS = tabelas.papeisJornada
const REGIOES = tabelas.regioes

interface EventoSorteado {
  face: FaceFacanha
  faces: FaceFacanha[]
  nome: string
  fadiga: number
  papel: PapelJornada
  pericia: IdPericia
  dadoAlvo: number
  /** Qual herói cobriu o papel e fez o teste. Escolhido pelo Historiador. */
  alvo: string
  /** null enquanto o jogador não rolou — que é o ponto todo desta tela. */
  passou: boolean | null
}

/** Consulta a Tabela de Eventos da Jornada com o Dado de Facanha (p. 112). */
function eventoDoDado(face: FaceFacanha) {
  for (const linha of tabelas.eventosJornada) {
    const chave = linha.facanha
    if (typeof chave === 'string') {
      if (face.tipo === chave) return linha
    } else if (face.tipo === 'numero') {
      const [min, max] = chave as number[]
      if (face.valor >= min && face.valor <= max) return linha
    }
  }
  return tabelas.eventosJornada[3]
}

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
  const [sorteado, setSorteado] = useState<EventoSorteado | null>(null)
  // A jogada cujos dados ja pararam. A leitura da marcha entrega o desfecho,
  // entao ela espera a animacao terminar.
  const [assentada, setAssentada] = useState<Jogada | null>(null)
  const [marcha, setMarcha] = useState<{ jogada: Jogada; leitura: ReturnType<typeof lerJogadaDeMarcha> } | null>(
    null,
  )

  if (!mesa) return null
  const { jornada } = mesa

  const atualizar = (mudanca: Partial<EstadoJornada>) =>
    enviar({ tipo: 'jornada', jornada: { ...jornada, ...mudanca } })

  const regiao = REGIOES.find((r) => r.id === jornada.regiao) ?? REGIOES[1]
  // So o Guia faz a Jogada de Marcha (p. 110).
  const guia = mesa.personagens.find((p) => p.papelJornada === 'guia') ?? null

  const gerarEvento = () => {
    // 1. O alvo sai de um Dado de Sucesso; 2. o evento sai do Dado de Facanha.
    const dadoAlvo = Math.floor(Math.random() * 6) + 1
    const alvo =
      tabelas.alvoDoEvento.find((a) => dadoAlvo >= a.dado[0] && dadoAlvo <= a.dado[1]) ??
      tabelas.alvoDoEvento[0]

    const { rolados, escolhido } = rolarDadoFacanha({
      favorecida: regiao.jogada === 'favorecida',
      desfavorecida: regiao.jogada === 'desfavorecida',
    })
    const linha = eventoDoDado(escolhido)

    setSorteado({
      face: escolhido,
      faces: rolados,
      nome: linha.nome,
      fadiga: linha.fadiga,
      papel: alvo.papel as PapelJornada,
      pericia: alvo.pericia as IdPericia,
      dadoAlvo,
      alvo: '',
      passou: null,
    })
  }

  /**
   * Aplica so o que e mecanico, e so depois de o jogador ter rolado. O que e
   * narrativa continua na mao do Historiador.
   */
  const registrarEvento = () => {
    if (!sorteado || sorteado.passou === null) return

    const linha = tabelas.eventosJornada.find((e) => e.nome === sorteado.nome)!
    const alvo = mesa.personagens.find((p) => p.id === sorteado.alvo) ?? null
    const efeitos = efeitosDoEvento(linha, sorteado.passou, alvo?.nome ?? '')

    // Somas por herói, aplicadas de uma vez no fim. Enviar duas ações para o
    // mesmo herói faria a segunda sobrescrever a primeira, porque as duas
    // partiriam da mesma cópia — o Azar, que dá Fadiga a todos e mais 1 ao
    // alvo, perderia uma das duas.
    interface Soma {
      fadiga: number
      sombra: number
      esperanca: number
      ferido: boolean
    }
    const somas = new Map<string, Soma>()
    const soma = (id: string): Soma => {
      if (!somas.has(id)) somas.set(id, { fadiga: 0, sombra: 0, esperanca: 0, ferido: false })
      return somas.get(id)!
    }

    let diasExtras = 0

    for (const efeito of efeitos) {
      const atingidos =
        efeito.quem === 'todos' ? mesa.personagens : alvo ? [alvo] : []

      switch (efeito.tipo) {
        case 'fadiga':
          for (const h of atingidos) soma(h.id).fadiga += efeito.valor
          break
        case 'sombra':
          for (const h of atingidos) soma(h.id).sombra += efeito.valor
          break
        case 'esperanca':
          for (const h of atingidos) soma(h.id).esperanca += efeito.valor
          break
        case 'ferido':
          for (const h of atingidos) soma(h.id).ferido = true
          break
        case 'dias':
          diasExtras += efeito.valor
          break
      }
    }

    for (const [id, s] of somas) {
      const base = mesa.personagens.find((p) => p.id === id)!
      enviar({
        tipo: 'personagem',
        personagem: {
          ...base,
          fadiga: base.fadiga + s.fadiga,
          sombra: base.sombra + s.sombra,
          // A Esperança nunca passa do máximo do herói.
          esperancaAtual: Math.min(base.esperancaMaxima, base.esperancaAtual + s.esperanca),
          ferido: base.ferido || s.ferido,
        },
      })
    }

    atualizar({
      diasDeViagem: Math.max(0, jornada.diasDeViagem + diasExtras),
      eventos: [
        ...jornada.eventos,
        {
          id: novoId(),
          alvo: sorteado.papel,
          pericia: sorteado.pericia,
          evento: sorteado.nome,
          fadiga: sorteado.fadiga,
          resultado: sorteado.passou ? 'sucesso' : 'fracasso',
        },
      ],
    })
    setSorteado(null)
  }

  const candidatos = mesa.personagens.filter((p) => p.papelJornada === sorteado?.papel)

  return (
    <div className="jornada">
      <section className="painel">
        <header>
          <h3>Registro de Jornada</h3>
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

        <div className="papeis">
          {PAPEIS.map((papel) => {
            const quem = mesa.personagens.filter((p) => p.papelJornada === papel.id)
            return (
              <div key={papel.id} className={`papel ${quem.length === 0 ? 'descoberto' : ''}`}>
                <strong>{papel.nome}</strong>
                <span className="tenue">{nomeDaPericia(papel.pericia as IdPericia)}</span>
                <span className="papel-quem">
                  {quem.length === 0 ? 'ninguém' : quem.map((p) => p.nome).join(', ')}
                </span>
                {papel.unico && quem.length > 1 && (
                  <span className="aviso-inline">só pode haver um Guia</span>
                )}
              </div>
            )
          })}
        </div>
        <p className="tenue" style={{ marginBottom: 0 }}>
          Os papéis são escolhidos na aba Companhia ou pelos próprios jogadores na ficha.
        </p>
      </section>

      <VisorDeMapa />

      <section className="painel">
        <header>
          <h3>Jogada de Marcha</h3>
          <span className="direita">quem joga é o Guia, com VIAGEM</span>
        </header>

        <p className="tenue" style={{ marginTop: 0 }}>
          A Jogada de Marcha diz a quantos hexágonos adiante o próximo evento acontece — ou que a
          Companhia chegou, se o alcance cobrir o que falta.
        </p>

        {guia ? (
          <button
            className="botao"
            onClick={() => {
              const montagem = montarJogadaPericia(guia, 'viagem')
              const jogada = rolar({
                numeroAlvo: montagem.numeroAlvo,
                dadosSucesso: montagem.dadosSucesso,
                favorecida: montagem.favorecida,
                desfavorecida: montagem.desfavorecida,
                exausto: montagem.exausto,
                arrasado: montagem.arrasado,
              })
              const restantes = Math.max(
                0,
                jornada.hexagonosTotais - jornada.hexagonosPercorridos,
              )
              setMarcha({ jogada, leitura: lerJogadaDeMarcha(jogada, jornada.estacao, restantes) })
              enviar({
                tipo: 'rolagem',
                rolagem: {
                  id: novoId(),
                  em: Date.now(),
                  quem: guia.nome,
                  rotulo: 'Jogada de Marcha (VIAGEM)',
                  total: jogada.total,
                  numeroAlvo: jogada.numeroAlvo,
                  sucesso: jogada.sucesso,
                  icones: jogada.icones,
                  detalhe: jogada.motivo,
                  oculta: false,
                },
              })
            }}
          >
            Jogar a Marcha por {guia.nome}
          </button>
        ) : (
          <p className="aviso-requisito">
            Ninguém cobre o papel de Guia. Escolha um na aba Companhia — só ele faz a Jogada de
            Marcha.
          </p>
        )}

        {marcha && (
          <div style={{ marginTop: 12 }}>
            <ResultadoJogada jogada={marcha.jogada} aoAssentar={setAssentada} />
            <div
              className={`leitura-marcha ${marcha.leitura.chegou ? 'chegou' : ''} ${
                assentada === marcha.jogada ? '' : 'escondida'
              }`}
            >
              <strong>
                {marcha.leitura.chegou
                  ? 'A Companhia chegou ao destino'
                  : `Próximo evento a ${marcha.leitura.alcance} hexágono(s)`}
              </strong>
              <p>{marcha.leitura.explicacao}</p>
              {!marcha.leitura.chegou && (
                <p className="tenue">Depois de avançar, faltam {marcha.leitura.restantes} hexágono(s).</p>
              )}
              <div className="linha">
                <button
                  className="botao"
                  onClick={() => {
                    atualizar({
                      hexagonosPercorridos: Math.min(
                        jornada.hexagonosTotais,
                        jornada.hexagonosPercorridos + marcha.leitura.alcance,
                      ),
                    })
                    setMarcha(null)
                  }}
                >
                  Avançar {marcha.leitura.alcance} hexágono(s)
                </button>
                <button className="botao claro" onClick={() => setMarcha(null)}>
                  descartar
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      <section className="painel">
        <header>
          <h3>Evento de Jornada</h3>
          <button className="botao pequeno direita" onClick={gerarEvento}>
            gerar evento
          </button>
        </header>

        {!sorteado ? (
          <div className="vazio">
            Role um evento ao entrar num hexágono perigoso ou conforme o ritmo da viagem.
          </div>
        ) : (
          <div className="evento-sorteado">
            <div className="evento-dados">
              <div className="evento-dado">
                <span className="tenue">Dado de Sucesso (alvo)</span>
                <strong>{sorteado.dadoAlvo}</strong>
              </div>
              <div className="evento-dado">
                <span className="tenue">Dado de Façanha ({regiao.nome})</span>
                <div className="linha">
                  {sorteado.faces.map((f, i) => (
                    <span
                      key={i}
                      className={`dado facanha ${f.tipo} ${f === sorteado.face ? '' : 'descartado'}`}
                    >
                      {faceComoTexto(f)}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <h4 className="evento-nome">{sorteado.nome}</h4>

            <PassoNarrar nome={sorteado.nome} />

            <PassoPedirAJogada
              papel={PAPEIS.find((p) => p.id === sorteado.papel)?.nome ?? sorteado.papel}
              pericia={nomeDaPericia(sorteado.pericia)}
              candidatos={candidatos}
              escolhido={sorteado.alvo}
              aoEscolher={(id) => setSorteado({ ...sorteado, alvo: id })}
            />

            <PassoRegistrar
              sorteado={sorteado}
              alvo={mesa.personagens.find((p) => p.id === sorteado.alvo) ?? null}
              aoResponder={(passou) => setSorteado({ ...sorteado, passou })}
              aoRegistrar={registrarEvento}
              aoDescartar={() => setSorteado(null)}
            />
          </div>
        )}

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

      {jornada.eventos.length > 0 && (
          <div className="historico-eventos">
            <h4 className="sub">Eventos desta jornada</h4>
            <ol>
              {jornada.eventos.map((e) => (
                <li key={e.id}>
                  <strong>{e.evento}</strong> — {PAPEIS.find((p) => p.id === e.alvo)?.nome},{' '}
                  {nomeDaPericia(e.pericia)} · {e.fadiga} de Fadiga
                </li>
              ))}
            </ol>
            <button
              className="botao claro pequeno"
              onClick={() => atualizar({ eventos: [], diasDeViagem: 0, hexagonosPercorridos: 0 })}
            >
              encerrar jornada
            </button>
          </div>
        )}
      </section>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  O evento em tres passos                                            */
/* ------------------------------------------------------------------ */

/**
 * Passo 1: o que dizer.
 *
 * O livro dedica uma secao a isto (p. 114) porque a tabela sozinha nao basta —
 * "Escolhas Ruins, 2 de Fadiga" nao e uma cena. Aqui vem o tom do evento, o que
 * aconteceu, exemplos concretos para puxar, e a citacao que o livro usa.
 */
function PassoNarrar({ nome }: { nome: string }) {
  const guia = narracaoDoEvento(nome)
  if (!guia) return null

  return (
    <div className="passo-evento">
      <div className="passo-topo">
        <span className="passo-evento-numero">1</span>
        <strong>Narre a cena</strong>
        <span className="passo-tom">{guia.tom}</span>
      </div>

      <p className="passo-evento-texto">{guia.oQueAconteceu}</p>

      <ul className="exemplos-narracao">
        {guia.exemplos.map((e) => (
          <li key={e}>{e}</li>
        ))}
      </ul>

      <blockquote className="citacao-evento">{guia.citacao}</blockquote>
    </div>
  )
}

/** Passo 2: quem rola, o que rola, e o que anunciar antes. */
function PassoPedirAJogada({
  papel,
  pericia,
  candidatos,
  escolhido,
  aoEscolher,
}: {
  papel: string
  pericia: string
  candidatos: Personagem[]
  escolhido: string
  aoEscolher: (id: string) => void
}) {
  return (
    <div className="passo-evento">
      <div className="passo-topo">
        <span className="passo-evento-numero">2</span>
        <strong>Peça a jogada ao jogador</strong>
      </div>

      <p className="passo-evento-texto">
        Cabe ao <strong>{papel}</strong> fazer um teste de <strong>{pericia}</strong> — na ficha
        dele, não aqui.
      </p>

      {candidatos.length === 0 ? (
        <div className="aviso-inline">
          Ninguém cobre esse papel. Defina os papéis de viagem na aba Companhia antes de seguir.
        </div>
      ) : (
        <div className="escolha-alvo">
          <span className="tenue">Quem fez o teste:</span>
          {candidatos.map((c) => (
            <button
              key={c.id}
              className={`botao pequeno ${escolhido === c.id ? '' : 'claro'}`}
              onClick={() => aoEscolher(c.id)}
            >
              {c.nome}
            </button>
          ))}
        </div>
      )}

      <div className="modificadores-evento">
        <span className="tenue">Anuncie antes de ele rolar:</span>
        {MODIFICADORES_DO_EVENTO.map((m) => (
          <span key={m.id} className="modificador-evento">
            <strong>{m.efeito}</strong> {m.nome.toLowerCase()}
          </span>
        ))}
        <span className="tenue">
          Outro herói no mesmo papel pode dar Suporte.
        </span>
      </div>
    </div>
  )
}

/** Passo 3: o desfecho, e so entao o que o app aplica. */
function PassoRegistrar({
  sorteado,
  alvo,
  aoResponder,
  aoRegistrar,
  aoDescartar,
}: {
  sorteado: EventoSorteado
  alvo: Personagem | null
  aoResponder: (passou: boolean) => void
  aoRegistrar: () => void
  aoDescartar: () => void
}) {
  const linha = tabelas.eventosJornada.find((e) => e.nome === sorteado.nome)!
  const respondeu = sorteado.passou !== null
  const consequencia = respondeu ? consequenciaDoEvento(linha, sorteado.passou!) : null
  const efeitos = respondeu ? efeitosDoEvento(linha, sorteado.passou!, alvo?.nome ?? '') : []

  return (
    <div className="passo-evento">
      <div className="passo-topo">
        <span className="passo-evento-numero">3</span>
        <strong>O que ele tirou?</strong>
      </div>

      <div className="desfecho-evento">
        <button
          className={`botao ${sorteado.passou === true ? '' : 'claro'}`}
          onClick={() => aoResponder(true)}
        >
          Passou
        </button>
        <button
          className={`botao ${sorteado.passou === false ? 'perigo' : 'claro'}`}
          onClick={() => aoResponder(false)}
        >
          Falhou
        </button>
      </div>

      {respondeu && (
        <>
          {consequencia ? (
            <p className="consequencia-evento">{consequencia}</p>
          ) : (
            <p className="tenue consequencia-evento">
              Este desfecho não muda nada além da Fadiga que o evento já cobra.
            </p>
          )}

          {efeitos.length > 0 && (
            <div className="efeitos-evento">
              <span className="tenue">O app aplica:</span>
              <ul>
                {efeitos.map((e, i) => (
                  <li key={i}>{e.texto}</li>
                ))}
              </ul>
              {efeitos.some((e) => e.quem === 'alvo') && !alvo && (
                <div className="aviso-inline">
                  Escolha acima quem fez o teste — sem isso o efeito no alvo não é aplicado.
                </div>
              )}
            </div>
          )}
        </>
      )}

      <div className="acoes-jogada">
        <button className="botao claro" onClick={aoDescartar}>
          Descartar
        </button>
        <button className="botao" disabled={!respondeu} onClick={aoRegistrar}>
          Registrar o evento
        </button>
      </div>
    </div>
  )
}

/**
 * As sete narracoes, para ler antes da sessao.
 *
 * A mesma orientacao aparece dentro do evento sorteado, mas ali ela chega no
 * susto. Aqui da para folhear com calma e ja chegar com ideia do que dizer —
 * que e o que o livro pede quando manda improvisar uma cena curta.
 */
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
