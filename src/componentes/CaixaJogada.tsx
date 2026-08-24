import { useMemo, useState } from 'react'
import { rolar } from '../nucleo/dados'
import type { Jogada } from '../nucleo/dados'
import type { MontagemJogada, OpcoesMontagem } from '../nucleo/regras'
import { ResultadoJogada } from './comuns'
import { CartaoDanosEspeciais } from './CartoesDeCombate'
import './caixa-jogada.css'

export interface PedidoJogada {
  rotulo: string
  /** Recebe as opcoes escolhidas e devolve a reserva de dados ja montada. */
  montar: (opcoes: OpcoesMontagem) => MontagemJogada
  /** Se o heroi tem Esperanca sobrando para gastar. */
  esperancaDisponivel: number
  inspirado: boolean
  /** Chamado quando o jogador confirma a rolagem. */
  aoRolar: (jogada: Jogada, gastouEsperanca: boolean) => void
  /** Bencao Elfica e artefatos: permite o Sucesso Magico. */
  permiteSucessoMagico?: boolean
  /** Quando o Numero Alvo so e conhecido na hora, o jogador o informa. */
  alvoEditavel?: { rotulo: string; inicial: number }
  /** Opcoes para gastar os icones de Sucesso, mostradas depois de um acerto. */
  aposSucesso?: { nome: string; texto: string }[]
}

export default function CaixaJogada({
  pedido,
  aoFechar,
}: {
  pedido: PedidoJogada
  aoFechar: () => void
}) {
  const [gastarEsperanca, setGastarEsperanca] = useState(false)
  const [suporte, setSuporte] = useState(false)
  const [modificador, setModificador] = useState(0)
  const [favorecidaExtra, setFavorecidaExtra] = useState(false)
  const [desfavorecidaExtra, setDesfavorecidaExtra] = useState(false)
  const [sucessoMagico, setSucessoMagico] = useState(false)
  const [numeroAlvo, setNumeroAlvo] = useState(pedido.alvoEditavel?.inicial ?? 0)
  const [jogada, setJogada] = useState<Jogada | null>(null)
  const [assentada, setAssentada] = useState<Jogada | null>(null)

  const opcoes: OpcoesMontagem = {
    gastarEsperanca,
    suporte,
    modificador,
    favorecidaExtra,
    desfavorecidaExtra,
    numeroAlvo: pedido.alvoEditavel ? numeroAlvo : undefined,
  }
  const montagem = useMemo(() => pedido.montar(opcoes), [
    pedido,
    gastarEsperanca,
    suporte,
    modificador,
    favorecidaExtra,
    desfavorecidaExtra,
    numeroAlvo,
  ])

  const semEsperanca = pedido.esperancaDisponivel < 1

  const executar = () => {
    const resultado = rolar({
      numeroAlvo: montagem.numeroAlvo,
      dadosSucesso: montagem.dadosSucesso,
      favorecida: montagem.favorecida,
      desfavorecida: montagem.desfavorecida,
      exausto: montagem.exausto,
      arrasado: montagem.arrasado,
      sucessoMagico,
    })
    setJogada(resultado)
    pedido.aoRolar(resultado, gastarEsperanca || sucessoMagico)
  }

  return (
    <div className="cortina" onClick={aoFechar}>
      <div className="caixa-jogada painel" onClick={(e) => e.stopPropagation()}>
        <header>
          <h3>{pedido.rotulo}</h3>
          <button className="botao claro pequeno direita" onClick={aoFechar}>
            fechar
          </button>
        </header>

        {jogada ? (
          <>
            <ResultadoJogada jogada={jogada} aoAssentar={setAssentada} />

            {assentada === jogada &&
            jogada.sucesso &&
            jogada.icones > 0 &&
            pedido.aposSucesso?.length ? (
              <CartaoDanosEspeciais
                doHeroi={pedido.aposSucesso}
                titulo={`Gaste seus ${jogada.icones} ícone${jogada.icones > 1 ? 's' : ''} de Sucesso`}
              />
            ) : null}

            <div className="acoes-jogada">
              <button className="botao claro" onClick={() => setJogada(null)}>
                Ajustar e jogar de novo
              </button>
              <button className="botao" onClick={aoFechar}>
                Pronto
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="reserva">
              <div className="reserva-numero">
                <span className="reserva-facanha">
                  {montagem.favorecida !== montagem.desfavorecida ? '2' : '1'} Façanha
                </span>
                <span className="reserva-mais">+</span>
                <span className="reserva-sucesso">{montagem.dadosSucesso}d Sucesso</span>
              </div>
              <div className="reserva-alvo">
                NA <strong>{montagem.numeroAlvo}</strong>
              </div>
            </div>

            <ul className="explicacao">
              {montagem.explicacao.map((linha, i) => (
                <li key={i}>{linha}</li>
              ))}
            </ul>

            {pedido.alvoEditavel && (
              <div className="campo alvo-editavel">
                <label>{pedido.alvoEditavel.rotulo}</label>
                <input
                  type="number"
                  min={1}
                  value={numeroAlvo}
                  onChange={(e) => setNumeroAlvo(Number(e.target.value) || 0)}
                />
              </div>
            )}

            <div className="opcoes">
              <label className={semEsperanca ? 'desabilitada' : ''}>
                <input
                  type="checkbox"
                  checked={gastarEsperanca}
                  disabled={semEsperanca}
                  onChange={(e) => setGastarEsperanca(e.target.checked)}
                />
                Gastar 1 Esperança {pedido.inspirado ? '(Inspirado: +2d)' : '(+1d)'}
                {semEsperanca && <span className="tenue"> — sem Esperança</span>}
              </label>

              <label>
                <input type="checkbox" checked={suporte} onChange={(e) => setSuporte(e.target.checked)} />
                Suporte de um companheiro (+1d)
              </label>

              <label>
                <input
                  type="checkbox"
                  checked={favorecidaExtra}
                  onChange={(e) => setFavorecidaExtra(e.target.checked)}
                />
                Favorecida por outra fonte
              </label>

              <label>
                <input
                  type="checkbox"
                  checked={desfavorecidaExtra}
                  onChange={(e) => setDesfavorecidaExtra(e.target.checked)}
                />
                Desfavorecida
              </label>

              {pedido.permiteSucessoMagico && (
                <label className={semEsperanca ? 'desabilitada' : ''}>
                  <input
                    type="checkbox"
                    checked={sucessoMagico}
                    disabled={semEsperanca}
                    onChange={(e) => setSucessoMagico(e.target.checked)}
                  />
                  Sucesso Mágico (gasta 1 Esperança, sucesso automático)
                </label>
              )}

              <div className="campo modificador">
                <label>Bônus / penalidade de circunstância</label>
                <div className="linha">
                  <button className="botao claro pequeno" onClick={() => setModificador((m) => m - 1)}>
                    −
                  </button>
                  <span className="modificador-valor">
                    {modificador > 0 ? '+' : ''}
                    {modificador}d
                  </span>
                  <button className="botao claro pequeno" onClick={() => setModificador((m) => m + 1)}>
                    +
                  </button>
                </div>
              </div>
            </div>

            {pedido.aposSucesso?.length ? (
              <CartaoDanosEspeciais
                doHeroi={pedido.aposSucesso}
                titulo="O que os ícones compram"
                recolhivel
              />
            ) : null}

            <div className="acoes-jogada">
              <button className="botao claro" onClick={aoFechar}>
                Cancelar
              </button>
              <button className="botao" onClick={executar}>
                Jogar os dados
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
