/**
 * Entrada de dados rolados na mesa (fisicos ou no Owlbear).
 *
 * O app nao sorteia: diz o que rolar e o Numero Alvo, o Historiador digita as
 * faces, e a regra de sempre (Exausto, Arrasado, Favorecida, icones) e aplicada.
 */
import { useState } from 'react'
import { lerJogada } from '../nucleo/dados'
import type { Jogada, OpcoesJogada } from '../nucleo/dados'
import './entrada-de-dados.css'

const OPCOES_D12 = [
  ...Array.from({ length: 10 }, (_, i) => ({ v: i + 1, r: String(i + 1) })),
  { v: 11, r: '11 · Olho' },
  { v: 12, r: '12 · Runa' },
]

export function EntradaDeDados({
  opcoes,
  aoConfirmar,
  rotuloBotao = 'Ler os dados',
}: {
  opcoes: OpcoesJogada
  aoConfirmar: (jogada: Jogada) => void
  rotuloBotao?: string
}) {
  const doisD12 = !!opcoes.favorecida !== !!opcoes.desfavorecida
  const qtdD6 = Math.max(0, opcoes.dadosSucesso)
  const [d12, setD12] = useState<(number | null)[]>([null, null])
  const [d6, setD6] = useState<(number | null)[]>(Array(12).fill(null))

  const faltam =
    d12.slice(0, doisD12 ? 2 : 1).some((x) => x === null) ||
    d6.slice(0, qtdD6).some((x) => x === null)

  const confirmar = () => {
    if (faltam) return
    aoConfirmar(
      lerJogada(opcoes, {
        facanha: d12.slice(0, doisD12 ? 2 : 1) as number[],
        sucesso: d6.slice(0, qtdD6) as number[],
      }),
    )
  }

  const pedido =
    `Role ${doisD12 ? '2 d12' : '1 d12'}` +
    (doisD12 ? (opcoes.favorecida ? ' (fica o melhor)' : ' (fica o pior)') : '') +
    ` + ${qtdD6} d6. Precisa de ${opcoes.numeroAlvo} ou mais.`

  return (
    <div className="entrada-dados">
      <p className="entrada-pedido">{pedido}</p>
      <div className="entrada-linha">
        {Array.from({ length: doisD12 ? 2 : 1 }, (_, i) => (
          <label key={`f${i}`}>
            d12
            <select
              value={d12[i] ?? ''}
              onChange={(e) => {
                const n = [...d12]
                n[i] = e.target.value ? Number(e.target.value) : null
                setD12(n)
              }}
            >
              <option value="">–</option>
              {OPCOES_D12.map((o) => (
                <option key={o.v} value={o.v}>
                  {o.r}
                </option>
              ))}
            </select>
          </label>
        ))}
        {Array.from({ length: qtdD6 }, (_, i) => (
          <label key={`s${i}`}>
            d6
            <select
              value={d6[i] ?? ''}
              onChange={(e) => {
                const n = [...d6]
                n[i] = e.target.value ? Number(e.target.value) : null
                setD6(n)
              }}
            >
              <option value="">–</option>
              {[1, 2, 3, 4, 5, 6].map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        ))}
        <button className="botao" onClick={confirmar} disabled={faltam}>
          {rotuloBotao}
        </button>
      </div>
      {opcoes.exausto && <p className="tenue">Exausto: os d6 com 1, 2 ou 3 valem zero.</p>}
      {opcoes.adversario && (
        <p className="tenue">Inimigo rolando: o Olho (11) é sucesso automático e a Runa (12) vale zero.</p>
      )}
    </div>
  )
}
