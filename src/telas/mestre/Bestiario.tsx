import { useMemo, useState } from 'react'
import { useMesa } from '../../nucleo/mesa'
import { porEmCampo } from '../../nucleo/combate'
import type { IdAba } from '../../nucleo/painel'
import type { Adversario } from '../../nucleo/tipos'
import bestiario from '../../catalogo/adversarios.json'
import tabelas from '../../catalogo/tabelas.json'
import SaibaMais from '../../componentes/SaibaMais'

const ADVERSARIOS = bestiario.adversarios as unknown as Adversario[]

/** As secoes do Capitulo 8, na ordem do livro. */
const GRUPOS = ADVERSARIOS.reduce<string[]>(
  (lista, a) => (lista.includes(a.grupo) ? lista : [...lista, a.grupo]),
  [],
)

export default function Bestiario({ irPara }: { irPara: (aba: IdAba) => void }) {
  const { mesa, enviar } = useMesa()
  const [busca, setBusca] = useState('')
  const [grupo, setGrupo] = useState<string | null>(null)
  const [soRevisar, setSoRevisar] = useState(false)
  const [quantidades, setQuantidades] = useState<Record<string, number>>({})

  const lista = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return ADVERSARIOS.filter((a) => {
      if (soRevisar && !a.revisar) return false
      if (grupo && a.grupo !== grupo) return false
      if (!termo) return true
      // A busca varre tudo que aparece no cartao, inclusive as Habilidades
      // Mortais: procurar por "veneno" tem que achar quem envenena.
      const campos = [
        a.nome,
        a.grupo,
        a.subgrupo,
        a.caracteristicas.join(' '),
        a.ataques.map((at) => `${at.nome} ${at.especiais.join(' ')}`).join(' '),
        a.habilidades.map((h) => `${h.nome} ${h.texto}`).join(' '),
      ]
      return campos.join(' ').toLowerCase().includes(termo)
    })
  }, [busca, grupo, soRevisar])

  // Agrupada por secao e, dentro dela, pela subsecao do livro.
  const secoes = useMemo(() => {
    const porGrupo = new Map<string, Map<string, Adversario[]>>()
    for (const a of lista) {
      if (!porGrupo.has(a.grupo)) porGrupo.set(a.grupo, new Map())
      const subs = porGrupo.get(a.grupo)!
      if (!subs.has(a.subgrupo)) subs.set(a.subgrupo, [])
      subs.get(a.subgrupo)!.push(a)
    }
    return porGrupo
  }, [lista])

  const emCampo = mesa?.combate.combatentes ?? []
  const quantidadeDe = (id: string) => quantidades[id] ?? 1

  const mandarParaOCampo = (modelo: Adversario) => {
    if (!mesa) return
    const novos = porEmCampo(modelo, quantidadeDe(modelo.id), emCampo)
    enviar({
      tipo: 'combate',
      combate: {
        ...mesa.combate,
        combatentes: [...mesa.combate.combatentes, ...novos],
        ativo: true,
      },
    })
  }

  return (
    <div className="bestiario">
      {emCampo.length > 0 && (
        <div className="barra-campo">
          <strong>{emCampo.filter((c) => !c.abatido).length}</strong> criatura(s) de pé na luta,
          de {emCampo.length} posta(s) em campo.
          <button className="botao pequeno" onClick={() => irPara('combate')}>
            ir para o Combate
          </button>
        </div>
      )}

      <section className="painel">
        <header>
          <h3>Bestiário</h3>
          <div className="direita linha">
            <input
              type="text"
              placeholder="buscar nome, traço ou habilidade…"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              style={{ width: 240 }}
            />
            <label className="linha" style={{ gap: 5, fontSize: 12 }}>
              <input
                type="checkbox"
                checked={soRevisar}
                onChange={(e) => setSoRevisar(e.target.checked)}
              />
              só os que precisam de revisão
            </label>
          </div>
        </header>

        <div className="filtros-bestiario">
          <button
            className={`chip ${grupo === null ? 'ativo' : ''}`}
            onClick={() => setGrupo(null)}
          >
            Todos <em>{ADVERSARIOS.length}</em>
          </button>
          {GRUPOS.map((g) => (
            <button
              key={g}
              className={`chip ${grupo === g ? 'ativo' : ''}`}
              onClick={() => setGrupo(grupo === g ? null : g)}
            >
              {g} <em>{ADVERSARIOS.filter((a) => a.grupo === g).length}</em>
            </button>
          ))}
        </div>

        <p className="tenue" style={{ marginTop: 0 }}>
          Extraído do PDF do livro: os números e os ataques, as{' '}
          <strong>Habilidades Mortais</strong> lidas por blocos para respeitar a diagramação de
          duas colunas, e os grupos tirados dos títulos do Capítulo 8. As poucas entradas marcadas
          com <em>revisar</em> vieram longas demais, sinal de que o texto da criatura vizinha entrou
          junto — confira essas no livro.
        </p>

        {lista.length === 0 && (
          <p className="tenue" style={{ fontStyle: 'italic' }}>
            Nenhuma criatura corresponde a essa busca.
          </p>
        )}

        {[...secoes].map(([nomeGrupo, subs]) => (
          <div key={nomeGrupo} className="secao-bestiario">
            <h4 className="titulo-grupo">{nomeGrupo}</h4>
            {[...subs].map(([nomeSub, feras]) => (
              <div key={nomeSub}>
                {nomeSub !== nomeGrupo && <div className="titulo-subgrupo">{nomeSub}</div>}
                <div className="grade-bestiario">
                  {feras.map((a) => (
                    <Fera
                      key={a.id}
                      fera={a}
                      quantidade={quantidadeDe(a.id)}
                      aoMudarQuantidade={(n) =>
                        setQuantidades((q) => ({ ...q, [a.id]: n }))
                      }
                      jaEmCampo={emCampo.filter((c) => c.adversarioId === a.id && !c.abatido).length}
                      aoPorEmCampo={() => mandarParaOCampo(a)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ))}
      </section>

      <SaibaMais titulo="Saiba mais: Danos Especiais dos adversários">
      <section className="painel">
        <header>
          <h3>Danos especiais dos adversários</h3>
        </header>
        <dl className="referencia">
          {tabelas.danoEspecialAdversario.map((d) => (
            <div key={d.nome}>
              <dt>{d.nome}</dt>
              <dd>{d.descricao}</dd>
            </div>
          ))}
        </dl>
        <p className="tenue">
          Cada ícone de Sucesso obtido pelo adversário aciona um destes resultados. Golpe Pesado
          está sempre disponível.
        </p>
      </section>
      </SaibaMais>
    </div>
  )
}

function Fera({
  fera,
  quantidade,
  aoMudarQuantidade,
  jaEmCampo,
  aoPorEmCampo,
}: {
  fera: Adversario
  quantidade: number
  aoMudarQuantidade: (n: number) => void
  jaEmCampo: number
  aoPorEmCampo: () => void
}) {
  return (
    <article className={`fera ${fera.revisar ? 'revisar' : ''}`}>
      <div className="fera-topo">
        <strong>{fera.nome}</strong>
        {jaEmCampo > 0 && <span className="etiqueta-campo">{jaEmCampo} em campo</span>}
        {fera.revisar && <span className="etiqueta-revisar">revisar</span>}
      </div>
      {fera.caracteristicas.length > 0 && (
        <div className="fera-tracos">{fera.caracteristicas.join(', ')}</div>
      )}

      <div className="fera-numeros">
        <Numero
          rotulo="Atributo"
          valor={fera.atributo}
          dica="Substitui os três Atributos do herói. Mede a ameaça e entra como modificador nos Danos Especiais e nas Habilidades Mortais."
        />
        <Numero
          rotulo="Resistência"
          valor={fera.resistencia}
          dica="Zerada, a criatura sai do combate. Ela nunca pode esquivar a favor para amenizar a perda."
        />
        <Numero
          rotulo="Poder"
          valor={fera.poder}
          dica={`Faz até ${fera.poder} ataque(s) por rodada, e ${fera.poder} Ferimento(s) a matam na hora.`}
        />
        <Numero
          rotulo={fera.tipoVontade === 'odio' ? 'Ódio' : 'Determinação'}
          valor={fera.vontade}
          dica={
            'Gaste 1 para dar (1d) numa jogada dela, ou para acionar uma Habilidade Mortal. ' +
            'Começar a rodada em zero a deixa Exausta. ' +
            (fera.tipoVontade === 'odio'
              ? 'Serva do Inimigo: foge, mas não se rende.'
              : 'Não é inimiga jurada do Povo Livre — pode se render, e matá-la costuma ser Transgressão.')
          }
        />
        <Numero
          rotulo="Bloqueio"
          valor={`+${fera.bloqueio}`}
          dica="Soma ao NA de FORÇA do herói que tenta acertá-la."
        />
        <Numero
          rotulo="Armadura"
          valor={fera.armadura}
          dica="Dados de PROTEÇÃO que você rola quando ela leva um Golpe Perfurante."
        />
      </div>

      <div className="fera-ataques">
        {fera.ataques.map((at, i) => (
          <div key={i}>
            <strong>{at.nome}</strong> {at.nivel} ({at.dano}/{at.ferimento})
            {at.especiais.length > 0 && <span className="tenue"> · {at.especiais.join(', ')}</span>}
          </div>
        ))}
      </div>

      {/* Sem texto e sem marca de revisão significa que o livro traz um
          travessão ali: a criatura não tem nenhuma. É diferente de o extrator
          não ter conseguido ler. */}
      {fera.habilidades[0]?.texto ? (
        <details>
          <summary>Habilidades mortais</summary>
          <p>{fera.habilidades[0].texto}</p>
        </details>
      ) : fera.revisar ? (
        <div className="tenue" style={{ fontStyle: 'italic' }}>
          Habilidades não recuperadas — confira no livro.
        </div>
      ) : (
        <div className="tenue" style={{ fontStyle: 'italic' }}>
          Sem Habilidades Mortais.
        </div>
      )}

      <div className="fera-campo">
        <input
          type="number"
          min={1}
          max={12}
          value={quantidade}
          onChange={(e) => aoMudarQuantidade(Math.min(12, Math.max(1, Number(e.target.value) || 1)))}
          aria-label={`Quantos ${fera.nome} pôr em campo`}
        />
        <button className="botao pequeno" onClick={aoPorEmCampo}>
          pôr em campo
        </button>
      </div>
    </article>
  )
}

function Numero({
  rotulo,
  valor,
  dica,
}: {
  rotulo: string
  valor: number | string
  dica?: string
}) {
  return (
    <div className="fera-numero" title={dica}>
      <span>{rotulo}</span>
      <strong>{valor}</strong>
    </div>
  )
}
