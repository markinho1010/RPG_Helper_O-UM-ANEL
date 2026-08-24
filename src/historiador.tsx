import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ProvedorMesa } from './nucleo/mesa'
import AppHistoriador from './AppHistoriador'
import './estilos.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ProvedorMesa>
      <AppHistoriador />
    </ProvedorMesa>
  </StrictMode>,
)
