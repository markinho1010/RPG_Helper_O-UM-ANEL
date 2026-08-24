/**
 * O que cada face especial significa, e que numero ela e num dado comum.
 *
 * Quem joga com o conjunto oficial ve os simbolos gravados; quem usa um d12 e
 * uns d6 comuns precisa saber que o 11 e o Olho e o 12 e a runa (p. 16). Como
 * o app rola por conta propria, essa correspondencia so aparece se alguem
 * escrever — e sem ela ninguem confere o resultado no dado da mesa.
 *
 * A mesma legenda serve as duas telas. Para o Historiador ela ganha a inversao
 * dos servos da Sombra, que vale so do lado dele.
 */
import { useState } from 'react'
import { FACE_OLHO, FACE_RUNA } from '../nucleo/dados'
import { RUNA, OLHO, ICONE_SUCESSO } from './comuns'
import './legenda-dados.css'

export default function LegendaDosDados({
  perspectiva = 'heroi',
}: {
  perspectiva?: 'heroi' | 'historiador'
}) {
  const chave = `legendaDados:${perspectiva}`
  const [aberto, setAberto] = useState(() => localStorage.getItem(chave) !== 'nao')

  const alternar = () => {
    setAberto((v) => {
      localStorage.setItem(chave, v ? 'nao' : 'sim')
      return !v
    })
  }

  return (
    <section className="painel legenda-dados">
      <header>
        <h3>As faces dos dados</h3>
        <button className="botao claro pequeno direita" onClick={alternar}>
          {aberto ? 'recolher' : 'mostrar'}
        </button>
      </header>

      {aberto && (
        <>
          <div className="legenda-titulo">
            Dado de Façanha <em>o de 12 lados</em>
          </div>

          <ul className="legenda-faces">
            <li className="olho">
              <span className="legenda-numero">{FACE_OLHO}</span>
              <span className="legenda-simbolo">{OLHO}</span>
              <div>
                <strong>Olho de Sauron</strong>
                <span>
                  Não soma nada ao total — vale zero. E se o herói estiver{' '}
                  <strong>Arrasado</strong>, a ação falha, não importa o quanto ele tirou.
                </span>
              </div>
            </li>

            <li className="runa">
              <span className="legenda-numero">{FACE_RUNA}</span>
              <span className="legenda-simbolo">{RUNA}</span>
              <div>
                <strong>Runa de Gandalf</strong>
                <span>
                  <strong>Sucesso automático.</strong> Não importa o total nem o Número Alvo: a
                  ação dá certo.
                </span>
              </div>
            </li>

            <li className="comum">
              <span className="legenda-numero">1–10</span>
              <span className="legenda-simbolo tenue">—</span>
              <div>
                <strong>Faces numéricas</strong>
                <span>Valem o próprio número, e somam com os Dados de Sucesso.</span>
              </div>
            </li>
          </ul>

          <div className="legenda-titulo">
            Dados de Sucesso <em>os de 6 lados</em>
          </div>

          <ul className="legenda-faces">
            <li className="icone">
              <span className="legenda-numero">6</span>
              <span className="legenda-simbolo">{ICONE_SUCESSO}</span>
              <div>
                <strong>Ícone de Sucesso</strong>
                <span>
                  Vale 6 <em>e</em> rende um ícone, que compra um Sucesso Especial ou um Dano
                  Especial quando a jogada acerta.
                </span>
              </div>
            </li>

            <li className="comum">
              <span className="legenda-numero">1–3</span>
              <span className="legenda-simbolo tenue">—</span>
              <div>
                <strong>Anulados pela Exaustão</strong>
                <span>
                  Valem o próprio número normalmente. Mas quem está <strong>Exausto</strong> conta
                  zero em cada 1, 2 ou 3 que sair.
                </span>
              </div>
            </li>
          </ul>

          {perspectiva === 'historiador' ? (
            <p className="legenda-inversao">
              <strong>Do outro lado da mesa, os dois trocam de papel.</strong> Quando quem joga é um
              servo da Sombra, o Olho de Sauron é o sucesso automático e a runa de Gandalf é que
              vale zero — e é ela que faz a ação falhar se a criatura estiver Arrasada. A caixa de
              rolagem já aplica isso com <em>Servo da Sombra</em> marcado.
            </p>
          ) : (
            <p className="legenda-nota">
              Para os inimigos vale o contrário — o Historiador cuida disso do lado dele.
            </p>
          )}
        </>
      )}
    </section>
  )
}
