/**
 * A aplicacao do jogador: criar a ficha e jogar com ela.
 *
 * Nao fala com servidor nenhum. A ficha vive no navegador deste computador, e
 * chega ao Historiador por um arquivo exportado — por isso o cabecalho diz onde
 * ela esta guardada, em vez do sinal de conexao que existia antes.
 */
import { NavLink, Route, Routes } from 'react-router-dom'
import { useMesa } from './nucleo/mesa'
import { ProvedorAjuda } from './componentes/Ajuda'
import Inicio from './telas/Inicio'
import Criacao from './telas/Criacao'
import Jogador from './telas/Jogador'

export default function AppJogador() {
  const { mesa } = useMesa()
  const quantos = mesa?.personagens.length ?? 0

  return (
    <ProvedorAjuda>
      <header className="topo">
        <h1>O Um Anel</h1>
        <span className="sinal" style={{ color: '#c9b696' }}>
          Ficha do jogador
        </span>
        <nav>
          <NavLink to="/" end className={({ isActive }) => (isActive ? 'ativo' : '')}>
            Meus heróis
          </NavLink>
          <NavLink to="/jogador" className={({ isActive }) => (isActive ? 'ativo' : '')}>
            Ficha
          </NavLink>
        </nav>
        <span className="sinal" title="Nada é enviado para fora deste computador">
          {quantos} herói{quantos === 1 ? '' : 's'} neste navegador
        </span>
        <span className="versao" title="Versão desta instalação">
          v{__VERSAO__}
        </span>
      </header>

      <Routes>
        <Route path="/" element={<Inicio />} />
        <Route path="/criar" element={<Criacao />} />
        <Route path="/jogador" element={<Jogador />} />
      </Routes>
    </ProvedorAjuda>
  )
}
