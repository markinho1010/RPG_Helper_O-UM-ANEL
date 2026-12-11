/**
 * Material de consulta recolhido. Na mesa a aba mostra so a cola e o passo a
 * passo; explicacoes e tabelas ficam aqui, a um clique.
 */
import type { ReactNode } from 'react'

export default function SaibaMais({ titulo = 'Saiba mais', children }: { titulo?: string; children: ReactNode }) {
  return (
    <details className="saiba-mais">
      <summary>{titulo}</summary>
      <div className="saiba-mais-corpo">{children}</div>
    </details>
  )
}
