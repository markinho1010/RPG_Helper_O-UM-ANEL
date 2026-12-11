import { useState } from 'react'
import { useMesa } from '../nucleo/mesa'
import { novoId } from '../nucleo/personagem'
import { EntradaDeDados } from '../componentes/EntradaDeDados'
import type { Jogada } from '../nucleo/dados'
import { ResultadoJogada } from '../componentes/comuns'
import RegistroRolagens from '../componentes/RegistroRolagens'
import LegendaDosDados from '../componentes/LegendaDosDados'
import GuiaDaAba from '../componentes/GuiaDaAba'
import NivelDeRisco, { ConsequenciaDaFalha } from '../componentes/NivelDeRisco'
import type { IdAba } from '../nucleo/painel'
import type { IdRisco } from '../componentes/NivelDeRisco'
import Painel from './mestre/Painel'
import Companhia from './mestre/Companhia'
import Jogador from './Jogador'
import Combate from './mestre/Combate'
import Jornada from './mestre/Jornada'
import Bestiario from './mestre/Bestiario'
import Conselho from './mestre/Conselho'
import Sociedade from './mestre/Sociedade'
import tabelas from '../catalogo/tabelas.json'
import './mestre.css'

const ABAS: { id: IdAba; nome: string }[] = [
  { id: 'painel', nome: 'Painel' },
  { id: 'companhia', nome: 'Companhia' },
  { id: 'combate', nome: 'Combate' },
  { id: 'jornada', nome: 'Jornada' },
  { id: 'conselho', nome: 'Conselho' },
  { id: 'sociedade', nome: 'Sociedade' },
  { id: 'bestiario', nome: 'Bestiário' },
  { id: 'referencia', nome: 'Referência' },
]

export default function Mestre() {
  const { mesa, enviar } = useMesa()
  const [aba, setAba] = useState<IdAba>('painel')
  // A ficha aberta ocupa a largura inteira: ela foi desenhada para a tela do
  // jogador, e nao cabe na coluna estreita ao lado da lateral.
  const [fichaAberta, setFichaAberta] = useState<string | null>(null)

  if (!mesa) return null

  const heroiDaFicha = mesa.personagens.find((p) => p.id === fichaAberta)

  return (
    <div className="pagina mestre">
      <div className="abas">
        {ABAS.map((a) => (
          <button
            key={a.id}
            className={`aba ${aba === a.id && !fichaAberta ? 'ativa' : ''}`}
            // Com uma ficha aberta a aba fica escondida atras dela; clicar numa
            // aba tem que voltar para a mesa, senao o clique parece nao fazer nada.
            onClick={() => {
              setFichaAberta(null)
              setAba(a.id)
            }}
          >
            {a.nome}
          </button>
        ))}
      </div>

      {heroiDaFicha ? (
        <>
        <div className="faixa-ficha">
          Editando a ficha de <strong>{heroiDaFicha.nome || 'Sem nome'}</strong>
          {heroiDaFicha.jogador && <span className="tenue"> · jogador: {heroiDaFicha.jogador}</span>}
          <button className="botao claro pequeno" onClick={() => setFichaAberta(null)}>
            voltar à Companhia
          </button>
        </div>
        <Jogador
          heroiId={heroiDaFicha.id}
          contexto="historiador"
          aoFechar={() => setFichaAberta(null)}
        />
        </>
      ) : (
      <div className="mestre-corpo">
        <div className="mestre-principal">
          {aba !== 'referencia' && aba !== 'painel' && <GuiaDaAba aba={aba} />}
          {aba === 'painel' && <Painel irPara={setAba} />}
          {aba === 'companhia' && <Companhia aoAbrirFicha={setFichaAberta} />}
          {aba === 'combate' && <Combate />}
          {aba === 'jornada' && <Jornada />}
          {aba === 'conselho' && <Conselho />}
          {aba === 'sociedade' && <Sociedade />}
          {aba === 'bestiario' && <Bestiario irPara={setAba} />}
          {aba === 'referencia' && <Referencia />}
        </div>

        <aside className="mestre-lateral">
          <RolagemSecreta />

          <LegendaDosDados perspectiva="historiador" />


          <section className="painel">
            <header>
              <h3>Anotações do Historiador</h3>
              <span className="direita">só você vê</span>
            </header>
            <textarea
              value={mesa.notasHistoriador}
              style={{ minHeight: 200 }}
              onChange={(e) => enviar({ tipo: 'notas', notas: e.target.value })}
            />
          </section>

          <RegistroRolagens
            rolagens={mesa.rolagens}
            mostrarOcultas
            aoLimpar={() => enviar({ tipo: 'limparRolagens' })}
          />
        </aside>
      </div>
      )}
    </div>
  )
}

/** Rolagem livre do Historiador, que nao aparece na visao dos jogadores. */
function RolagemSecreta() {
  const { enviar } = useMesa()
  // O Risco e declarado antes da jogada e explica o que a falha significa.
  const [risco, setRisco] = useState<IdRisco>('padrao')
  const [rotulo, setRotulo] = useState('')
  const [dados, setDados] = useState(2)
  const [alvo, setAlvo] = useState(14)
  const [favorecida, setFavorecida] = useState(false)
  const [desfavorecida, setDesfavorecida] = useState(false)
  const [adversario, setAdversario] = useState(true)
  const [jogada, setJogada] = useState<Jogada | null>(null)
  // Guarda a jogada cujos dados ja pararam: comparar com a atual dispensa
  // lembrar de reiniciar um booleano a cada rolagem nova.
  const [assentada, setAssentada] = useState<Jogada | null>(null)

  const executar = (resultado: Jogada) => {
    setJogada(resultado)
    enviar({
      tipo: 'rolagem',
      rolagem: {
        id: novoId(),
        em: Date.now(),
        quem: 'Historiador',
        rotulo: rotulo.trim() || 'Rolagem secreta',
        total: resultado.total,
        numeroAlvo: resultado.numeroAlvo,
        sucesso: resultado.sucesso,
        icones: resultado.icones,
        detalhe: resultado.motivo,
        oculta: true,
      },
    })
  }

  return (
    <>
      <NivelDeRisco escolhido={risco} aoEscolher={setRisco} />

      <section className="painel">
      <header>
        <h3>Rolagem do Historiador</h3>
        <span className="direita">oculta</span>
      </header>

      <div className="campo">
        <label>Do que se trata</label>
        <input
          type="text"
          value={rotulo}
          placeholder="Vigilância do sentinela orc…"
          onChange={(e) => setRotulo(e.target.value)}
        />
      </div>

      <div className="rolagem-numeros">
        <div className="campo">
          <label>Dados de Sucesso</label>
          <input
            type="number"
            min={0}
            max={12}
            value={dados}
            onChange={(e) => setDados(Math.max(0, Number(e.target.value) || 0))}
          />
        </div>
        <div className="campo">
          <label>Número Alvo</label>
          <input
            type="number"
            min={1}
            value={alvo}
            onChange={(e) => setAlvo(Number(e.target.value) || 0)}
          />
        </div>
      </div>

      <div className="rolagem-opcoes">
        <label>
          <input type="checkbox" checked={favorecida} onChange={(e) => setFavorecida(e.target.checked)} />
          Favorecida
        </label>
        <label>
          <input
            type="checkbox"
            checked={desfavorecida}
            onChange={(e) => setDesfavorecida(e.target.checked)}
          />
          Desfavorecida
        </label>
        <label title="Para servos da Sombra, o Olho é sucesso automático e a runa vale zero">
          <input type="checkbox" checked={adversario} onChange={(e) => setAdversario(e.target.checked)} />
          Servo da Sombra
        </label>
      </div>

      <EntradaDeDados
        key={`${dados}-${alvo}-${favorecida}-${desfavorecida}-${adversario}-${jogada ? jogada.total + rotulo : ''}`}
        opcoes={{ numeroAlvo: alvo, dadosSucesso: dados, favorecida, desfavorecida, adversario }}
        aoConfirmar={executar}
      />

      {jogada && (
        <div style={{ marginTop: 12 }}>
          <ResultadoJogada jogada={jogada} aoAssentar={setAssentada} />
          {assentada === jogada && !jogada.sucesso && <ConsequenciaDaFalha risco={risco} />}
        </div>
      )}
      </section>
    </>
  )
}

function Referencia() {
  return (
    <div className="referencia-telas">
      <section className="painel">
        <header>
          <h3>Sucesso Especial de Perícia</h3>
          <span className="direita">gaste 1 ícone de Sucesso por resultado</span>
        </header>
        <dl className="referencia">
          {tabelas.sucessoEspecial.map((s) => (
            <div key={s.nome}>
              <dt>{s.nome}</dt>
              <dd>{s.descricao}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="painel">
        <header>
          <h3>Tabela de Eventos da Jornada</h3>
        </header>
        <table className="tabela-referencia">
          <thead>
            <tr>
              <th>Façanha</th>
              <th>Evento</th>
              <th>Se falhar</th>
              <th>Se passar</th>
              <th>Fadiga</th>
            </tr>
          </thead>
          <tbody>
            {tabelas.eventosJornada.map((e) => (
              <tr key={e.nome}>
                <td className="numero">
                  {typeof e.facanha === 'string'
                    ? e.facanha === 'runa'
                      ? 'runa'
                      : 'olho'
                    : e.facanha[0] === e.facanha[1]
                      ? e.facanha[0]
                      : `${e.facanha[0]}–${e.facanha[1]}`}
                </td>
                <td>
                  <strong>{e.nome}</strong>
                </td>
                <td>{e.seFalhar || <span className="tenue">— só a Fadiga</span>}</td>
                <td>{e.seAcertar || <span className="tenue">— só a Fadiga</span>}</td>
                <td className="numero">{e.fadiga}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="painel">
        <header>
          <h3>Tarefas de Combate</h3>
        </header>
        <dl className="referencia">
          {tabelas.tarefasCombate.map((t) => (
            <div key={t.nome}>
              <dt>{t.nome}</dt>
              <dd>
                Postura {t.postura} · perícia {t.pericia}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  )
}
