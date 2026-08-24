/**
 * A aplicacao do Historiador: a mesa inteira, menos a ficha do jogador.
 *
 * Esta ponta continua com servidor — e ele que guarda o combate, a jornada, as
 * anotacoes e as rolagens entre uma sessao e outra. Os herois entram por
 * importacao, vindos do app do jogador.
 */
import { useMesa } from './nucleo/mesa'
import { ProvedorAjuda } from './componentes/Ajuda'
import Mestre from './telas/Mestre'

export default function AppHistoriador() {
  const { mesa, conectado } = useMesa()

  return (
    <ProvedorAjuda>
      <header className="topo">
        <h1>O Um Anel</h1>
        <span className="sinal" style={{ color: '#c9b696' }}>
          {mesa?.nome ?? 'carregando…'}
        </span>
        <nav>
          <span className="ativo">Historiador</span>
        </nav>
        <span className={conectado ? 'sinal ligado' : 'sinal'}>
          {conectado ? 'conectado' : 'sem conexão'}
        </span>
        <span className="versao" title="Versão desta instalação">
          v{__VERSAO__}
        </span>
      </header>

      {mesa === null ? (
        <div className="pagina">
          <div className="painel vazio">
            Conectando ao servidor da mesa… Se demorar, confira se <code>npm run mesa</code> está
            rodando nesta máquina.
          </div>
        </div>
      ) : (
        <Mestre />
      )}
    </ProvedorAjuda>
  )
}
