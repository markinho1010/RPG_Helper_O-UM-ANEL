import { useState } from 'react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMesa } from '../nucleo/mesa'
import { CULTURAS, IDS_PERICIA, IDS_PROFICIENCIA, novoId } from '../nucleo/personagem'
import type { IdPericia, IdProficiencia } from '../nucleo/tipos'
import {
  ARMADURAS,
  ARMAS,
  COMO_INVOCAR,
  ELMO,
  ESCUDOS,
  armaDoCatalogo,
  armaProibida,
  atributoDaPericia,
  descricaoDaPericia,
  dicaDaCaracteristica,
  itemDeArma,
  nomeDaPericia,
} from '../nucleo/regras'
import {
  CHAMADOS,
  ETAPAS,
  EXPERIENCIA_ANTERIOR,
  atributosDo,
  chamadoDo,
  culturaDo,
  etapasCompletas,
  finalizar,
  pendencias,
  periciaFinal,
  periciasBase,
  podeSeguir,
  pontosRestantes,
  somaAtributos,
  somaEsperada,
  proficienciaFinal,
  proximoNivelPericia,
  proximoNivelProficiencia,
  rascunhoVazio,
  temAtributoExtra,
} from '../nucleo/criacao'
import type { IdEtapa, Rascunho } from '../nucleo/criacao'
import { Dica, Envolver } from '../componentes/Ajuda'
import Retrato, { imagemDaCultura, imagemDoPatrono } from '../componentes/Retrato'
import pericias from '../catalogo/pericias.json'
import opcoes from '../catalogo/opcoes.json'
import './criacao.css'

const ROTULO_ATRIBUTO = { forca: 'FORÇA', coracao: 'CORAÇÃO', astucia: 'ASTÚCIA' } as const

export default function Criacao() {
  const { enviar } = useMesa()
  const navegar = useNavigate()
  const [r, setR] = useState<Rascunho>(rascunhoVazio)
  const [etapa, setEtapa] = useState<IdEtapa>('cultura')

  const mudar = (mudanca: Partial<Rascunho>) => setR((atual) => ({ ...atual, ...mudanca }))
  const completas = etapasCompletas(r)
  const indice = ETAPAS.findIndex((e) => e.id === etapa)
  const atual = ETAPAS[indice]
  const faltas = pendencias(r, etapa)
  const ultima = indice === ETAPAS.length - 1

  const concluir = () => {
    const personagem = finalizar(r, (id) => {
      const arma = armaDoCatalogo(id)
      return arma ? itemDeArma(arma, arma.maos === '2', novoId()) : null
    })
    enviar({ tipo: 'personagem', personagem })
    localStorage.setItem('personagemAtual', personagem.id)
    navegar('/jogador')
  }

  return (
    <div className="pagina criacao">
      <ol className="trilha-etapas">
        {ETAPAS.map((e, i) => {
          const alcancavel = i <= indice || ETAPAS.slice(0, i).every((x) => completas.has(x.id))
          return (
            <li key={e.id}>
              <button
                className={`passo ${etapa === e.id ? 'atual' : ''} ${completas.has(e.id) ? 'feito' : ''}`}
                disabled={!alcancavel}
                onClick={() => setEtapa(e.id)}
              >
                <span className="passo-numero">{i + 1}</span>
                <span className="passo-nome">{e.nome}</span>
              </button>
            </li>
          )
        })}
      </ol>

      <section className="painel etapa">
        <header>
          <h2>{atual.nome}</h2>
          <span className="direita">{atual.passo}</span>
        </header>

        {etapa === 'cultura' && <EtapaCultura r={r} mudar={mudar} />}
        {etapa === 'atributos' && <EtapaAtributos r={r} mudar={mudar} />}
        {etapa === 'pericias' && <EtapaPericias r={r} mudar={mudar} />}
        {etapa === 'caracteristicas' && <EtapaCaracteristicas r={r} mudar={mudar} />}
        {etapa === 'chamado' && <EtapaChamado r={r} mudar={mudar} />}
        {etapa === 'experiencia' && <EtapaExperiencia r={r} mudar={mudar} />}
        {etapa === 'equipamento' && <EtapaEquipamento r={r} mudar={mudar} />}
        {etapa === 'identidade' && <EtapaIdentidade r={r} mudar={mudar} />}
      </section>

      <div className="rodape-criacao">
        <button
          className="botao claro"
          disabled={indice === 0}
          onClick={() => setEtapa(ETAPAS[indice - 1].id)}
        >
          ← Voltar
        </button>

        <div className="pendencias">
          {faltas.map((f) => (
            <span key={f}>{f}</span>
          ))}
        </div>

        {ultima ? (
          <button className="botao" disabled={!podeSeguir(r, etapa)} onClick={concluir}>
            Criar o herói
          </button>
        ) : (
          <button
            className="botao"
            disabled={!podeSeguir(r, etapa)}
            onClick={() => setEtapa(ETAPAS[indice + 1].id)}
          >
            Continuar →
          </button>
        )}
      </div>

      {r.cultura && <Resumo r={r} />}
    </div>
  )
}

/* ---------------------------------------------------------------- */

function EtapaCultura({ r, mudar }: Passo) {
  return (
    <>
      <p className="guia">
        É a escolha mais importante da ficha: define suas perícias iniciais, sua Bênção Cultural, o
        Padrão de Vida e as fórmulas de Resistência, Esperança e Bloqueio.
      </p>
      <div className="grade-cartoes">
        {CULTURAS.map((c) => (
          <button
            key={c.id}
            className={`cartao-grande ${r.cultura === c.id ? 'ativa' : ''}`}
            onClick={() =>
              mudar({
                cultura: c.id,
                conjunto: -1,
                atributoExtra: null,
                periciaFavorecida: null,
                proficienciaPrincipal: null,
                proficienciaLivre: null,
                caracteristicas: [],
                gastos: { pericias: {}, proficiencias: {} },
                armadura: null,
                escudo: null,
                armas: [],
              })
            }
          >
            <Retrato
              src={imagemDaCultura(c.id)}
              alt={c.nome}
              className="topo-do-cartao"
              proporcao="4 / 3"
            />
            <strong>{c.nome}</strong>
            <span className="cartao-destaque">{c.bencao.nome}</span>
            <span className="tenue">{c.bencao.texto}</span>
            {c.tracoCultural && (
              <span className="cartao-restricao">
                {c.tracoCultural.nome}: {c.tracoCultural.texto}
              </span>
            )}
            <span className="cartao-numeros">
              Resistência FOR +{c.derivadas.resistencia} · Esperança COR +{c.derivadas.esperanca} ·
              Bloqueio AST +{c.derivadas.bloqueio}
            </span>
            <span className="tenue">{c.idade.texto}</span>
          </button>
        ))}
      </div>
    </>
  )
}

/** As seis perícias governadas por um Atributo, em texto corrido. */
function periciasDoAtributo(a: 'forca' | 'coracao' | 'astucia'): string {
  return IDS_PERICIA.filter((id) => atributoDaPericia(id) === a)
    .map((id) => nomeDaPericia(id))
    .join(', ')
}

/** O que cada Atributo puxa consigo, além das perícias da própria coluna. */
function influenciaDoAtributo(a: 'forca' | 'coracao' | 'astucia', valor: number): string {
  if (a === 'forca') {
    return `O perfil físico: vigor, presença, destreza. Define sua Resistência máxima, quanto você recupera num descanso (${valor} pontos) e é o Número Alvo de todas as jogadas de ataque.`
  }
  if (a === 'coracao') {
    return 'A força do espírito: carisma, empatia, fortitude. Define sua Esperança máxima e é o Número Alvo das jogadas de VALOR, usadas para resistir ao Pavor.'
  }
  return 'A aptidão mental: raciocínio rápido, estudo, criatividade. Define seu Bloqueio e é o Número Alvo das jogadas de SABEDORIA, usadas contra feitiçaria e ganância.'
}

function EtapaAtributos({ r, mudar }: Passo) {
  const cultura = culturaDo(r)!
  const finais = atributosDo(r)
  const livre = r.atributosLivres !== null
  const soma = somaAtributos(r)
  const esperada = somaEsperada(r)

  const rolar = () => {
    // O livro manda jogar um Dado de Sucesso para sortear o conjunto.
    const dado = Math.floor(Math.random() * 6)
    mudar({ conjunto: dado, atributosLivres: null })
  }

  const abrirLivre = () => {
    // Começa do que já estava escolhido, para não perder o trabalho.
    const partida = r.conjunto >= 0 ? finais : { forca: 4, coracao: 4, astucia: 4 }
    mudar({ atributosLivres: { ...partida } })
  }

  const mudarLivre = (chave: 'forca' | 'coracao' | 'astucia', valor: number) => {
    if (!r.atributosLivres) return
    mudar({ atributosLivres: { ...r.atributosLivres, [chave]: Math.max(0, valor) } })
  }

  return (
    <>
      <p className="guia">
        Escolha um dos seis conjuntos da sua Cultura, jogue um Dado de Sucesso e aceite o que vier,
        ou preencha os três à mão. Os conjuntos do livro sempre somam {esperada}.
      </p>

      <div className="modos-atributo">
        <button className={livre ? 'botao claro' : 'botao'} onClick={() => mudar({ atributosLivres: null })}>
          Conjuntos da Cultura
        </button>
        <button className="botao claro" onClick={rolar}>
          Jogar um Dado de Sucesso
        </button>
        <button className={livre ? 'botao' : 'botao claro'} onClick={abrirLivre}>
          Preencher à mão
        </button>
        <span className="tenue">
          <Dica termo="atributos" /> Cada NA é 20 menos o Atributo — quanto maior, mais fácil.
        </span>
      </div>

      {livre && (
        <div className="atributos-livres">
          {(['forca', 'coracao', 'astucia'] as const).map((a) => (
            <div key={a} className="campo">
              <label>{ROTULO_ATRIBUTO[a]}</label>
              <input
                type="number"
                min={0}
                max={12}
                value={r.atributosLivres![a]}
                onChange={(e) => mudarLivre(a, Number(e.target.value) || 0)}
              />
              <span className="tenue">NA {20 - r.atributosLivres![a]}</span>
            </div>
          ))}
          <div className={`soma-atributos ${soma === esperada ? 'confere' : 'difere'}`}>
            <span className="tenue">Soma</span>
            <strong>{soma}</strong>
            <span className="tenue">
              {soma === esperada
                ? `igual aos conjuntos do livro`
                : `os conjuntos do livro somam ${esperada}`}
            </span>
          </div>
        </div>
      )}

      {!livre && (
      <table className="tabela-conjuntos">
        <thead>
          <tr>
            <th>Dado</th>
            <th>FORÇA</th>
            <th>CORAÇÃO</th>
            <th>ASTÚCIA</th>
            <th>NAs</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {cultura.atributos.map((a, i) => (
            <tr key={a.resultado} className={r.conjunto === i ? 'escolhido' : ''}>
              <td className="numero">{a.resultado}</td>
              <td className="numero">{a.forca}</td>
              <td className="numero">{a.coracao}</td>
              <td className="numero">{a.astucia}</td>
              <td className="tenue">
                {20 - a.forca} / {20 - a.coracao} / {20 - a.astucia}
              </td>
              <td>
                <button
                  className={r.conjunto === i ? 'botao pequeno' : 'botao claro pequeno'}
                  onClick={() => mudar({ conjunto: i })}
                >
                  {r.conjunto === i ? 'escolhido' : 'escolher'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      )}

      {!livre && temAtributoExtra(r) && r.conjunto >= 0 && (
        <div className="destaque-regra">
          <strong>Reis dos Homens</strong> — os Patrulheiros do Norte somam 1 ponto a um Atributo à
          escolha.
          <div className="linha" style={{ marginTop: 8 }}>
            {(['forca', 'coracao', 'astucia'] as const).map((a) => (
              <button
                key={a}
                className={r.atributoExtra === a ? 'botao pequeno' : 'botao claro pequeno'}
                onClick={() => mudar({ atributoExtra: a })}
              >
                +1 {ROTULO_ATRIBUTO[a]}
              </button>
            ))}
          </div>
        </div>
      )}

      {(r.conjunto >= 0 || livre) && (
        <div className="previa-derivadas">
          {(['forca', 'coracao', 'astucia'] as const).map((a) => (
            <Envolver
              key={a}
              className="celula-derivada"
              titulo={`${ROTULO_ATRIBUTO[a]} ${finais[a]}`}
              texto={influenciaDoAtributo(a, finais[a])}
              regra={`Número Alvo ${20 - finais[a]} nestas seis perícias: ${periciasDoAtributo(a)}.`}
            >
              <span className="tenue">{ROTULO_ATRIBUTO[a]}</span>
              <strong>{finais[a]}</strong>
              <span className="tenue">NA {20 - finais[a]}</span>
            </Envolver>
          ))}
          <Envolver
            className="celula-derivada"
            titulo={`Resistência ${cultura.derivadas.resistencia + finais.forca}`}
            texto="O vigor do herói. Cai com golpes em combate, esforço extenuante e qualquer dano. A zero, ele desmaia e acorda em uma hora com 1 ponto."
            regra={`${cultura.derivadas.resistencia} da sua Cultura + FORÇA ${finais.forca}. Você fica Exausto quando ela cai a um valor igual ou menor que a sua Carga, e recupera ${finais.forca} num descanso curto.`}
          >
            <span className="tenue">Resistência</span>
            <strong>{cultura.derivadas.resistencia + finais.forca}</strong>
          </Envolver>
          <Envolver
            className="celula-derivada"
            titulo={`Esperança ${cultura.derivadas.esperanca + finais.coracao}`}
            texto="A reserva de vigor espiritual — o empurrão a mais quando as chances são ruins."
            regra={`${cultura.derivadas.esperanca} da sua Cultura + CORAÇÃO ${finais.coracao}. Gaste 1 ponto antes de uma jogada para ganhar 1 dado, ou 2 se estiver Inspirado. Você fica Arrasado quando a Sombra iguala a Esperança atual.`}
          >
            <span className="tenue">Esperança</span>
            <strong>{cultura.derivadas.esperanca + finais.coracao}</strong>
          </Envolver>
          <Envolver
            className="celula-derivada"
            titulo={`Bloqueio ${cultura.derivadas.bloqueio + finais.astucia}`}
            texto="Sua capacidade de desviar ou evitar um golpe. É a sua defesa em combate."
            regra={`${cultura.derivadas.bloqueio} da sua Cultura + ASTÚCIA ${finais.astucia}. É o Número Alvo que os inimigos precisam alcançar para acertar você — um escudo ainda soma de +1 a +3.`}
          >
            <span className="tenue">Bloqueio</span>
            <strong>{cultura.derivadas.bloqueio + finais.astucia}</strong>
          </Envolver>
        </div>
      )}
    </>
  )
}

/**
 * Explicacao de uma pericia, usada na etapa de Pericias, na do Chamado e na de
 * Experiencia Anterior. Fica num componente so para as tres dizerem o mesmo.
 */
function DicaPericia({
  id,
  nivel,
  atributos,
  className,
  notaFavorecida = false,
  children,
}: {
  id: IdPericia
  nivel: number
  atributos: { forca: number; coracao: number; astucia: number }
  className?: string
  /** Acrescenta o que mudaria se a pericia fosse marcada como Favorecida. */
  notaFavorecida?: boolean
  children: ReactNode
}) {
  const atributo = atributoDaPericia(id)
  const na = 20 - atributos[atributo]
  const favorecida = notaFavorecida
    ? ' Como Favorecida, seriam 2 Dados de Façanha, ficando o melhor.'
    : ''
  return (
    <Envolver
      className={className}
      titulo={`${nomeDaPericia(id)} ${nivel} — ${rotuloDoNivel(nivel, 'pericia')}`}
      texto={descricaoDaPericia(id)}
      regra={
        nivel === 0
          ? `Inábil: você joga só o Dado de Façanha contra o NA de ${ROTULO_ATRIBUTO[atributo]} ${na}.${favorecida}`
          : `Você joga ${nivel} Dado(s) de Sucesso mais o Dado de Façanha, contra o NA de ${ROTULO_ATRIBUTO[atributo]} ${na}.${favorecida}`
      }
    >
      {children}
    </Envolver>
  )
}

/** O mesmo para uma Proficiencia de Combate: armas cobertas e efeito do nivel. */
function DicaProficiencia({
  id,
  nivel,
  naForca,
  className,
  children,
}: {
  id: IdProficiencia
  nivel: number
  naForca: number
  className?: string
  children: ReactNode
}) {
  return (
    <Envolver
      className={className}
      titulo={`${pericias.proficienciasCombate.find((x) => x.id === id)?.nome} ${nivel} — ${rotuloDoNivel(nivel, 'proficiencia')}`}
      texto={`Cobre estas armas: ${armasDaProficiencia(id)}.`}
      regra={efeitoDoNivel(nivel, naForca)}
    >
      {children}
    </Envolver>
  )
}

/** Nome do degrau de competencia: Inabil, Pobre, Mediano, Bom... (p. 30). */
function rotuloDoNivel(nivel: number, tipo: 'pericia' | 'proficiencia'): string {
  const linha = pericias.niveis.find((n) => n.nivel === nivel)
  if (!linha) return ''
  return tipo === 'pericia' ? linha.pericia : linha.proficiencia
}

/** As armas da tabela que usam uma Proficiencia, em texto corrido. */
function armasDaProficiencia(id: IdProficiencia): string {
  return ARMAS.filter((a) => a.proficiencia === id)
    .map((a) => a.nome)
    .join(', ')
}

/**
 * O que o nivel de uma Proficiencia muda na pratica: cada nivel e um Dado de
 * Sucesso a mais na jogada de ataque.
 */
function efeitoDoNivel(nivel: number, naForca: number): string {
  if (nivel === 0) {
    return `Sem treinamento: você joga só o Dado de Façanha, sem nenhum Dado de Sucesso, contra o NA de FORÇA ${naForca} somado ao Bloqueio do inimigo.`
  }
  const dados = `${nivel} Dado${nivel > 1 ? 's' : ''} de Sucesso`
  const comparacao =
    nivel === 1
      ? ' Um nível a mais seria um dado a mais na jogada.'
      : ` É ${nivel - 1} dado${nivel - 1 > 1 ? 's' : ''} a mais do que o nível ${nivel - 1}.`
  return `Você joga ${dados} mais o Dado de Façanha, contra o NA de FORÇA ${naForca} somado ao Bloqueio do inimigo.${comparacao}`
}

function EtapaPericias({ r, mudar }: Passo) {
  const cultura = culturaDo(r)!
  const base = periciasBase(r)
  const atributos = atributosDo(r)
  const naDe = (a: 'forca' | 'coracao' | 'astucia') => 20 - atributos[a]

  return (
    <>
      <p className="guia">
        Estes são os níveis que a sua Cultura dá. Marque <strong>uma</strong> como Favorecida — nela
        você joga 2 Dados de Façanha e fica com o melhor.
      </p>

      <div className="pericias-grade">
        {(['forca', 'coracao', 'astucia'] as const).map((atributo) => (
          <div key={atributo} className="pericias-coluna">
            <h4>{ROTULO_ATRIBUTO[atributo]}</h4>
            {IDS_PERICIA.filter((id) => atributoDaPericia(id) === atributo).map((id) => (
              <DicaPericia
                key={id}
                id={id}
                nivel={base[id]}
                atributos={atributos}
                className="envolve-linha-pericia"
                notaFavorecida
              >
                <button
                  className={`linha-pericia ${r.periciaFavorecida === id ? 'favorecida-escolhida' : ''}`}
                  onClick={() => mudar({ periciaFavorecida: id })}
                >
                  <span className="losango">◆</span>
                  <span className="nome">{nomeDaPericia(id)}</span>
                  <span className="nivel">{base[id]}</span>
                </button>
              </DicaPericia>
            ))}
          </div>
        ))}
      </div>

      <h4 className="sub">Proficiências de Combate</h4>
      <p className="guia">
        Sua Cultura oferece nível {cultura.proficiencias.nivel} numa destas duas, e mais 1 nível numa
        proficiência à sua escolha.
      </p>
      <div className="escolha-proficiencia">
        <div>
          <span className="tenue">Nível {cultura.proficiencias.nivel}</span>
          <div className="linha">
            {cultura.proficiencias.escolha.map((id) => (
              <Envolver
                key={id}
                titulo={`${pericias.proficienciasCombate.find((x) => x.id === id)?.nome} ${cultura.proficiencias.nivel} — ${rotuloDoNivel(cultura.proficiencias.nivel, 'proficiencia')}`}
                texto={`Cobre estas armas: ${armasDaProficiencia(id as IdProficiencia)}.`}
                regra={efeitoDoNivel(cultura.proficiencias.nivel, naDe('forca'))}
              >
                <button
                  className={r.proficienciaPrincipal === id ? 'botao pequeno' : 'botao claro pequeno'}
                  onClick={() => mudar({ proficienciaPrincipal: id as IdProficiencia })}
                >
                  {pericias.proficienciasCombate.find((x) => x.id === id)?.nome}
                </button>
              </Envolver>
            ))}
          </div>
        </div>
        <div>
          <span className="tenue">Nível 1, à sua escolha</span>
          <div className="linha">
            {IDS_PROFICIENCIA.map((id) => {
              // Se for a mesma da escolha anterior, ela fica no nivel maior.
              const nivel =
                r.proficienciaPrincipal === id ? cultura.proficiencias.nivel : 1
              return (
                <Envolver
                  key={id}
                  titulo={`${pericias.proficienciasCombate.find((x) => x.id === id)?.nome} ${nivel} — ${rotuloDoNivel(nivel, 'proficiencia')}`}
                  texto={`Cobre estas armas: ${armasDaProficiencia(id)}.`}
                  regra={
                    r.proficienciaPrincipal === id
                      ? `Você já escolheu esta acima, então ela fica no nível ${nivel}. ${efeitoDoNivel(nivel, naDe('forca'))}`
                      : efeitoDoNivel(1, naDe('forca'))
                  }
                >
                  <button
                    className={r.proficienciaLivre === id ? 'botao pequeno' : 'botao claro pequeno'}
                    onClick={() => mudar({ proficienciaLivre: id })}
                  >
                    {pericias.proficienciasCombate.find((x) => x.id === id)?.nome}
                  </button>
                </Envolver>
              )
            })}
          </div>
        </div>
      </div>
    </>
  )
}

function EtapaCaracteristicas({ r, mudar }: Passo) {
  const cultura = culturaDo(r)!
  const alternar = (traco: string) => {
    const tem = r.caracteristicas.includes(traco)
    if (tem) mudar({ caracteristicas: r.caracteristicas.filter((x) => x !== traco) })
    else if (r.caracteristicas.length < 2) mudar({ caracteristicas: [...r.caracteristicas, traco] })
  }

  return (
    <>
      <p className="guia">
        Escolha <strong>duas</strong> entre as oito do seu povo. Invocar uma que caiba na cena deixa
        seu herói Inspirado, e aí gastar Esperança rende 2 dados em vez de 1.
      </p>
      <div className="grade-tracos">
        {cultura.caracteristicas.map((traco) => (
          // A mesma dica da ficha: a regra de invocar mora no catálogo, para
          // não existir uma segunda redação dela por aqui.
          <Envolver
            key={traco}
            titulo={traco}
            texto={dicaDaCaracteristica(traco)?.texto ?? ''}
            regra={COMO_INVOCAR.regra}
          >
            <button
              className={`traco ${r.caracteristicas.includes(traco) ? 'ativa' : ''}`}
              onClick={() => alternar(traco)}
            >
              {traco}
            </button>
          </Envolver>
        ))}
      </div>
      <p className="tenue">
        O seu Chamado ainda vai somar uma Característica própria, na etapa seguinte.
      </p>
    </>
  )
}

function EtapaChamado({ r, mudar }: Passo) {
  const chamado = chamadoDo(r)
  const atributos = atributosDo(r)
  const caminho = chamado
    ? opcoes.caminhosSombra.find((c) => c.id === chamado.caminhoSombra)
    : null

  const alternarPericia = (id: IdPericia) => {
    const tem = r.periciasDoChamado.includes(id)
    if (tem) mudar({ periciasDoChamado: r.periciasDoChamado.filter((x) => x !== id) })
    else if (r.periciasDoChamado.length < 2) {
      mudar({ periciasDoChamado: [...r.periciasDoChamado, id] })
    }
  }

  return (
    <>
      <p className="guia">
        O que empurrou seu herói para a estrada. O Chamado traz duas Perícias Favorecidas, uma
        Característica Notável própria — e o Caminho da Sombra que o espreita.
      </p>
      <div className="grade-cartoes">
        {CHAMADOS.map((c) => {
          const rumo = opcoes.caminhosSombra.find((x) => x.id === c.caminhoSombra)
          return (
            <Envolver
              key={c.id}
              className="cartao-envolto"
              titulo={c.nome}
              texto={`Perícias Favorecidas: escolha duas entre ${c.periciasFavorecidas
                .map((id) => nomeDaPericia(id as IdPericia))
                .join(', ')}. Característica Notável: ${c.caracteristica.nome}.`}
              regra={`Caminho da Sombra: ${rumo?.nome ?? '—'}. ${rumo?.texto ?? ''}`}
            >
              <button
                className={`cartao-grande ${r.chamado === c.id ? 'ativa' : ''}`}
                onClick={() => mudar({ chamado: c.id, periciasDoChamado: [] })}
              >
                <strong>{c.nome}</strong>
                <span className="tenue">{c.descricao}</span>
                <span className="cartao-destaque">{c.caracteristica.nome}</span>
                <span className="tenue">{c.caracteristica.texto}</span>
              </button>
            </Envolver>
          )
        })}
      </div>

      {chamado && (
        <>
          <h4 className="sub">Marque 2 das 3 como Favorecidas</h4>
          <div className="linha">
            {chamado.periciasFavorecidas.map((id) => (
              <DicaPericia
                key={id}
                id={id as IdPericia}
                nivel={periciaFinal(r, id as IdPericia)}
                atributos={atributos}
                notaFavorecida
              >
                <button
                  className={
                    r.periciasDoChamado.includes(id as IdPericia)
                      ? 'botao pequeno'
                      : 'botao claro pequeno'
                  }
                  onClick={() => alternarPericia(id as IdPericia)}
                >
                  {nomeDaPericia(id as IdPericia)}
                </button>
              </DicaPericia>
            ))}
          </div>

          {caminho && (
            <div className="destaque-sombra">
              <strong>Caminho da Sombra: {caminho.nome}</strong>
              <p>{caminho.texto}</p>
            </div>
          )}
        </>
      )}
    </>
  )
}

function EtapaExperiencia({ r, mudar }: Passo) {
  const restantes = pontosRestantes(r)
  const base = periciasBase(r)
  const atributos = atributosDo(r)

  const comprar = (id: IdPericia, delta: number) => {
    const atuais = r.gastos.pericias[id] ?? 0
    if (delta > 0 && !proximoNivelPericia(r, id).cabe) return
    if (delta < 0 && atuais === 0) return
    mudar({
      gastos: { ...r.gastos, pericias: { ...r.gastos.pericias, [id]: atuais + delta } },
    })
  }

  const comprarProf = (id: IdProficiencia, delta: number) => {
    const atuais = r.gastos.proficiencias[id] ?? 0
    if (delta > 0 && !proximoNivelProficiencia(r, id).cabe) return
    if (delta < 0 && atuais === 0) return
    mudar({
      gastos: { ...r.gastos, proficiencias: { ...r.gastos.proficiencias, [id]: atuais + delta } },
    })
  }

  return (
    <>
      <p className="guia">
        A vida que seu herói levou antes de sair pela estrada. Você tem{' '}
        {EXPERIENCIA_ANTERIOR.pontos} pontos. Perícias custam 1, 2, 3 e 5 para chegar aos níveis 1 a
        4; Proficiências custam 2, 4 e 6 para os níveis 1 a 3.
      </p>

      <div className="contador-pontos">
        <span className="tenue">Pontos restantes</span>
        <strong className={restantes === 0 ? 'zerado' : ''}>{restantes}</strong>
        <span className="tenue">de {EXPERIENCIA_ANTERIOR.pontos}</span>
        {restantes > 0 && (
          <button
            className="botao claro pequeno espaco"
            onClick={() => mudar({ gastos: { pericias: {}, proficiencias: {} } })}
          >
            recomeçar
          </button>
        )}
      </div>

      <div className="pericias-grade">
        {(['forca', 'coracao', 'astucia'] as const).map((atributo) => (
          <div key={atributo} className="pericias-coluna">
            <h4>{ROTULO_ATRIBUTO[atributo]}</h4>
            {IDS_PERICIA.filter((id) => atributoDaPericia(id) === atributo).map((id) => {
              const proximo = proximoNivelPericia(r, id)
              const comprados = r.gastos.pericias[id] ?? 0
              return (
                <div key={id} className="linha-compra">
                  <DicaPericia
                    id={id}
                    nivel={periciaFinal(r, id)}
                    atributos={atributos}
                    className="nome"
                  >
                    {nomeDaPericia(id)}
                  </DicaPericia>
                  <button
                    className="botao claro pequeno"
                    disabled={comprados === 0}
                    onClick={() => comprar(id, -1)}
                  >
                    −
                  </button>
                  <span className="nivel-compra">
                    {periciaFinal(r, id)}
                    {comprados > 0 && <em> (era {base[id]})</em>}
                  </span>
                  <button
                    className="botao claro pequeno"
                    disabled={!proximo.cabe}
                    title={proximo.motivo ?? `Custa ${proximo.custo} ponto(s)`}
                    onClick={() => comprar(id, +1)}
                  >
                    {proximo.custo === null ? '—' : `+${proximo.custo}`}
                  </button>
                </div>
              )
            })}
          </div>
        ))}
      </div>

      <h4 className="sub">Proficiências de Combate</h4>
      <div className="grade-proficiencias-compra">
        {IDS_PROFICIENCIA.map((id) => {
          const proximo = proximoNivelProficiencia(r, id)
          const comprados = r.gastos.proficiencias[id] ?? 0
          return (
            <div key={id} className="linha-compra">
              <DicaProficiencia
                id={id}
                nivel={proficienciaFinal(r, id)}
                naForca={20 - atributos.forca}
                className="nome"
              >
                {pericias.proficienciasCombate.find((x) => x.id === id)?.nome}
              </DicaProficiencia>
              <button
                className="botao claro pequeno"
                disabled={comprados === 0}
                onClick={() => comprarProf(id, -1)}
              >
                −
              </button>
              <span className="nivel-compra">{proficienciaFinal(r, id)}</span>
              <button
                className="botao claro pequeno"
                disabled={!proximo.cabe}
                title={proximo.motivo ?? `Custa ${proximo.custo} ponto(s)`}
                onClick={() => comprarProf(id, +1)}
              >
                {proximo.custo === null ? '—' : `+${proximo.custo}`}
              </button>
            </div>
          )
        })}
      </div>
    </>
  )
}

type ArmaDoCatalogo = (typeof ARMAS)[number]

/** O que os tres numeros de uma arma significam na mesa (p. 99 e 100). */
function textoDaArma(a: ArmaDoCatalogo): string {
  const ferimento =
    a.ferimento === null
      ? 'Não causa Golpe Perfurante.'
      : `Ferimento ${a.ferimento}: o Número Alvo do teste de PROTEÇÃO que o alvo faz para não ficar Ferido quando você consegue um Golpe Perfurante.`
  const duasMaos =
    a.maos === '2'
      ? ' Exige as duas mãos.'
      : a.maos === '1-2'
        ? ` Com as duas mãos o Ferimento sobe para ${a.ferimentoDuasMaos}.`
        : ''
  return `Dano ${a.dano}: a Resistência que o alvo perde num acerto. ${ferimento} Carga ${a.carga}, que conta para deixar você Exausto.${duasMaos}`
}

/**
 * Danos Especiais que a arma destrava, com os numeros ja resolvidos (p. 98).
 * Cada icone de Sucesso do ataque paga um deles.
 */
function danosEspeciaisDaArma(a: ArmaDoCatalogo, forca: number, temEscudo: boolean): string {
  const duasMaos = a.maos === '2'
  const golpePesado = `Golpe Pesado: ${forca + (duasMaos ? 1 : 0)} de Resistência a mais${duasMaos ? ' (sua FORÇA +1 por ser arma de duas mãos)' : ''}`
  const opcoesDefender: Record<string, number> = { machados: 1, briga: 1, espadas: 2, lancas: 3 }
  const opcoesPerfurar: Record<string, number> = { espadas: 1, arcos: 2, lancas: 3 }

  const lista = [golpePesado]
  if (!a.distancia && opcoesDefender[a.proficiencia]) {
    lista.push(`Defender: +${opcoesDefender[a.proficiencia]} de Bloqueio pelo resto da rodada`)
  }
  if (opcoesPerfurar[a.proficiencia]) {
    lista.push(`Perfurar: +${opcoesPerfurar[a.proficiencia]} no Dado de Façanha, podendo virar Golpe Perfurante`)
  }
  if (!a.distancia && temEscudo) {
    lista.push('Pancada de Escudo: empurra o alvo, que perde 1d no resto da rodada')
  }

  const briga =
    a.proficiencia === 'briga'
      ? ' Como arma de Briga, o ataque usa a sua maior Proficiência de Combate e perde (1d).'
      : ''
  return `Cada ícone de Sucesso do ataque paga um destes — ${lista.join('; ')}.${briga}`
}

function EtapaEquipamento({ r, mudar }: Passo) {
  const comProficiencia = IDS_PROFICIENCIA.filter((id) => proficienciaFinal(r, id) > 0)
  const povo = { cultura: r.cultura }
  const forca = atributosDo(r).forca
  const armaduraEscolhida = ARMADURAS.find((x) => x.id === r.armadura)
  const escudoEscolhido = ESCUDOS.find((x) => x.id === r.escudo)
  const meiaCarga = r.cultura === 'anoes'

  const alternarArma = (id: string) => {
    const tem = r.armas.includes(id)
    mudar({ armas: tem ? r.armas.filter((x) => x !== id) : [...r.armas, id] })
  }

  return (
    <>
      <p className="guia">
        Você pode escolher <strong>uma arma para cada Proficiência de Combate em que tem nível</strong>
        , mais armadura, elmo e escudo. Lembre que tudo isso tem Carga — e Carga demais deixa o herói
        Exausto.
      </p>

      {comProficiencia.length === 0 && (
        <p className="tenue">Nenhuma Proficiência com nível. Volte e escolha as suas.</p>
      )}

      {comProficiencia.map((prof) => {
        const nome = pericias.proficienciasCombate.find((x) => x.id === prof)?.nome
        const armasDaProf = ARMAS.filter((a) => a.proficiencia === prof)
        return (
          <div key={prof} className="bloco-armas">
            <h4 className="sub">
              {nome} {proficienciaFinal(r, prof)}
            </h4>
            <div className="grade-armas">
              {armasDaProf.map((a) => {
                const proibida = armaProibida(povo, a.id)
                return (
                  <Envolver
                    key={a.id}
                    className="envolve-arma"
                    titulo={a.nome}
                    texto={proibida ? proibida : textoDaArma(a)}
                    regra={
                      proibida
                        ? undefined
                        : danosEspeciaisDaArma(a, forca, r.escudo !== null)
                    }
                  >
                    <button
                      className={`arma-opcao ${r.armas.includes(a.id) ? 'ativa' : ''} ${proibida ? 'proibida' : ''}`}
                      disabled={!!proibida}
                      onClick={() => alternarArma(a.id)}
                    >
                      <strong>{a.nome}</strong>
                      <span className="tenue">
                        dano {a.dano} · ferim. {a.ferimento ?? '—'} · carga {a.carga}
                      </span>
                    </button>
                  </Envolver>
                )
              })}
            </div>
          </div>
        )
      })}

      <h4 className="sub">Briga</h4>
      <div className="grade-armas">
        {ARMAS.filter((a) => a.proficiencia === 'briga').map((a) => (
          <Envolver
            key={a.id}
            className="envolve-arma"
            titulo={a.nome}
            texto={textoDaArma(a)}
            regra={danosEspeciaisDaArma(a, forca, r.escudo !== null)}
          >
            <button
              className={`arma-opcao ${r.armas.includes(a.id) ? 'ativa' : ''}`}
              onClick={() => alternarArma(a.id)}
            >
              <strong>{a.nome}</strong>
              <span className="tenue">
                dano {a.dano} · ferim. {a.ferimento ?? '—'} · carga {a.carga}
              </span>
            </button>
          </Envolver>
        ))}
      </div>

      <h4 className="sub">Armadura, elmo e escudo</h4>
      <div className="grade-protecao">
        <div className="campo">
          <label>
            Armadura
            {armaduraEscolhida ? (
              <Dica
                titulo={armaduraEscolhida.nome}
                texto={armaduraEscolhida.descricao}
                regra={`Proteção ${armaduraEscolhida.protecao}d: os Dados de Sucesso que você joga no teste de PROTEÇÃO contra um Golpe Perfurante. Carga ${
                  meiaCarga ? Math.ceil(armaduraEscolhida.carga / 2) : armaduraEscolhida.carga
                }${meiaCarga ? ' (Formidável: metade da Carga, arredondando para cima)' : ''}.`}
              />
            ) : (
              <Dica termo="armadura" />
            )}
          </label>
          <select
            value={r.armadura ?? ''}
            onChange={(e) => mudar({ armadura: e.target.value || null })}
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
              regra={`Soma +${ELMO.protecao}d ao teste de PROTEÇÃO. Carga ${
                meiaCarga ? Math.ceil(ELMO.carga / 2) : ELMO.carga
              }${meiaCarga ? ' (Formidável: metade da Carga)' : ''}. Pode ser removido em combate para baixar a Carga.`}
            />
          </label>
          <label className="caixa-elmo">
            <input type="checkbox" checked={r.elmo} onChange={(e) => mudar({ elmo: e.target.checked })} />
            +{ELMO.protecao}d, carga {ELMO.carga}
          </label>
        </div>
        <div className="campo">
          <label>
            Escudo
            {escudoEscolhido ? (
              <Dica
                titulo={escudoEscolhido.nome}
                texto={escudoEscolhido.descricao}
                regra={`Soma +${escudoEscolhido.bloqueio} ao seu Bloqueio, o Número Alvo que os inimigos precisam para acertar você. Carga ${escudoEscolhido.carga} — a Bênção dos anões não vale para escudos. Destrava o dano especial Pancada de Escudo.`}
              />
            ) : (
              <Dica termo="escudo" />
            )}
          </label>
          <select value={r.escudo ?? ''} onChange={(e) => mudar({ escudo: e.target.value || null })}>
            <option value="">sem escudo</option>
            {ESCUDOS.map((s) => (
              <option key={s.id} value={s.id} disabled={!!armaProibida(povo, s.id)}>
                {s.nome} — +{s.bloqueio} Bloqueio, carga {s.carga}
              </option>
            ))}
          </select>
        </div>
      </div>
    </>
  )
}

function EtapaIdentidade({ r, mudar }: Passo) {
  const cultura = culturaDo(r)!
  const patrono = opcoes.patronos.find((p) => p.id === r.patrono)
  // null quando ainda nao ha Chamado escolhido: nao ha o que comparar.
  const casaComOChamado = patrono && r.chamado
    ? patrono.chamadosFavorecidos.includes(r.chamado)
    : null
  return (
    <>
      <p className="guia">
        Falta o mais importante. {cultura.idade.texto} Seu povo fala {cultura.idioma}.
      </p>
      <div className="grade-identidade">
        <div className="campo">
          <label>Nome do herói</label>
          <input
            type="text"
            value={r.nome}
            autoFocus
            onChange={(e) => mudar({ nome: e.target.value })}
          />
        </div>
        <div className="campo">
          <label>Jogador</label>
          <input type="text" value={r.jogador} onChange={(e) => mudar({ jogador: e.target.value })} />
        </div>
        <div className="campo">
          <label>Idade</label>
          <input
            type="number"
            min={0}
            value={r.idade ?? ''}
            placeholder={`${cultura.idade.minima} a ${cultura.idade.maxima}`}
            onChange={(e) => mudar({ idade: e.target.value === '' ? null : Number(e.target.value) })}
          />
        </div>
        <div className="campo">
          <label>
            Patrono da Companhia
            <Dica termo="patrono" />
          </label>
          <select value={r.patrono} onChange={(e) => mudar({ patrono: e.target.value })}>
            <option value="">—</option>
            {opcoes.patronos.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome}
              </option>
            ))}
          </select>
        </div>
      </div>

      {patrono && (
        <div className="cartao-patrono">
          <div className="cartao-patrono-topo">
            <strong>{patrono.nome}</strong>
            <span className="tenue">o Patrono é escolhido pela Companhia inteira</span>
          </div>

          <Retrato src={imagemDoPatrono(patrono.id)} alt={patrono.nome} className="lado" />

          <div className="cartao-patrono-grade">
            <div>
              <span className="tenue">Chamados favorecidos</span>
              <span className="patrono-chamados">
                {patrono.chamadosFavorecidos.map((id) => {
                  const nome = CHAMADOS.find((c) => c.id === id)?.nome ?? id
                  const seu = id === r.chamado
                  return (
                    <span key={id} className={seu ? 'chamado-casado' : ''}>
                      {nome}
                      {seu && ' ✓'}
                    </span>
                  )
                })}
              </span>
            </div>
            <div>
              <span className="tenue">Pontos de Sociedade</span>
              <strong className="patrono-sociedade">
                {patrono.pontosSociedade > 0 ? `+${patrono.pontosSociedade}` : '—'}
              </strong>
            </div>
          </div>

          <div className="patrono-linha">
            <span className="tenue">Vantagem adicional</span>
            <p>{patrono.vantagem}</p>
          </div>
          <div className="patrono-linha">
            <span className="tenue">O que ele busca</span>
            <p>{patrono.objetivo}</p>
          </div>

          {casaComOChamado === false && (
            <p className="patrono-aviso">
              Este Patrono favorece outros Chamados. Não impede nada — só significa que os
              objetivos dele puxam para um lado diferente do seu.
            </p>
          )}
        </div>
      )}
    </>
  )
}

/* ---------------------------------------------------------------- */

function Resumo({ r }: { r: Rascunho }) {
  const cultura = culturaDo(r)!
  const chamado = chamadoDo(r)
  const a = atributosDo(r)
  const favorecidas = [
    ...r.periciasDoChamado.map((id) => nomeDaPericia(id)),
    ...(r.periciaFavorecida ? [nomeDaPericia(r.periciaFavorecida)] : []),
  ]

  return (
    <aside className="painel resumo-criacao">
      <header>
        <h3>{r.nome || 'Herói sem nome'}</h3>
        <span className="direita">{cultura.nome}</span>
      </header>
      <div className="resumo-linhas">
        {r.conjunto >= 0 && (
          <span>
            FOR {a.forca} · COR {a.coracao} · AST {a.astucia}
          </span>
        )}
        {chamado && <span>{chamado.nome}</span>}
        {favorecidas.length > 0 && <span>Favorecidas: {favorecidas.join(', ')}</span>}
        {r.caracteristicas.length > 0 && <span>{r.caracteristicas.join(', ')}</span>}
        {r.armas.length > 0 && (
          <span>{r.armas.map((id) => armaDoCatalogo(id)?.nome).join(', ')}</span>
        )}
      </div>
    </aside>
  )
}

interface Passo {
  r: Rascunho
  mudar: (m: Partial<Rascunho>) => void
}
