import { useMesa } from '../../nucleo/mesa'
import { CULTURAS } from '../../nucleo/personagem'
import type { Personagem } from '../../nucleo/tipos'
import { bloqueio, cargaTotal, condicoes, numeroAlvo } from '../../nucleo/regras'
import { Marcador } from '../../componentes/comuns'
import ImportarFichas from '../../componentes/ImportarFichas'
import { baixarFichas } from '../../componentes/arquivo'

export default function Companhia({ aoAbrirFicha }: { aoAbrirFicha: (id: string) => void }) {
  const { mesa, enviar } = useMesa()
  if (!mesa) return null

  // Os herois entram por importacao: quem cria a ficha e o jogador, no app dele.
  const importador = (
    <ImportarFichas
      naMesa={mesa.personagens}
      ajuda="Abra aqui o arquivo .json que o jogador exportou. Um herói que já esteja na Companhia é substituído pela versão do arquivo — reimportar depois de uma sessão é o jeito de trazer a ficha em dia."
      aoImportar={(lista) => {
        for (const personagem of lista) enviar({ tipo: 'personagem', personagem })
      }}
    />
  )

  if (mesa.personagens.length === 0) {
    return (
      <div className="companhia-vazia">
        <div className="painel vazio">
          Nenhum herói na Companhia ainda. Peça a cada jogador o arquivo da ficha e importe abaixo.
        </div>
        {importador}
      </div>
    )
  }

  return (
    <>
      <div className="grade-companhia">
        {mesa.personagens.map((p) => (
          <CartaoHeroi
            key={p.id}
            p={p}
            aoAbrirFicha={() => aoAbrirFicha(p.id)}
            aoMudar={(mudanca) => enviar({ tipo: 'personagem', personagem: { ...p, ...mudanca } })}
            aoRemover={() => {
              if (confirm(`Tirar ${p.nome || 'este herói'} da Companhia?`)) {
                enviar({ tipo: 'removerPersonagem', id: p.id })
              }
            }}
          />
        ))}
      </div>

      <section className="painel">
        <header>
          <h3>Devolver as fichas</h3>
          <span className="direita">no fim da sessão</span>
        </header>
        <p className="tenue" style={{ marginTop: 0 }}>
          Você editou as fichas durante o jogo, então a versão em dia é a sua. Exporte e mande de
          volta: cada jogador abre o arquivo em <strong>Abrir uma ficha salva</strong>, e como o
          herói é o mesmo, a ficha dele é substituída — não duplicada.
        </p>
        <div className="linha-exportar">
          <button className="botao" onClick={() => baixarFichas(mesa.personagens, 'painel do Historiador')}>
            Exportar as {mesa.personagens.length} fichas
          </button>
          <span className="tenue">
            Ou use <strong>exportar</strong> no cartão de cada herói, para mandar um arquivo por
            jogador.
          </span>
        </div>
      </section>

      {importador}
    </>
  )
}

function CartaoHeroi({
  p,
  aoMudar,
  aoRemover,
  aoAbrirFicha,
}: {
  p: Personagem
  aoMudar: (m: Partial<Personagem>) => void
  aoRemover: () => void
  aoAbrirFicha: () => void
}) {
  const cond = condicoes(p)
  const cultura = CULTURAS.find((c) => c.id === p.cultura)
  const carga = cargaTotal(p)

  return (
    <section className={`painel cartao-mestre ${cond.arrasado ? 'em-sombra' : ''}`}>
      <header>
        <h3>{p.nome || 'Sem nome'}</h3>
        <span className="direita">{cultura?.nome}</span>
        <button className="botao claro pequeno" title="Tirar da Companhia" onClick={aoRemover}>
          ×
        </button>
      </header>

      <div className="acoes-heroi">
        <button className="botao claro pequeno" onClick={aoAbrirFicha}>
          abrir ficha
        </button>
        <button
          className="botao claro pequeno"
          title="Salvar a ficha atualizada para devolver ao jogador"
          onClick={() => baixarFichas([p], 'painel do Historiador')}
        >
          exportar
        </button>
      </div>

      <div className="nas">
        {(['forca', 'coracao', 'astucia'] as const).map((a) => (
          <div key={a} className="na">
            <span>{a === 'forca' ? 'FOR' : a === 'coracao' ? 'COR' : 'AST'}</span>
            <strong>{numeroAlvo(p, a)}</strong>
          </div>
        ))}
        <div className="na bloqueio">
          <span>BLOQ</span>
          <strong>{bloqueio(p)}</strong>
        </div>
      </div>

      <div className="vitais">
        <Vital
          rotulo="Resistência"
          valor={p.resistenciaAtual}
          maximo={p.resistenciaMaxima}
          alerta={cond.exausto}
          nota={`Carga ${carga}`}
          aoMudar={(v) => aoMudar({ resistenciaAtual: v })}
        />
        <Vital
          rotulo="Esperança"
          valor={p.esperancaAtual}
          maximo={p.esperancaMaxima}
          alerta={cond.arrasado}
          nota={`Sombra ${p.sombra}`}
          aoMudar={(v) => aoMudar({ esperancaAtual: v })}
        />
        <Vital
          rotulo="Fadiga"
          valor={p.fadiga}
          aoMudar={(v) => aoMudar({ fadiga: v })}
        />
        <Vital
          rotulo="Sombra"
          valor={p.sombra}
          maximo={p.esperancaMaxima}
          alerta={cond.arrasado}
          aoMudar={(v) => aoMudar({ sombra: v })}
        />
      </div>

      <div className="condicoes">
        <Marcador ativo={cond.exausto} tom="aviso" titulo={`Resistência ${p.resistenciaAtual} ≤ Carga ${carga}`}>
          Exausto
        </Marcador>
        <Marcador ativo={cond.arrasado} tom="sombra" titulo={`Sombra ${p.sombra} ≥ Esperança ${p.esperancaAtual}`}>
          Arrasado
        </Marcador>
        <button className="marcador-botao" onClick={() => aoMudar({ ferido: !p.ferido })}>
          <Marcador ativo={p.ferido} tom="sangue">
            Ferido
          </Marcador>
        </button>
        <button className="marcador-botao" onClick={() => aoMudar({ inspirado: !p.inspirado })}>
          <Marcador ativo={p.inspirado} tom="bom">
            Inspirado
          </Marcador>
        </button>
      </div>

      <div className="estado-mesa">
        <div className="campo">
          <label>Postura</label>
          <select
            value={p.postura ?? ''}
            onChange={(e) => aoMudar({ postura: (e.target.value || null) as Personagem['postura'] })}
          >
            <option value="">—</option>
            <option value="vanguarda">Vanguarda</option>
            <option value="aberta">Aberta</option>
            <option value="defensiva">Defensiva</option>
            <option value="retaguarda">Retaguarda</option>
          </select>
        </div>
        <div className="campo">
          <label>Papel na jornada</label>
          <select
            value={p.papelJornada ?? ''}
            onChange={(e) =>
              aoMudar({ papelJornada: (e.target.value || null) as Personagem['papelJornada'] })
            }
          >
            <option value="">—</option>
            <option value="guia">Guia</option>
            <option value="cacador">Caçador</option>
            <option value="vigia">Vigia</option>
            <option value="batedor">Batedor</option>
          </select>
        </div>
      </div>

      {p.ferimento && <div className="ferimento">{p.ferimento}</div>}
    </section>
  )
}

function Vital({
  rotulo,
  valor,
  maximo,
  alerta,
  nota,
  aoMudar,
}: {
  rotulo: string
  valor: number
  maximo?: number
  alerta?: boolean
  nota?: string
  aoMudar: (v: number) => void
}) {
  return (
    <div className={`vital ${alerta ? 'alerta' : ''}`}>
      <span className="vital-rotulo">{rotulo}</span>
      <div className="vital-controle">
        <button className="botao claro pequeno" onClick={() => aoMudar(Math.max(0, valor - 1))}>
          −
        </button>
        <span className="vital-numero">
          {valor}
          {maximo !== undefined && <em>/{maximo}</em>}
        </span>
        <button
          className="botao claro pequeno"
          onClick={() => aoMudar(maximo === undefined ? valor + 1 : Math.min(maximo, valor + 1))}
        >
          +
        </button>
      </div>
      {nota && <span className="vital-nota">{nota}</span>}
    </div>
  )
}
