import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import type { FaceFacanha, Jogada } from '../nucleo/dados'
import { rotuloGrau, FACE_OLHO, FACE_RUNA } from '../nucleo/dados'
import { Dica } from './Ajuda'
import { useQuedaDosDados } from './rolagem-animada'
import './comuns.css'

export const RUNA = 'ᚠ'
export const OLHO = '◉'
export const ICONE_SUCESSO = '✦'

export function faceComoTexto(face: FaceFacanha): string {
  if (face.tipo === 'runa') return RUNA
  if (face.tipo === 'olho') return OLHO
  return String(face.valor)
}

/**
 * O que aquela face e, com o numero que ela ocupa num d12 comum. O app rola
 * sozinho e mostra so o simbolo; sem o numero ninguem confere no dado da mesa.
 */
export function descricaoDaFace(face: FaceFacanha, adversario = false): string {
  if (face.tipo === 'runa') {
    return adversario
      ? `Runa de Gandalf — o ${FACE_RUNA} do d12. Para um servo da Sombra, vale zero.`
      : `Runa de Gandalf — o ${FACE_RUNA} do d12. Sucesso automático.`
  }
  if (face.tipo === 'olho') {
    return adversario
      ? `Olho de Sauron — o ${FACE_OLHO} do d12. Para um servo da Sombra, é sucesso automático.`
      : `Olho de Sauron — o ${FACE_OLHO} do d12. Vale zero, e faz a ação falhar se o herói estiver Arrasado.`
  }
  return `Dado de Façanha: ${face.valor}`
}

/** Trilha numerica com botoes de ajuste — Resistencia, Esperanca, Fadiga, Sombra. */
export function Trilha({
  rotulo,
  termo,
  valor,
  maximo,
  aoMudar,
  cor = 'var(--ouro)',
  invertido = false,
}: {
  rotulo: string
  /** Verbete do glossario mostrado ao lado do rotulo. */
  termo?: string
  valor: number
  maximo?: number
  aoMudar: (novo: number) => void
  cor?: string
  /** true quando encher a barra e ruim (Sombra, Fadiga). */
  invertido?: boolean
}) {
  const limite = maximo ?? Math.max(valor, 10)
  const proporcao = limite > 0 ? Math.min(1, Math.max(0, valor / limite)) : 0
  const ajustar = (delta: number) => {
    const bruto = valor + delta
    aoMudar(maximo === undefined ? Math.max(0, bruto) : Math.min(maximo, Math.max(0, bruto)))
  }

  return (
    <div className="trilha">
      <div className="trilha-topo">
        <span className="trilha-rotulo">
          {rotulo}
          {termo && <Dica termo={termo} />}
        </span>
        <span className="trilha-numero">
          {valor}
          {maximo !== undefined && <span className="trilha-max"> / {maximo}</span>}
        </span>
      </div>
      <div className="trilha-barra">
        <div
          className="trilha-preenchimento"
          style={{
            width: `${(invertido ? proporcao : proporcao) * 100}%`,
            background: cor,
          }}
        />
      </div>
      <div className="trilha-botoes">
        <button className="botao claro pequeno" onClick={() => ajustar(-1)}>
          −
        </button>
        <button className="botao claro pequeno" onClick={() => ajustar(+1)}>
          +
        </button>
      </div>
    </div>
  )
}

export function Marcador({
  ativo,
  children,
  titulo,
  tom = 'aviso',
}: {
  ativo: boolean
  children: ReactNode
  titulo?: string
  tom?: 'aviso' | 'sombra' | 'sangue' | 'bom'
}) {
  return (
    <span className={`marcador ${tom} ${ativo ? 'aceso' : ''}`} title={titulo}>
      {children}
    </span>
  )
}

/** Exibicao visual de uma jogada: dados, total, grau e o porque do resultado. */
export function ResultadoJogada({
  jogada,
  rotulo,
  aoAssentar,
}: {
  jogada: Jogada
  rotulo?: string
  /** Chamado quando o ultimo dado para. Quem mostra algo que revela o desfecho
   *  ao lado do resultado espera por este aviso. */
  aoAssentar?: (jogada: Jogada) => void
}) {
  const { facanha, dadosSucesso } = jogada
  const queda = useQuedaDosDados(jogada, { runa: RUNA, olho: OLHO, icone: ICONE_SUCESSO })

  // Um ref para o aviso nao depender da identidade da funcao, que muda a cada
  // redesenho quando o chamador passa uma arrow inline.
  const avisar = useRef(aoAssentar)
  avisar.current = aoAssentar
  useEffect(() => {
    if (!queda.caindo) avisar.current?.(jogada)
  }, [queda.caindo, jogada])

  // Os Dados de Sucesso vem depois dos de Facanha na ordem em que param.
  const indiceDoSucesso = (i: number) => facanha.rolados.length + i

  return (
    <div
      className={`resultado ${queda.caindo ? 'caindo' : jogada.sucesso ? 'sucesso' : 'fracasso'}`}
    >
      <div className="resultado-cabeca">
        {rotulo && <strong>{rotulo}</strong>}
        <span className={`resultado-grau grau-${jogada.grau}`}>{rotuloGrau(jogada)}</span>
      </div>

      <div className="dados">
        {facanha.rolados.map((face, i) => {
          const parou = queda.parou(i)
          const escolhido = face === facanha.escolhido
          // Enquanto gira, o dado nao usa as classes que denunciam o resultado.
          return (
            <span
              key={i}
              className={
                parou
                  ? `dado facanha ${face.tipo} ${escolhido ? '' : 'descartado'}`
                  : 'dado facanha girando'
              }
              title={
                parou
                  ? `${descricaoDaFace(face, jogada.opcoes.adversario)}${
                      escolhido ? '' : ' (descartado)'
                    }`
                  : undefined
              }
            >
              {parou ? faceComoTexto(face) : queda.faceProvisoria('facanha')}
            </span>
          )
        })}
        <span className="separador">+</span>
        {dadosSucesso.length === 0 && <span className="tenue">nenhum Dado de Sucesso</span>}
        {dadosSucesso.map((dado, i) => {
          const parou = queda.parou(indiceDoSucesso(i))
          return (
            <span
              key={i}
              className={
                parou
                  ? `dado sucesso ${dado.icone ? 'icone' : ''} ${dado.anuladoPorExaustao ? 'anulado' : ''}`
                  : 'dado sucesso girando'
              }
              title={
                !parou
                  ? undefined
                  : dado.anuladoPorExaustao
                    ? `Dado de Sucesso: ${dado.face}, anulado pela Exaustão`
                    : dado.icone
                      ? 'Ícone de Sucesso — o 6 do d6. Vale 6 e rende 1 ícone para gastar.'
                      : `Dado de Sucesso: ${dado.face}`
              }
            >
              {parou ? (dado.icone ? ICONE_SUCESSO : dado.face) : queda.faceProvisoria('sucesso')}
            </span>
          )
        })}
      </div>

      <div className="resultado-conta">
        Total <strong>{jogada.total}</strong> contra NA <strong>{jogada.numeroAlvo}</strong>
        {jogada.icones > 0 && (
          <span className="resultado-icones">
            {' · '}
            {jogada.icones} {ICONE_SUCESSO} para gastar em Sucesso Especial
          </span>
        )}
      </div>
      <div className="resultado-motivo">{jogada.motivo}</div>
    </div>
  )
}
