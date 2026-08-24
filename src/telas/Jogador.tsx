import { useEffect, useState } from 'react'
import { useMesa } from '../nucleo/mesa'
import { CULTURAS, IDS_PERICIA, IDS_PROFICIENCIA, novoId, recalcularDerivadas } from '../nucleo/personagem'
import type {
  Atributo,
  IdPericia,
  IdProficiencia,
  ItemGuerra,
  Personagem,
  Postura,
} from '../nucleo/tipos'
import type { Compra } from '../nucleo/sociedade'
import {
  ARMADURAS,
  ARMAS,
  ELMO,
  ESCUDOS,
  POSTURAS,
  armaDoCatalogo,
  armaProibida,
  armaduraDe,
  atributoDaPericia,
  bloqueio,
  cargaEquipamento,
  cargaProtecao,
  cargaTotal,
  condicoes,
  dadosDeAtaque,
  danosEspeciaisDe,
  descansoCurto,
  descansoProlongado,
  descricaoDaPericia,
  dicaDaCaracteristica,
  ehDuasMaos,
  escudoDe,
  ferimentoDaArma,
  itemDeArma,
  montarJogadaPericia,
  nomeDaPericia,
  numeroAlvo,
  protecao,
  requisitoNaoAtendido,
} from '../nucleo/regras'
import CaixaJogada from '../componentes/CaixaJogada'
import type { PedidoJogada } from '../componentes/CaixaJogada'
import { Marcador, Trilha } from '../componentes/comuns'
import { BotaoAjuda, Dica, Envolver } from '../componentes/Ajuda'
import RegistroRolagens from '../componentes/RegistroRolagens'
import { baixarFichas } from '../componentes/arquivo'
import PapeisDeViagem from '../componentes/PapeisDeViagem'
import VisorDeMapa, { MAPA_DOS_JOGADORES } from '../componentes/VisorDeMapa'
import LegendaDosDados from '../componentes/LegendaDosDados'
import pericias from '../catalogo/pericias.json'
import opcoes from '../catalogo/opcoes.json'
import {
  compraDeHeroico,
  compraDePericia,
  compraDeProficiencia,
  comprarHeroico,
  comprarPericia,
  comprarProficiencia,
} from '../nucleo/sociedade'
import './jogador.css'

interface Opcao {
  id: string
  nome: string
}

/**
 * Lista fechada que preserva o que ja estava na ficha: se o valor gravado nao
 * estiver no catalogo (uma ficha antiga, ou um Patrono da sua campanha), ele
 * entra como uma opcao extra em vez de sumir silenciosamente.
 */
function ListaFechada({
  valor,
  itens,
  aoMudar,
}: {
  valor: string
  itens: readonly Opcao[]
  aoMudar: (id: string) => void
}) {
  const conhecido = itens.some((i) => i.id === valor)
  return (
    <select value={valor} onChange={(e) => aoMudar(e.target.value)}>
      <option value="">—</option>
      {itens.map((i) => (
        <option key={i.id} value={i.id}>
          {i.nome}
        </option>
      ))}
      {!conhecido && valor && (
        <option value={valor}>{valor} (fora do livro)</option>
      )}
    </select>
  )
}

const ROTULO_ATRIBUTO: Record<Atributo, string> = {
  forca: 'FORÇA',
  coracao: 'CORAÇÃO',
  astucia: 'ASTÚCIA',
}

export default function Jogador({
  heroiId,
  aoFechar,
  contexto = 'jogador',
}: {
  /**
   * Quando vem preenchido, quem escolhe o heroi e quem chamou — o Historiador
   * abrindo a ficha de um jogador. Sem isto, a ficha lembra a ultima escolhida
   * neste navegador, que e o comportamento do app do jogador.
   */
  heroiId?: string
  /** Mostrado como "Fechar ficha" em vez de "Trocar de herói". */
  aoFechar?: () => void
  contexto?: 'jogador' | 'historiador'
} = {}) {
  const { mesa, enviar } = useMesa()
  const dirigida = heroiId !== undefined
  const [idEscolhido, setIdEscolhido] = useState<string | null>(() =>
    heroiId !== undefined ? null : localStorage.getItem('personagemAtual'),
  )
  const idAtual = dirigida ? heroiId : idEscolhido
  const setIdAtual = dirigida ? () => {} : setIdEscolhido
  // 'jogar' trava os niveis, 'gastar' compra com experiencia, 'editar' e livre
  // (criacao de ficha e correcoes) e nao mexe nos pontos.
  const [modo, setModo] = useState<'jogar' | 'gastar' | 'editar'>('jogar')
  const editando = modo === 'editar'
  // Guarda so o que esta sendo jogado; o pedido e montado a cada render para
  // enxergar a ficha viva — senao "jogar de novo" gastaria Esperanca ja gasta.
  const [jogando, setJogando] = useState<
    | { tipo: 'pericia'; id: IdPericia }
    | { tipo: 'proficiencia'; id: IdProficiencia }
    | { tipo: 'protecao' }
    | { tipo: 'ataque'; item: ItemGuerra }
    | null
  >(null)

  const personagem = mesa?.personagens.find((p) => p.id === idAtual) ?? null

  useEffect(() => {
    // A ficha do Historiador e passageira: lembrar dela atrapalharia o jogador
    // que abrisse o app neste mesmo navegador.
    if (!dirigida && idAtual) localStorage.setItem('personagemAtual', idAtual)
  }, [dirigida, idAtual])

  if (!mesa) return null

  if (!personagem) {
    return (
      <div className="pagina">
        <section className="painel">
          <header>
            <h2>Escolha sua ficha</h2>
          </header>
          {mesa.personagens.length === 0 ? (
            <div className="vazio">
              Nenhum herói criado ainda. Vá em <strong>Início</strong> para criar o primeiro.
            </div>
          ) : (
            <div className="escolha-ficha">
              {mesa.personagens.map((p) => (
                <button key={p.id} className="cartao-heroi" onClick={() => setIdAtual(p.id)}>
                  <strong>{p.nome || 'Sem nome'}</strong>
                  <span className="tenue">
                    {CULTURAS.find((c) => c.id === p.cultura)?.nome}
                    {p.jogador && ` · ${p.jogador}`}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    )
  }

  const p = personagem
  const cultura = CULTURAS.find((c) => c.id === p.cultura)
  const cond = condicoes(p)

  const chamado = opcoes.chamados.find((c) => c.id === p.chamado)
  const padrao = opcoes.padroesVida.find((c) => c.id === p.padraoVida)
  const patrono = opcoes.patronos.find((c) => c.id === p.patrono)
  const caminho = opcoes.caminhosSombra.find((c) => c.id === p.caminhoSombra)

  const atualizar = (mudanca: Partial<Personagem>) => {
    enviar({ tipo: 'personagem', personagem: { ...p, ...mudanca } })
  }

  const registrar = (rotulo: string, jogada: import('../nucleo/dados').Jogada) => {
    enviar({
      tipo: 'rolagem',
      rolagem: {
        id: novoId(),
        em: Date.now(),
        quem: p.nome || 'Herói',
        rotulo,
        total: jogada.total,
        numeroAlvo: jogada.numeroAlvo,
        sucesso: jogada.sucesso,
        icones: jogada.icones,
        detalhe: jogada.motivo,
        oculta: false,
      },
    })
  }

  const pedidoPericia = (id: IdPericia): PedidoJogada => {
    const nome = nomeDaPericia(id)
    return {
      rotulo: `${nome} — ${p.nome}`,
      esperancaDisponivel: p.esperancaAtual,
      inspirado: p.inspirado,
      permiteSucessoMagico: p.cultura === 'elfos' && !cond.arrasado,
      montar: (opcoes) => montarJogadaPericia(p, id, opcoes),
      aoRolar: (jogada, gastouEsperanca) => {
        registrar(nome, jogada)
        if (gastouEsperanca) {
          atualizar({ esperancaAtual: Math.max(0, p.esperancaAtual - 1), inspirado: false })
        }
      },
    }
  }

  /**
   * Ataque com uma arma. O Numero Alvo e o NA de FORÇA mais o Bloqueio do
   * inimigo, que o jogador informa — so o Historiador conhece esse valor.
   */
  const pedidoAtaque = (item: ItemGuerra): PedidoJogada => ({
    rotulo: `Ataque com ${item.nome} — ${p.nome}`,
    esperancaDisponivel: p.esperancaAtual,
    inspirado: p.inspirado,
    alvoEditavel: {
      rotulo: `Bloqueio do inimigo (some ao seu NA de FORÇA ${numeroAlvo(p, 'forca')})`,
      inicial: 0,
    },
    montar: (opcoes) => {
      const base = dadosDeAtaque(p, item)
      const explicacao = [base.explicacao]
      let dados = base.dados

      if (p.postura === 'vanguarda') {
        dados += 1
        explicacao.push('Postura de Vanguarda: +1d')
      }
      if (p.postura === 'defensiva') {
        explicacao.push('Postura Defensiva: perde 1d por oponente que o enfrenta')
      }
      if (opcoes.gastarEsperanca) {
        const ganho = p.inspirado ? 2 : 1
        dados += ganho
        explicacao.push(ganho === 2 ? 'Esperança gasta enquanto Inspirado: +2d' : 'Esperança gasta: +1d')
      }
      if (opcoes.suporte) {
        dados += 1
        explicacao.push('Suporte: +1d')
      }
      if (opcoes.modificador) {
        dados += opcoes.modificador
        explicacao.push(`Circunstância: ${opcoes.modificador > 0 ? '+' : ''}${opcoes.modificador}d`)
      }

      const bloqueioInimigo = opcoes.numeroAlvo ?? 0
      const alvo = numeroAlvo(p, 'forca') + bloqueioInimigo
      explicacao.push(
        `NA de FORÇA ${numeroAlvo(p, 'forca')} + Bloqueio do inimigo ${bloqueioInimigo} = ${alvo}`,
      )
      explicacao.push(
        `Acerto: ${item.dano} de Dano. Um 10 ou a runa no Dado de Façanha é Golpe Perfurante (Ferimento ${item.ferimento}).`,
      )
      if (cond.exausto) explicacao.push('Exausto: Dados de Sucesso com 1, 2 ou 3 contam como zero')
      if (cond.arrasado) explicacao.push('Arrasado: o Olho de Sauron faz a ação falhar')

      return {
        dadosSucesso: Math.max(0, dados),
        favorecida: base.favorecida || !!opcoes.favorecidaExtra,
        desfavorecida: !!opcoes.desfavorecidaExtra,
        exausto: cond.exausto,
        arrasado: cond.arrasado,
        numeroAlvo: alvo,
        explicacao,
      }
    },
    aposSucesso: danosEspeciaisDe(p, item),
    aoRolar: (jogada, gastouEsperanca) => {
      registrar(`Ataque com ${item.nome}`, jogada)
      if (gastouEsperanca) {
        atualizar({ esperancaAtual: Math.max(0, p.esperancaAtual - 1), inspirado: false })
      }
    },
  })

  /**
   * Teste de PROTEÇÃO contra um Golpe Perfurante (p. 99). O Número Alvo é o
   * valor de Ferimento da arma do atacante, que o jogador informa na caixa.
   */
  const pedidoProtecao = (): PedidoJogada => ({
    rotulo: `Teste de PROTEÇÃO — ${p.nome}`,
    esperancaDisponivel: p.esperancaAtual,
    inspirado: p.inspirado,
    alvoEditavel: { rotulo: 'Ferimento da arma do atacante', inicial: 16 },
    montar: (opcoes) => {
      const armadura = armaduraDe(p)
      const explicacao: string[] = []
      let dados = armadura?.protecao ?? 0
      explicacao.push(
        armadura
          ? `${armadura.nome}: ${armadura.protecao}d`
          : 'Sem armadura: nenhum Dado de Sucesso',
      )
      if (p.elmo) {
        dados += ELMO.protecao
        explicacao.push(`Elmo: +${ELMO.protecao}d`)
      }
      if (opcoes.gastarEsperanca) {
        const ganho = p.inspirado ? 2 : 1
        dados += ganho
        explicacao.push(ganho === 2 ? 'Esperança gasta enquanto Inspirado: +2d' : 'Esperança gasta: +1d')
      }
      if (opcoes.modificador) {
        dados += opcoes.modificador
        explicacao.push(`Circunstância: ${opcoes.modificador > 0 ? '+' : ''}${opcoes.modificador}d`)
      }
      explicacao.push('Fracasso significa um Ferimento.')
      if (cond.exausto) explicacao.push('Exausto: Dados de Sucesso com 1, 2 ou 3 contam como zero')
      if (cond.arrasado) explicacao.push('Arrasado: o Olho de Sauron faz a ação falhar')
      return {
        dadosSucesso: Math.max(0, dados),
        favorecida: !!opcoes.favorecidaExtra,
        desfavorecida: !!opcoes.desfavorecidaExtra,
        exausto: cond.exausto,
        arrasado: cond.arrasado,
        numeroAlvo: opcoes.numeroAlvo ?? 16,
        explicacao,
      }
    },
    aoRolar: (jogada, gastouEsperanca) => {
      registrar('Teste de PROTEÇÃO', jogada)
      if (gastouEsperanca) {
        atualizar({ esperancaAtual: Math.max(0, p.esperancaAtual - 1), inspirado: false })
      }
    },
  })

  const pedido =
    jogando === null
      ? null
      : jogando.tipo === 'pericia'
        ? pedidoPericia(jogando.id)
        : jogando.tipo === 'ataque'
          ? pedidoAtaque(jogando.item)
          : pedidoProtecao()

  return (
    <div className="pagina ficha">
      {pedido && <CaixaJogada pedido={pedido} aoFechar={() => setJogando(null)} />}

      {/* ---------- identidade ---------- */}
      <section className="painel identidade">
        <div className="identidade-grade">
          <div className="campo nome-heroi">
            <label>
              Nome
              <Dica termo="nome" />
            </label>
            <input type="text" value={p.nome} onChange={(e) => atualizar({ nome: e.target.value })} />
          </div>
          <div className="campo">
            <label>
              Cultura Heroica
              <Dica termo="cultura" />
            </label>
            <select
              value={p.cultura}
              onChange={(e) =>
                atualizar(recalcularDerivadas({ ...p, cultura: e.target.value }))
              }
            >
              {CULTURAS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </div>
          <div className="campo">
            <label>
              Chamado
              {chamado ? (
                <Dica
                  titulo={chamado.nome}
                  texto={chamado.descricao}
                  regra={`Perícias Favorecidas: escolha duas entre ${chamado.periciasFavorecidas
                    .map((id) => nomeDaPericia(id as IdPericia))
                    .join(', ')}. Característica Notável: ${chamado.caracteristica.nome}.`}
                />
              ) : (
                <Dica termo="chamado" />
              )}
            </label>
            <ListaFechada
              valor={p.chamado}
              itens={opcoes.chamados}
              aoMudar={(id) => {
                // O Caminho da Sombra decorre do Chamado (p. 44); preenche junto,
                // mas so quando o campo ainda esta vazio ou seguia o Chamado antigo.
                const novo = opcoes.chamados.find((c) => c.id === id)
                const seguiaOAntigo =
                  !p.caminhoSombra || p.caminhoSombra === chamado?.caminhoSombra
                atualizar({
                  chamado: id,
                  caminhoSombra: seguiaOAntigo ? (novo?.caminhoSombra ?? '') : p.caminhoSombra,
                })
              }}
            />
          </div>
          <div className="campo">
            <label>
              Padrão de vida
              {padrao ? (
                <Dica
                  titulo={padrao.nome}
                  texto={padrao.descricao}
                  regra={
                    padrao.tesouroInicial === null
                      ? 'Abaixo da tabela de Tesouro: um povo Pobre não equipa aventureiros.'
                      : `Valor de Tesouro deste padrão: ${padrao.tesouroInicial}.`
                  }
                />
              ) : (
                <Dica termo="padraoVida" />
              )}
            </label>
            <ListaFechada
              valor={p.padraoVida}
              itens={opcoes.padroesVida}
              aoMudar={(id) => atualizar({ padraoVida: id })}
            />
          </div>
          <div className="campo">
            <label>
              Patrono
              {patrono ? (
                <Dica
                  titulo={patrono.nome}
                  texto={`Objetivo: ${patrono.objetivo} Favorece ${patrono.chamadosFavorecidos
                    .map((id) => opcoes.chamados.find((c) => c.id === id)?.nome ?? id)
                    .join(' e ')}.`}
                  regra={`${patrono.pontosSociedade > 0 ? `+${patrono.pontosSociedade} ponto(s) de Sociedade. ` : ''}${patrono.vantagem}`}
                />
              ) : (
                <Dica termo="patrono" />
              )}
            </label>
            <ListaFechada
              valor={p.patrono}
              itens={opcoes.patronos}
              aoMudar={(id) => atualizar({ patrono: id })}
            />
          </div>
          <div className="campo">
            <label>
              Caminho da Sombra
              {caminho ? (
                <Dica
                  titulo={caminho.nome}
                  texto={caminho.texto}
                  regra={`É o Caminho da Sombra do Chamado ${
                    opcoes.chamados.find((c) => c.id === caminho.chamado)?.nome ?? caminho.chamado
                  }. Determina os Defeitos que você ganha ao adquirir Cicatrizes de Sombra.`}
                />
              ) : (
                <Dica termo="caminhoSombra" />
              )}
            </label>
            <ListaFechada
              valor={p.caminhoSombra}
              itens={opcoes.caminhosSombra}
              aoMudar={(id) => atualizar({ caminhoSombra: id })}
            />
          </div>
          <div className="acoes-ficha">
            <BotaoAjuda />
            <Envolver termo="modoDaFicha">
              <div className="seletor-modo">
                {(
                  [
                    ['jogar', 'Jogar'],
                    ['gastar', 'Gastar XP'],
                    ['editar', 'Editar'],
                  ] as const
                ).map(([id, rotulo]) => (
                  <button
                    key={id}
                    className={modo === id ? 'ativa' : ''}
                    onClick={() => setModo(id)}
                  >
                    {rotulo}
                  </button>
                ))}
              </div>
            </Envolver>
            <button
              className="botao claro"
              title={
                contexto === 'historiador'
                  ? 'Salvar a ficha atualizada para devolver ao jogador'
                  : 'Salvar esta ficha num arquivo para entregar ao Historiador'
              }
              onClick={() =>
                baixarFichas(
                  [p],
                  contexto === 'historiador' ? 'painel do Historiador' : 'app do jogador',
                )
              }
            >
              Exportar ficha
            </button>
            <button className="botao claro" onClick={() => (aoFechar ? aoFechar() : setIdAtual(null))}>
              {aoFechar ? 'Fechar ficha' : 'Trocar de herói'}
            </button>
          </div>
        </div>

        {cultura && (
          <div className="bencao">
            <Dica termo="bencaoCultural" />{' '}
            <strong>{cultura.bencao.nome}</strong> — {cultura.bencao.texto}
            {cultura.tracoCultural && (
              <>
                {' '}
                <strong>{cultura.tracoCultural.nome}</strong> — {cultura.tracoCultural.texto}
              </>
            )}
          </div>
        )}
      </section>

      <div className="ficha-corpo">
        {/* ---------- coluna esquerda: atributos e condicao ---------- */}
        <div className="coluna">
          <section className="painel">
            <header>
              <h3>
                Atributos
                <Dica termo="atributos" />
              </h3>
              <span className="direita">NA = 20 − Atributo</span>
            </header>
            <div className="atributos">
              {(['forca', 'coracao', 'astucia'] as Atributo[]).map((a) => (
                <div key={a} className="atributo">
                  <Envolver termo={a} className="atributo-nome">
                    {ROTULO_ATRIBUTO[a]}
                  </Envolver>
                  <div className="atributo-valores">
                    <label className="atributo-nivel">
                      <input
                        type="number"
                        min={1}
                        max={9}
                        value={p.atributos[a]}
                        onChange={(e) =>
                          atualizar(
                            recalcularDerivadas({
                              ...p,
                              atributos: { ...p.atributos, [a]: Number(e.target.value) || 0 },
                            }),
                          )
                        }
                      />
                      <span>nível</span>
                    </label>
                    <Envolver termo="numeroAlvo" className="atributo-na">
                      <strong>{numeroAlvo(p, a)}</strong>
                      <span>NA</span>
                    </Envolver>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="painel">
            <header>
              <h3>Condição</h3>
            </header>

            <div className="condicoes">
              <Envolver termo="exausto">
                <Marcador ativo={cond.exausto} tom="aviso">
                  Exausto
                </Marcador>
              </Envolver>
              <Envolver termo="arrasado">
                <Marcador ativo={cond.arrasado} tom="sombra">
                  Arrasado
                </Marcador>
              </Envolver>
              <Envolver termo="ferido">
                <button
                  className="marcador-botao"
                  onClick={() => atualizar({ ferido: !p.ferido })}
                >
                  <Marcador ativo={p.ferido} tom="sangue">
                    Ferido
                  </Marcador>
                </button>
              </Envolver>
              <Envolver termo="inspirado">
                <button className="marcador-botao" onClick={() => atualizar({ inspirado: !p.inspirado })}>
                  <Marcador ativo={p.inspirado} tom="bom">
                    Inspirado
                  </Marcador>
                </button>
              </Envolver>
            </div>

            <div className="trilhas">
              <Trilha
                rotulo="Resistência"
                termo="resistencia"
                valor={p.resistenciaAtual}
                maximo={p.resistenciaMaxima}
                cor="var(--verde)"
                aoMudar={(v) => atualizar({ resistenciaAtual: v })}
              />
              <Trilha
                rotulo="Esperança"
                termo="esperanca"
                valor={p.esperancaAtual}
                maximo={p.esperancaMaxima}
                cor="var(--ouro)"
                aoMudar={(v) => atualizar({ esperancaAtual: v })}
              />
              <Trilha
                rotulo="Fadiga"
                termo="fadiga"
                valor={p.fadiga}
                cor="#a8761c"
                invertido
                aoMudar={(v) => atualizar({ fadiga: v })}
              />
              <Trilha
                rotulo="Sombra"
                termo="sombra"
                valor={p.sombra}
                maximo={p.esperancaMaxima}
                cor="var(--sombra)"
                invertido
                aoMudar={(v) => atualizar({ sombra: v })}
              />
            </div>

            <div className="carga-resumo">
              <div>
                <span className="tenue">
                  Carga do equipamento
                  <Dica termo="carga" />
                </span>
                <strong>{cargaEquipamento(p)}</strong>
              </div>
              <div>
                <span className="tenue">
                  + Fadiga = Carga total
                  <Dica termo="carga" />
                </span>
                <strong className={cond.exausto ? 'alerta' : ''}>{cargaTotal(p)}</strong>
              </div>
              <div>
                <span className="tenue">
                  Bloqueio
                  <Dica termo="bloqueio" />
                </span>
                <strong>{bloqueio(p)}</strong>
              </div>
              <div>
                <span className="tenue">
                  Cicatrizes de Sombra
                  <Dica termo="cicatrizesSombra" />
                </span>
                <input
                  type="number"
                  min={0}
                  value={p.cicatrizesSombra}
                  onChange={(e) => atualizar({ cicatrizesSombra: Number(e.target.value) || 0 })}
                />
              </div>
            </div>

            <div className="linha descansos">
              <Envolver termo="descansoCurto">
                <button
                  className="botao claro pequeno"
                  onClick={() => atualizar({ resistenciaAtual: p.resistenciaAtual + descansoCurto(p) })}
                >
                  Descanso curto (+{descansoCurto(p)})
                </button>
              </Envolver>
              <Envolver termo="descansoProlongado">
                <button
                  className="botao claro pequeno"
                  onClick={() => atualizar({ resistenciaAtual: p.resistenciaAtual + descansoProlongado(p) })}
                >
                  Prolongado (+{descansoProlongado(p)})
                </button>
              </Envolver>
            </div>

            {editando && (
              <div className="editar-maximos">
                <div className="campo">
                  <label>
              Resistência máxima
              <Dica termo="resistencia" />
            </label>
                  <input
                    type="number"
                    value={p.resistenciaMaxima}
                    onChange={(e) => atualizar({ resistenciaMaxima: Number(e.target.value) || 0 })}
                  />
                </div>
                <div className="campo">
                  <label>
              Esperança máxima
              <Dica termo="esperanca" />
            </label>
                  <input
                    type="number"
                    value={p.esperancaMaxima}
                    onChange={(e) => atualizar({ esperancaMaxima: Number(e.target.value) || 0 })}
                  />
                </div>
                <div className="campo">
                  <label>
              Bloqueio base
              <Dica termo="bloqueio" />
            </label>
                  <input
                    type="number"
                    value={p.bloqueioBase}
                    onChange={(e) => atualizar({ bloqueioBase: Number(e.target.value) || 0 })}
                  />
                </div>
              </div>
            )}
          </section>

          <section className="painel">
            <header>
              <h3>
                Postura de combate
                <Dica termo="postura" />
              </h3>
            </header>
            <div className="posturas">
              {(Object.keys(POSTURAS) as Postura[]).map((chave) => {
                const info = POSTURAS[chave]
                const ativa = p.postura === chave
                return (
                  <button
                    key={chave}
                    className={`postura ${ativa ? 'ativa' : ''}`}
                    onClick={() => atualizar({ postura: ativa ? null : chave })}
                  >
                    <strong>{info.nome}</strong>
                    <span className="tenue">{info.tipo}</span>
                    <span className="postura-efeito">Seu ataque: {info.ataqueProprio}</span>
                    <span className="postura-efeito">Contra você: {info.ataquesRecebidos}</span>
                    <span className="postura-tarefa">{info.tarefa}</span>
                  </button>
                )
              })}
            </div>
          </section>
        </div>

        {/* ---------- coluna central: pericias ---------- */}
        <div className="coluna">
          <section className="painel">
            <header>
              <h3>
                Perícias
                <Dica termo="pericias" />
              </h3>
              <span className="direita">clique no nome para jogar</span>
            </header>
            <div className="pericias-grade">
              {(['forca', 'coracao', 'astucia'] as Atributo[]).map((atributo) => (
                <div key={atributo} className="pericias-coluna">
                  <h4>
                    {ROTULO_ATRIBUTO[atributo]}
                    <span className="pericias-na">NA {numeroAlvo(p, atributo)}</span>
                  </h4>
                  {IDS_PERICIA.filter((id) => atributoDaPericia(id) === atributo).map((id) => {
                    const nivel = p.pericias[id]
                    return (
                      <div key={id} className="pericia">
                        <Envolver termo="favorecida" className="envolve-losango">
                          <button
                            className={`favorecida ${nivel.favorecida ? 'marcada' : ''}`}
                            onClick={() =>
                            atualizar({
                              pericias: {
                                ...p.pericias,
                                [id]: { ...nivel, favorecida: !nivel.favorecida },
                              },
                              })
                            }
                          >
                            ◆
                          </button>
                        </Envolver>
                        <Envolver
                          className="envolve-nome"
                          titulo={nomeDaPericia(id)}
                          texto={descricaoDaPericia(id)}
                          regra={`Perícia de ${ROTULO_ATRIBUTO[atributo]} — jogue ${nivel.nivel} Dado(s) de Sucesso contra o NA ${numeroAlvo(p, atributo)}.`}
                        >
                          <button
                            className="pericia-nome"
                            onClick={() => setJogando({ tipo: 'pericia', id })}
                          >
                            {nomeDaPericia(id)}
                          </button>
                        </Envolver>
                        {modo === 'gastar' && (
                          <BotaoCompra
                            compra={compraDePericia(p, id)}
                            moeda="Pontos de Perícia"
                            aoComprar={() => atualizar(comprarPericia(p, id))}
                          />
                        )}
                        <Envolver termo="nivelPericia" className="pontos">
                          {[1, 2, 3, 4, 5, 6].map((n) => (
                            <button
                              key={n}
                              className={`ponto ${n <= nivel.nivel ? 'cheio' : ''}`}
                              disabled={!editando}
                              title={editando ? `Definir nível ${n}` : undefined}
                              onClick={() =>
                                atualizar({
                                  pericias: {
                                    ...p.pericias,
                                    [id]: { ...nivel, nivel: nivel.nivel === n ? n - 1 : n },
                                  },
                                })
                              }
                            />
                          ))}
                        </Envolver>
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          </section>

          <section className="painel">
            <header>
              <h3>
                Proficiências de Combate
                <Dica termo="proficienciasCombate" />
              </h3>
              <span className="direita">o ataque sai pela arma, em Equipamento</span>
            </header>
            <div className="proficiencias">
              {IDS_PROFICIENCIA.map((id) => {
                const nivel = p.proficiencias[id]
                const nome = pericias.proficienciasCombate.find((x) => x.id === id)!.nome
                return (
                  <div key={id} className="pericia">
                    <button
                      className={`favorecida ${nivel.favorecida ? 'marcada' : ''}`}
                      onClick={() =>
                        atualizar({
                          proficiencias: {
                            ...p.proficiencias,
                            [id]: { ...nivel, favorecida: !nivel.favorecida },
                          },
                        })
                      }
                    >
                      ◆
                    </button>
                    <Envolver
                      className="envolve-nome"
                      titulo={nome}
                      texto={`Sua experiência com ${nome.toLowerCase()}.`}
                      regra={`Nível ${nivel.nivel}: ${nivel.nivel} Dado(s) de Sucesso nos ataques com essa arma. O ataque em si sai pela arma, em Equipamento.`}
                    >
                      <span className="pericia-nome estatica">{nome}</span>
                    </Envolver>
                    {modo === 'gastar' && (
                      <BotaoCompra
                        compra={compraDeProficiencia(p, id)}
                        moeda="Pontos de Aventura"
                        aoComprar={() => atualizar(comprarProficiencia(p, id))}
                      />
                    )}
                    <Envolver termo="nivelPericia" className="pontos">
                      {[1, 2, 3, 4, 5, 6].map((n) => (
                        <button
                          key={n}
                          className={`ponto ${n <= nivel.nivel ? 'cheio' : ''}`}
                          disabled={!editando}
                          onClick={() =>
                            atualizar({
                              proficiencias: {
                                ...p.proficiencias,
                                [id]: { ...nivel, nivel: nivel.nivel === n ? n - 1 : n },
                              },
                            })
                          }
                        />
                      ))}
                    </Envolver>
                  </div>
                )
              })}
            </div>

            <Protecao p={p} atualizar={atualizar} aoJogar={() => setJogando({ tipo: 'protecao' })} />
          </section>
        </div>

        {/* ---------- coluna direita: equipamento, traços, notas ---------- */}
        <div className="coluna">
          <ListaEquipamento
            p={p}
            atualizar={atualizar}
            aoAtacar={(item) => setJogando({ tipo: 'ataque', item })}
          />
          <ListaTextos
            titulo="Características Notáveis"
            termo="caracteristicas"
            dica="Invoque uma para ficar Inspirado"
            dicaDe={dicaDaCaracteristica}
            itens={p.caracteristicas}
            sugestoes={cultura?.caracteristicas ?? []}
            aoMudar={(caracteristicas) => atualizar({ caracteristicas })}
          />
          <ListaTextos
            titulo="Virtudes e Recompensas"
            termo="virtudes"
            itens={p.virtudes}
            aoMudar={(virtudes) => atualizar({ virtudes })}
          />
          <ListaTextos
            titulo="Defeitos"
            termo="defeitos"
            dica="Ganhos ao acumular Cicatrizes de Sombra"
            itens={p.defeitos}
            aoMudar={(defeitos) => atualizar({ defeitos })}
          />

          <section className="painel">
            <header>
              <h3>Experiência</h3>
            </header>
            <div className="experiencia">
              {(
                [
                  ['pontosAventura', 'Pontos de Aventura'],
                  ['pontosSociedade', 'Pontos de Sociedade'],
                  ['pontosPericia', 'Pontos de Perícia'],
                ] as const
              ).map(([chave, rotulo]) => (
                <div key={chave} className="campo">
                  <label>
                    {rotulo}
                    <Dica termo={chave} />
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={p.experiencia[chave]}
                    onChange={(e) =>
                      atualizar({
                        experiencia: { ...p.experiencia, [chave]: Number(e.target.value) || 0 },
                      })
                    }
                  />
                </div>
              ))}
              <div className="campo">
                <label>
                  Tesouro
                  <Dica termo="tesouro" />
                </label>
                <input
                  type="number"
                  min={0}
                  value={p.tesouro}
                  onChange={(e) => atualizar({ tesouro: Number(e.target.value) || 0 })}
                />
              </div>
            </div>

            <div className="niveis-heroicos">
              <NivelHeroico
                rotulo="VALOR"
                termo="valor"
                nivel={p.valor}
                compra={compraDeHeroico(p, 'valor')}
                nota="cada nível traz uma Recompensa"
                aoSubir={() => atualizar(comprarHeroico(p, 'valor'))}
              />
              <NivelHeroico
                rotulo="SABEDORIA"
                termo="sabedoria"
                nivel={p.sabedoria}
                compra={compraDeHeroico(p, 'sabedoria')}
                nota="cada nível traz uma Virtude"
                aoSubir={() => atualizar(comprarHeroico(p, 'sabedoria'))}
              />
            </div>

            <p className="tenue" style={{ marginBottom: 0 }}>
              Para subir Perícias e Proficiências, passe a ficha para{' '}
              <strong>Gastar XP</strong>: aparece o custo ao lado de cada uma, e só o que você pode
              pagar fica habilitado.
            </p>
          </section>

          <section className="painel">
            <header>
              <h3>
                Anotações
                <Dica termo="notas" />
              </h3>
            </header>
            <textarea value={p.notas} onChange={(e) => atualizar({ notas: e.target.value })} />
          </section>
        </div>
      </div>

      <PapeisDeViagem
        heroi={p}
        aoEscolher={(papelJornada) => atualizar({ papelJornada })}
      />

      <VisorDeMapa apenas={[MAPA_DOS_JOGADORES]} titulo="Mapa dos Jogadores" />

      <LegendaDosDados />

      <RegistroRolagens rolagens={mesa.rolagens} mostrarOcultas={contexto === 'historiador'} />
    </div>
  )
}

/* ---------------------------------------------------------------- */

function Protecao({
  p,
  atualizar,
  aoJogar,
}: {
  p: Personagem
  atualizar: (m: Partial<Personagem>) => void
  aoJogar: () => void
}) {
  const armadura = armaduraDe(p)
  const escudo = escudoDe(p)
  const avisos = [
    armadura && requisitoNaoAtendido(p, armadura),
    escudo && requisitoNaoAtendido(p, escudo),
  ].filter(Boolean) as string[]

  return (
    <div className="protecao">
      <div className="campo">
        <label>
          Armadura
          {armadura ? (
            <Dica
              titulo={armadura.nome}
              texto={armadura.descricao}
              regra={`Proteção ${armadura.protecao}d · Carga ${armadura.carga}. A Proteção são os Dados de Sucesso do teste contra um Golpe Perfurante.`}
            />
          ) : (
            <Dica termo="armadura" />
          )}
        </label>
        <select
          value={p.armadura ?? ''}
          onChange={(e) => atualizar({ armadura: e.target.value || null })}
        >
          <option value="">sem armadura</option>
          {ARMADURAS.map((a) => (
            <option key={a.id} value={a.id}>
              {a.nome} — {a.protecao}d, carga {a.carga}
            </option>
          ))}
        </select>
      </div>

      <div className="campo">
        <label>
          Elmo
          <Dica
            titulo={ELMO.nome}
            texto={ELMO.descricao}
            regra={`+${ELMO.protecao}d de Proteção · Carga ${ELMO.carga}.`}
          />
        </label>
        <label className="caixa-elmo">
          <input
            type="checkbox"
            checked={p.elmo}
            onChange={(e) => atualizar({ elmo: e.target.checked })}
          />
          usando elmo
        </label>
      </div>

      <div className="campo">
        <label>
          Escudo
          {escudo ? (
            <Dica
              titulo={escudo.nome}
              texto={escudo.descricao}
              regra={`+${escudo.bloqueio} de Bloqueio · Carga ${escudo.carga}.`}
            />
          ) : (
            <Dica termo="escudo" />
          )}
        </label>
        <select
          value={p.escudo ?? ''}
          onChange={(e) => atualizar({ escudo: e.target.value || null })}
        >
          <option value="">sem escudo</option>
          {ESCUDOS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.nome} — +{s.bloqueio}, carga {s.carga}
            </option>
          ))}
        </select>
      </div>

      <div className="resumo-protecao">
        <div>
          <span className="tenue">Proteção</span>
          <strong>{protecao(p)}d</strong>
        </div>
        <div>
          <span className="tenue">Bloqueio</span>
          <strong>{bloqueio(p)}</strong>
        </div>
        <div>
          <span className="tenue">
            Carga defensiva
            {p.cultura === 'anoes' && <em title="Bênção Formidável: metade da Carga de armadura e elmo"> (anã)</em>}
          </span>
          <strong>{cargaProtecao(p)}</strong>
        </div>
        <button className="botao claro pequeno" onClick={aoJogar} disabled={protecao(p) === 0}>
          Teste de PROTEÇÃO
        </button>
      </div>

      {avisos.map((aviso) => (
        <p key={aviso} className="aviso-requisito">
          {aviso}
        </p>
      ))}
    </div>
  )
}


/** VALOR e SABEDORIA: niveis comprados com Pontos de Aventura (p. 119). */
function NivelHeroico({
  rotulo,
  termo,
  nivel,
  compra,
  nota,
  aoSubir,
}: {
  rotulo: string
  termo: string
  nivel: number
  compra: Compra
  nota: string
  aoSubir: () => void
}) {
  return (
    <div className="nivel-heroico">
      <span className="nivel-rotulo">
        {rotulo}
        <Dica termo={termo} />
      </span>
      <strong className="nivel-numero">{nivel}</strong>
      <span className="tenue nivel-nota">{compra.motivo ?? nota}</span>
      {compra.custo === null ? (
        <span className="tenue">nível máximo</span>
      ) : (
        <button
          className="botao claro pequeno"
          disabled={!compra.pode}
          title={compra.motivo ?? `Gasta ${compra.custo} Pontos de Aventura`}
          onClick={aoSubir}
        >
          subir por {compra.custo}
        </button>
      )}
    </div>
  )
}

/** Botao de compra de um nivel, que so habilita quando o heroi pode pagar. */
function BotaoCompra({
  compra,
  moeda,
  aoComprar,
}: {
  compra: Compra
  moeda: string
  aoComprar: () => void
}) {
  if (compra.custo === null) {
    return <span className="custo-nivel maximo" title="Nível máximo">—</span>
  }
  return (
    <button
      className={`custo-nivel botao-compra ${compra.pode ? 'alcancavel' : ''}`}
      disabled={!compra.pode}
      title={compra.motivo ?? `Subir custa ${compra.custo} ${moeda}`}
      onClick={aoComprar}
    >
      {compra.custo}
    </button>
  )
}

/** Uma arma na ficha: da tabela do livro, ou personalizada (nomeada, Recompensa). */
function LinhaArma({
  p,
  item,
  aoTrocar,
  aoRemover,
  aoAtacar,
}: {
  p: Personagem
  item: ItemGuerra
  aoTrocar: (item: ItemGuerra) => void
  aoRemover: () => void
  aoAtacar: () => void
}) {
  const arma = armaDoCatalogo(item.armaId)
  const proibicao = item.armaId ? armaProibida(p, item.armaId) : null
  const versatil = arma?.maos === '1-2'

  return (
    <div className={`arma ${proibicao ? 'proibida' : ''}`}>
      <div className="arma-topo">
        {arma ? (
          <Envolver
            className="arma-nome"
            titulo={arma.nome}
            texto={arma.notas || `Arma de ${arma.proficiencia}.`}
            regra={`Dano ${arma.dano} · Ferimento ${item.ferimento} · Carga ${arma.carga}. O Ferimento é o NA do teste de PROTEÇÃO do alvo.`}
          >
            <strong>{arma.nome}</strong>
          </Envolver>
        ) : (
          <input
            type="text"
            className="arma-nome"
            placeholder="arma personalizada"
            value={item.nome}
            onChange={(e) => aoTrocar({ ...item, nome: e.target.value })}
          />
        )}
        <button className="botao claro pequeno" onClick={aoAtacar} disabled={!!proibicao}>
          atacar
        </button>
        <button className="botao claro pequeno perigo" onClick={aoRemover}>
          ×
        </button>
      </div>

      {arma ? (
        <div className="arma-numeros">
          <span>
            dano <strong>{item.dano}</strong>
          </span>
          <span>
            ferim. <strong>{item.ferimento || '—'}</strong>
          </span>
          <span>
            carga <strong>{item.carga}</strong>
          </span>
          <span className="tenue">{item.proficiencia}</span>
          {versatil && (
            <label className="duas-maos" title="Empunhar com as duas mãos muda o Ferimento">
              <input
                type="checkbox"
                checked={item.duasMaos}
                onChange={(e) =>
                  aoTrocar({
                    ...item,
                    duasMaos: e.target.checked,
                    ferimento: ferimentoDaArma(arma, e.target.checked),
                  })
                }
              />
              2 mãos
            </label>
          )}
          {!versatil && ehDuasMaos(item) && <span className="tenue">2 mãos</span>}
        </div>
      ) : (
        <div className="arma-numeros personalizada">
          {(['dano', 'ferimento', 'carga'] as const).map((campo) => (
            <label key={campo}>
              {campo === 'ferimento' ? 'ferim.' : campo}
              <input
                type="number"
                min={0}
                value={item[campo]}
                onChange={(e) => aoTrocar({ ...item, [campo]: Number(e.target.value) || 0 })}
              />
            </label>
          ))}
          <select
            value={item.proficiencia}
            onChange={(e) =>
              aoTrocar({ ...item, proficiencia: e.target.value as ItemGuerra['proficiencia'] })
            }
          >
            {pericias.proficienciasCombate.map((x) => (
              <option key={x.id} value={x.id}>
                {x.nome}
              </option>
            ))}
            <option value="briga">Briga</option>
          </select>
          <label className="duas-maos">
            <input
              type="checkbox"
              checked={item.duasMaos}
              onChange={(e) => aoTrocar({ ...item, duasMaos: e.target.checked })}
            />
            2 mãos
          </label>
        </div>
      )}

      {proibicao && <p className="aviso-requisito">{proibicao}</p>}
    </div>
  )
}

function ListaEquipamento({
  p,
  atualizar,
  aoAtacar,
}: {
  p: Personagem
  atualizar: (m: Partial<Personagem>) => void
  aoAtacar: (item: ItemGuerra) => void
}) {
  return (
    <section className="painel">
      <header>
        <h3>Equipamento</h3>
        <span className="direita">Carga {cargaEquipamento(p)}</span>
      </header>

      <h4 className="sub">
        Equipamento de guerra
        <Dica termo="equipamentoGuerra" />
      </h4>
      <div className="lista-armas">
        {p.equipamentoGuerra.length === 0 && (
          <p className="tenue" style={{ margin: 0 }}>
            Nenhuma arma. Escolha uma na tabela abaixo.
          </p>
        )}
        {p.equipamentoGuerra.map((item, i) => (
          <LinhaArma
            key={item.id}
            p={p}
            item={item}
            aoTrocar={(novoItem) => {
              const lista = [...p.equipamentoGuerra]
              lista[i] = novoItem
              atualizar({ equipamentoGuerra: lista })
            }}
            aoRemover={() =>
              atualizar({ equipamentoGuerra: p.equipamentoGuerra.filter((x) => x.id !== item.id) })
            }
            aoAtacar={() => aoAtacar(item)}
          />
        ))}
      </div>

      <div className="linha adicionar-arma">
        <select
          value=""
          onChange={(e) => {
            const arma = armaDoCatalogo(e.target.value)
            if (!arma) return
            atualizar({
              equipamentoGuerra: [
                ...p.equipamentoGuerra,
                itemDeArma(arma, arma.maos === '2', novoId()),
              ],
            })
          }}
        >
          <option value="">+ arma da tabela…</option>
          {ARMAS.map((a) => (
            <option key={a.id} value={a.id} disabled={armaProibida(p, a.id) !== null}>
              {a.nome} — dano {a.dano}
              {a.ferimento === null ? '' : `, ferim. ${a.ferimento}`}, carga {a.carga}
              {armaProibida(p, a.id) ? ' (proibida)' : ''}
            </option>
          ))}
        </select>
        <button
          className="botao claro pequeno"
          title="Uma arma fora da tabela: nomeada, com Recompensa, ou improvisada"
          onClick={() =>
            atualizar({
              equipamentoGuerra: [
                ...p.equipamentoGuerra,
                {
                  id: novoId(),
                  armaId: null,
                  nome: '',
                  dano: 0,
                  ferimento: 0,
                  carga: 0,
                  proficiencia: 'espadas',
                  duasMaos: false,
                },
              ],
            })
          }
        >
          + personalizada
        </button>
      </div>

      <h4 className="sub">
        Equipamento de viagem
        <Dica termo="equipamentoViagem" />
      </h4>
      <table className="tabela-equipamento">
        <tbody>
          {p.equipamentoViagem.map((item, i) => (
            <tr key={i}>
              <td>
                <input
                  type="text"
                  value={item.nome}
                  onChange={(e) => {
                    const lista = [...p.equipamentoViagem]
                    lista[i] = { ...item, nome: e.target.value }
                    atualizar({ equipamentoViagem: lista })
                  }}
                />
              </td>
              <td className="numero">
                <input
                  type="number"
                  min={0}
                  value={item.carga}
                  onChange={(e) => {
                    const lista = [...p.equipamentoViagem]
                    lista[i] = { ...item, carga: Number(e.target.value) || 0 }
                    atualizar({ equipamentoViagem: lista })
                  }}
                />
              </td>
              <td>
                <button
                  className="botao claro pequeno perigo"
                  onClick={() =>
                    atualizar({ equipamentoViagem: p.equipamentoViagem.filter((_, j) => j !== i) })
                  }
                >
                  ×
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button
        className="botao claro pequeno"
        onClick={() =>
          atualizar({ equipamentoViagem: [...p.equipamentoViagem, { nome: '', carga: 0 }] })
        }
      >
        + item
      </button>
    </section>
  )
}

function ListaTextos({
  titulo,
  termo,
  dica,
  itens,
  sugestoes = [],
  dicaDe,
  aoMudar,
}: {
  titulo: string
  /** Verbete do glossario aberto pelo marcador ao lado do titulo. */
  termo?: string
  dica?: string
  itens: string[]
  sugestoes?: string[]
  /**
   * O cartao de ajuda de cada item, mostrado ao passar o mouse — inclusive nas
   * sugestoes, que e onde o jogador ainda esta decidindo.
   */
  dicaDe?: (item: string) => { titulo: string; texto: string; regra: string } | null
  aoMudar: (itens: string[]) => void
}) {
  const [novo, setNovo] = useState('')
  const adicionar = (texto: string) => {
    const limpo = texto.trim()
    if (!limpo || itens.includes(limpo)) return
    aoMudar([...itens, limpo])
    setNovo('')
  }

  return (
    <section className="painel">
      <header>
        <h3>
          {titulo}
          {termo && <Dica termo={termo} />}
        </h3>
        {dica && <span className="direita">{dica}</span>}
      </header>
      <div className="fichas-texto">
        {itens.map((item) => {
          const dica = dicaDe?.(item)
          const ficha = (
            <span className="ficha-texto">
              {item}
              <button onClick={() => aoMudar(itens.filter((x) => x !== item))}>×</button>
            </span>
          )
          return dica ? (
            <Envolver key={item} titulo={dica.titulo} texto={dica.texto} regra={dica.regra}>
              {ficha}
            </Envolver>
          ) : (
            <span key={item}>{ficha}</span>
          )
        })}
        {itens.length === 0 && <span className="tenue">nada anotado</span>}
      </div>
      <div className="linha" style={{ marginTop: 8 }}>
        <input
          type="text"
          value={novo}
          onChange={(e) => setNovo(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && adicionar(novo)}
          placeholder="adicionar…"
        />
        <button className="botao claro pequeno" onClick={() => adicionar(novo)}>
          +
        </button>
      </div>
      {sugestoes.length > 0 && (
        <div className="sugestoes">
          {sugestoes
            .filter((s) => !itens.includes(s))
            .map((s) => {
              const dica = dicaDe?.(s)
              const botao = (
                <button className="sugestao" onClick={() => adicionar(s)}>
                  {s}
                </button>
              )
              return dica ? (
                <Envolver key={s} titulo={dica.titulo} texto={dica.texto} regra={dica.regra}>
                  {botao}
                </Envolver>
              ) : (
                <span key={s}>{botao}</span>
              )
            })}
        </div>
      )}
    </section>
  )
}
