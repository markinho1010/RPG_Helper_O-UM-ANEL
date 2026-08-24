/**
 * Entrada do app do jogador.
 *
 * HashRouter, e nao BrowserRouter: este app precisa abrir de qualquer lugar —
 * de uma pasta, de um pendrive, de um servidor estatico qualquer — sem depender
 * de ninguem reescrever as rotas do lado do servidor.
 */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import { ProvedorMesaLocal } from './nucleo/mesa'
import AppJogador from './AppJogador'
import './estilos.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <ProvedorMesaLocal>
        <AppJogador />
      </ProvedorMesaLocal>
    </HashRouter>
  </StrictMode>,
)
