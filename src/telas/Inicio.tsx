/**
 * A porta do app do jogador: os herois deste navegador.
 *
 * Aqui tambem fica a ponte com o Historiador. Como as duas aplicacoes nao se
 * falam, exportar nao e um extra — e a unica forma de a ficha chegar a mesa —,
 * entao a instrucao de como fazer isso vem junto e nao depende de ninguem
 * lembrar de procurar.
 */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMesa } from '../nucleo/mesa'
import { CULTURAS, criarPersonagem } from '../nucleo/personagem'
import { baixarFichas } from '../componentes/arquivo'
import ImportarFichas from '../componentes/ImportarFichas'
import opcoes from '../catalogo/opcoes.json'
import './inicio.css'

export default function Inicio() {
  const { mesa, enviar } = useMesa()
  const navegar = useNavigate()
  const [nome, setNome] = useState('')
  const [jogador, setJogador] = useState('')
  const [cultura, setCultura] = useState(CULTURAS[0].id)

  if (!mesa) return null

  const herois = mesa.personagens

  const criar = () => {
    if (!nome.trim()) return
    const personagem = criarPersonagem(cultura, nome.trim(), jogador.trim())
    enviar({ tipo: 'personagem', personagem })
    localStorage.setItem('personagemAtual', personagem.id)
    setNome('')
    setJogador('')
    navegar('/jogador')
  }

  const abrir = (id: string) => {
    localStorage.setItem('personagemAtual', id)
    navegar('/jogador')
  }

  return (
    <div className="pagina inicio">
      <section className="painel">
        <header>
          <h2>Meus heróis</h2>
          <div className="direita">
            {herois.length} herói{herois.length === 1 ? '' : 's'}
          </div>
        </header>

        {herois.length === 0 ? (
          <div className="vazio">Nenhum herói ainda. Crie o primeiro abaixo.</div>
        ) : (
          <>
            <ul className="lista-herois">
              {herois.map((p) => {
                const c = CULTURAS.find((x) => x.id === p.cultura)
                return (
                  <li key={p.id}>
                    <button className="cartao-heroi" onClick={() => abrir(p.id)}>
                      <strong>{p.nome || 'Sem nome'}</strong>
                      <span className="tenue">
                        {c?.nome}
                        {p.jogador && ` · ${p.jogador}`}
                      </span>
                    </button>
                    <button
                      className="botao claro pequeno"
                      title="Salvar a ficha num arquivo para entregar ao Historiador"
                      onClick={() => baixarFichas([p])}
                    >
                      exportar
                    </button>
                    <button
                      className="botao claro pequeno perigo"
                      title="Apagar deste navegador"
                      onClick={() => {
                        if (
                          confirm(
                            `Apagar ${p.nome || 'este herói'} deste navegador? ` +
                              'Se você não exportou a ficha, ela se perde.',
                          )
                        ) {
                          enviar({ tipo: 'removerPersonagem', id: p.id })
                        }
                      }}
                    >
                      apagar
                    </button>
                  </li>
                )
              })}
            </ul>

            {herois.length > 1 && (
              <div className="linha-exportar">
                <button className="botao claro pequeno" onClick={() => baixarFichas(herois)}>
                  exportar os {herois.length} num arquivo só
                </button>
              </div>
            )}
          </>
        )}
      </section>

      <section className="painel">
        <header>
          <h2>Entregar a ficha ao Historiador</h2>
        </header>
        <ol className="instrucoes">
          <li>
            Clique em <strong>exportar</strong> ao lado do seu herói. O navegador salva um arquivo{' '}
            <code>.json</code>.
          </li>
          <li>Mande esse arquivo para o Historiador — pendrive, mensagem, e-mail, tanto faz.</li>
          <li>
            Ele abre em <strong>Companhia → Importar fichas</strong> e o herói entra na mesa dele.
          </li>
          <li>
            Mudou algo importante durante a sessão? Exporte de novo e mande outra vez: como o herói
            é o mesmo, a ficha dele é <em>substituída</em>, não duplicada.
          </li>
        </ol>
        <p className="tenue">
          Esta aplicação não fala com servidor nenhum. Sua ficha fica guardada apenas neste
          navegador, e o arquivo exportado é a única cópia que sai daqui — vale exportar de vez em
          quando, nem que seja como cópia de segurança.
        </p>
      </section>

      <ImportarFichas
        naMesa={herois}
        titulo="Abrir uma ficha salva"
        ajuda="Para continuar num outro computador, ou recuperar uma ficha exportada antes. Se o herói já estiver aqui, a versão do arquivo substitui a atual."
        aoImportar={(lista) => {
          for (const personagem of lista) enviar({ tipo: 'personagem', personagem })
          if (lista.length === 1) localStorage.setItem('personagemAtual', lista[0].id)
        }}
      />

      <section className="painel">
        <header>
          <h2>Novo Herói-jogador</h2>
        </header>

        {/* O assistente é o caminho recomendado, e por isso ocupa a tela toda:
            antes ele era um botão do mesmo tamanho do formulário ao lado, e
            quem chegava de fora não tinha como saber por onde começar. */}
        <button className="chamada-assistente" onClick={() => navegar('/criar')}>
          <span className="chamada-selo">recomendado</span>
          <strong>Criar com o assistente</strong>
          <span className="chamada-texto">
            Oito etapas guiadas, na ordem do livro. Ele explica cada escolha, só oferece o que as
            regras permitem e faz as contas — Resistência, Esperança, Bloqueio e Carga saem
            prontas no fim.
          </span>
          <span className="chamada-etapas">
            Cultura · Atributos · Perícias · Características · Chamado · Experiência Anterior ·
            Equipamento · Nome
          </span>
          <span className="chamada-seta">começar →</span>
        </button>

        <details className="criar-direto">
          <summary>Já conheço as regras — criar direto e ajustar na ficha</summary>
          <p className="tenue">
            A ficha nasce com as perícias, proficiências e derivadas da Cultura escolhida. O resto
            fica por sua conta, na própria ficha.
          </p>
        <div className="formulario-novo">
          <div className="campo">
            <label>Nome do herói</label>
            <input
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && criar()}
              placeholder="Hanar, filho de Hanar"
            />
          </div>
          <div className="campo">
            <label>Jogador</label>
            <input type="text" value={jogador} onChange={(e) => setJogador(e.target.value)} />
          </div>
          <div className="campo">
            <label>Cultura Heroica</label>
            <select value={cultura} onChange={(e) => setCultura(e.target.value)}>
              {CULTURAS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </div>
          <button className="botao" onClick={criar} disabled={!nome.trim()}>
            Criar ficha
          </button>
        </div>

        </details>

        <div className="detalhe-cultura">
          {(() => {
            const c = CULTURAS.find((x) => x.id === cultura)!
            return (
              <>
                <h4>{c.bencao.nome}</h4>
                <p>{c.bencao.texto}</p>
                {c.tracoCultural && (
                  <>
                    <h4>{c.tracoCultural.nome}</h4>
                    <p>{c.tracoCultural.texto}</p>
                  </>
                )}
                <p className="tenue">
                  Resistência FORÇA +{c.derivadas.resistencia} · Esperança CORAÇÃO +
                  {c.derivadas.esperanca} · Bloqueio ASTÚCIA +{c.derivadas.bloqueio} · Padrão de vida{' '}
                  {opcoes.padroesVida.find((x) => x.id === c.padraoVida)?.nome ?? c.padraoVida}
                </p>
              </>
            )
          })()}
        </div>
      </section>
    </div>
  )
}
