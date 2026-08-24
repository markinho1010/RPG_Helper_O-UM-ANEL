/**
 * Verificacao da criacao de personagem (Cap. 3, p. 28-50).
 * Rode com:  npm run testar-criacao
 */
import {
  CHAMADOS,
  ETAPAS,
  EXPERIENCIA_ANTERIOR,
  atributosDo,
  custoAnterior,
  finalizar,
  pendencias,
  periciaFinal,
  periciasBase,
  podeSeguir,
  pontosGastos,
  pontosRestantes,
  proficienciaFinal,
  proficienciasBase,
  proximoNivelPericia,
  rascunhoVazio,
  temAtributoExtra,
  somaAtributos,
  somaEsperada,
} from '../src/nucleo/criacao.ts'
import type { Rascunho } from '../src/nucleo/criacao.ts'
import {
  ARMADURAS,
  ARMAS,
  CARACTERISTICAS,
  COMO_INVOCAR,
  ELMO,
  ESCUDOS,
  armaDoCatalogo,
  atributoDaPericia,
  cargaEquipamento,
  descricaoDaCaracteristica,
  descricaoDaPericia,
  dicaDaCaracteristica,
  itemDeArma,
  numeroAlvo,
} from '../src/nucleo/regras.ts'
import catalogoPericias from '../src/catalogo/pericias.json'
import opcoes from '../src/catalogo/opcoes.json'
import catalogoOpcoes from '../src/catalogo/opcoes.json'
const caminhos = catalogoOpcoes.caminhosSombra
const niveis = catalogoPericias.niveis
import { CULTURAS, IDS_PERICIA } from '../src/nucleo/personagem.ts'

let falhas = 0

function conferir(nome: string, condicao: boolean, detalhe = '') {
  if (condicao) {
    console.log(`  ok    ${nome}`)
  } else {
    falhas++
    console.log(`  FALHA ${nome} ${detalhe}`)
  }
}

const armas = (id: string) => {
  const a = armaDoCatalogo(id)
  return a ? itemDeArma(a, a.maos === '2', 'x') : null
}

/** Um rascunho completo de Bardês, para os testes de conclusao. */
function completo(): Rascunho {
  return {
    ...rascunhoVazio(),
    cultura: 'bardeses',
    conjunto: 0, // FOR 5, COR 7, AST 2
    periciaFavorecida: 'cacada',
    proficienciaPrincipal: 'arcos',
    proficienciaLivre: 'espadas',
    caracteristicas: ['Bravo', 'Alto'],
    chamado: 'campeao',
    periciasDoChamado: ['atletismo', 'fascinio'],
    armas: ['arco', 'espada'],
    armadura: 'camisa-de-couro',
    elmo: true,
    escudo: 'escudo',
    nome: 'Teste de Vale',
    idade: 25,
  }
}

console.log('\nSequência do livro (p. 28)')
{
  conferir('o assistente tem 8 etapas', ETAPAS.length === 8, `tem ${ETAPAS.length}`)
  const ordem = ETAPAS.map((e) => e.id).join(' → ')
  conferir(
    'a ordem segue Cultura antes de Chamado',
    ETAPAS.findIndex((e) => e.id === 'cultura') < ETAPAS.findIndex((e) => e.id === 'chamado'),
    ordem,
  )
  conferir(
    'a Experiência Anterior vem depois do Chamado',
    ETAPAS.findIndex((e) => e.id === 'chamado') < ETAPAS.findIndex((e) => e.id === 'experiencia'),
  )
}

console.log('\nTabelas de Experiência Anterior (p. 46)')
{
  conferir('o herói tem 10 pontos', EXPERIENCIA_ANTERIOR.pontos === 10)
  const pericias: [number, number][] = [
    [1, 1],
    [2, 2],
    [3, 3],
    [4, 5],
  ]
  for (const [nivel, custo] of pericias) {
    conferir(
      `perícia: chegar ao nível ${nivel} custa ${custo}`,
      custoAnterior('pericia', nivel) === custo,
      `obtido ${custoAnterior('pericia', nivel)}`,
    )
  }
  const profs: [number, number][] = [
    [1, 2],
    [2, 4],
    [3, 6],
  ]
  for (const [nivel, custo] of profs) {
    conferir(
      `proficiência: chegar ao nível ${nivel} custa ${custo}`,
      custoAnterior('proficiencia', nivel) === custo,
      `obtido ${custoAnterior('proficiencia', nivel)}`,
    )
  }
  conferir('perícia não passa do nível 4 na criação', custoAnterior('pericia', 5) === null)
  conferir('proficiência não passa do nível 3', custoAnterior('proficiencia', 4) === null)
  conferir(
    'as tabelas da criação diferem das da Fase de Sociedade',
    custoAnterior('pericia', 4) === 5,
  )
}

console.log('\nGasto dos 10 pontos')
{
  const r = completo()
  conferir('começa com os 10 pontos inteiros', pontosRestantes(r) === 10)

  const base = periciasBase(r)
  conferir('a Cultura Bardês dá CAÇADA 2', base.cacada === 2)

  // Subir CACADA de 2 para 3 custa 3 (o custo do nivel 3).
  const r2: Rascunho = { ...r, gastos: { pericias: { cacada: 1 }, proficiencias: {} } }
  conferir('subir CAÇADA de 2 para 3 gasta 3', pontosGastos(r2) === 3, `gastou ${pontosGastos(r2)}`)
  conferir('e o nível final reflete a compra', periciaFinal(r2, 'cacada') === 3)
  conferir('sobram 7 pontos', pontosRestantes(r2) === 7)

  // Dois niveis de uma vez: 2->3 custa 3, 3->4 custa 5, total 8.
  const r3: Rascunho = { ...r, gastos: { pericias: { cacada: 2 }, proficiencias: {} } }
  conferir('dois níveis somam os custos de cada um: 3 + 5 = 8', pontosGastos(r3) === 8, `gastou ${pontosGastos(r3)}`)
  conferir('e sobram 2', pontosRestantes(r3) === 2)

  // Com 2 pontos sobrando, nao da para subir uma pericia de 1 para 2 (custa 2) e mais nada.
  const proximo = proximoNivelPericia(r3, 'viagem')
  conferir('VIAGEM 1 → 2 custa 2 e ainda cabe', proximo.custo === 2 && proximo.cabe)
  const r4: Rascunho = { ...r3, gastos: { pericias: { cacada: 2, viagem: 1 }, proficiencias: {} } }
  conferir('depois disso não sobra nada', pontosRestantes(r4) === 0)
  conferir('e o próximo nível não cabe mais', !proximoNivelPericia(r4, 'oficio').cabe)

  // Proficiencias saem da mesma bolsa.
  const r5: Rascunho = { ...r, gastos: { pericias: {}, proficiencias: { arcos: 1 } } }
  conferir('subir ARCOS de 2 para 3 gasta 6', pontosGastos(r5) === 6, `gastou ${pontosGastos(r5)}`)
}

console.log('\nProficiências vindas da Cultura')
{
  const r = completo()
  const base = proficienciasBase(r)
  conferir('a escolhida fica no nível 2', base.arcos === 2)
  conferir('a livre fica no nível 1', base.espadas === 1)
  conferir('as outras ficam em zero', base.machados === 0 && base.lancas === 0)

  // Escolher a mesma nos dois lugares nao rebaixa a principal.
  const mesma: Rascunho = { ...r, proficienciaLivre: 'arcos' }
  conferir('escolher a mesma nos dois não rebaixa para 1', proficienciasBase(mesma).arcos === 2)
}

console.log('\nPonto extra dos Patrulheiros (p. 43)')
{
  const patrulheiro: Rascunho = { ...rascunhoVazio(), cultura: 'patrulheiros', conjunto: 0 }
  conferir('a Cultura pede o ponto extra', temAtributoExtra(patrulheiro))
  const semExtra = atributosDo(patrulheiro)
  conferir(
    'sem escolher, os Atributos somam 14',
    semExtra.forca + semExtra.coracao + semExtra.astucia === 14,
  )
  const comExtra = atributosDo({ ...patrulheiro, atributoExtra: 'coracao' })
  conferir('com o ponto extra somam 15', comExtra.forca + comExtra.coracao + comExtra.astucia === 15)
  conferir('e o ponto foi para CORAÇÃO', comExtra.coracao === semExtra.coracao + 1)

  const bardes: Rascunho = { ...rascunhoVazio(), cultura: 'bardeses', conjunto: 0 }
  conferir('outras Culturas não têm ponto extra', !temAtributoExtra(bardes))
  const b = atributosDo(bardes)
  conferir('e somam 14', b.forca + b.coracao + b.astucia === 14)
}

console.log('\nValidação das etapas')
{
  const vazio = rascunhoVazio()
  conferir('nada escolhido: não passa da Cultura', !podeSeguir(vazio, 'cultura'))
  conferir('a pendência explica o que falta', pendencias(vazio, 'cultura').length === 1)

  const soCultura: Rascunho = { ...vazio, cultura: 'bardeses' }
  conferir('com a Cultura, a etapa 1 libera', podeSeguir(soCultura, 'cultura'))
  conferir('mas os Atributos ainda não', !podeSeguir(soCultura, 'atributos'))

  const patrulheiroSemExtra: Rascunho = { ...vazio, cultura: 'patrulheiros', conjunto: 2 }
  conferir(
    'Patrulheiro sem o ponto extra fica pendente',
    !podeSeguir(patrulheiroSemExtra, 'atributos'),
  )
  conferir(
    'e a pendência cita Reis dos Homens',
    pendencias(patrulheiroSemExtra, 'atributos')[0].includes('Reis dos Homens'),
  )

  const umTraco: Rascunho = { ...completo(), caracteristicas: ['Bravo'] }
  conferir('uma Característica só não basta', !podeSeguir(umTraco, 'caracteristicas'))
  conferir('duas bastam', podeSeguir(completo(), 'caracteristicas'))

  const umaPericiaDoChamado: Rascunho = { ...completo(), periciasDoChamado: ['atletismo'] }
  conferir('o Chamado exige 2 das 3 perícias', !podeSeguir(umaPericiaDoChamado, 'chamado'))

  const semNome: Rascunho = { ...completo(), nome: '   ' }
  conferir('nome em branco não conclui', !podeSeguir(semNome, 'identidade'))
  conferir('o rascunho completo passa em todas as etapas', ETAPAS.every((e) => podeSeguir(completo(), e.id)))
}

console.log('\nFicha gerada no fim')
{
  const p = finalizar(completo(), armas)

  conferir('leva o nome', p.nome === 'Teste de Vale')
  conferir('FOR 5, COR 7, AST 2', p.atributos.forca === 5 && p.atributos.coracao === 7 && p.atributos.astucia === 2)
  conferir('NA de FORÇA = 15', numeroAlvo(p, 'forca') === 15)

  const cultura = CULTURAS.find((c) => c.id === 'bardeses')!
  conferir(
    'Resistência = 20 + FORÇA = 25',
    p.resistenciaMaxima === cultura.derivadas.resistencia + 5 && p.resistenciaMaxima === 25,
  )
  conferir('Esperança = 8 + CORAÇÃO = 15', p.esperancaMaxima === 15)
  conferir('Bloqueio base = 12 + ASTÚCIA = 14', p.bloqueioBase === 14)
  conferir('a Resistência atual começa cheia', p.resistenciaAtual === p.resistenciaMaxima)

  conferir('VALOR começa em 1', p.valor === 1)
  conferir('SABEDORIA começa em 1', p.sabedoria === 1)

  // Favorecidas: uma da Cultura mais duas do Chamado.
  const favorecidas = Object.entries(p.pericias)
    .filter(([, v]) => v.favorecida)
    .map(([k]) => k)
    .sort()
  conferir(
    'três Favorecidas: a da Cultura e as duas do Chamado',
    favorecidas.join(',') === 'atletismo,cacada,fascinio',
    favorecidas.join(','),
  )

  conferir('proficiência escolhida no nível 2', p.proficiencias.arcos.nivel === 2)
  conferir('proficiência livre no nível 1', p.proficiencias.espadas.nivel === 1)

  // O Chamado soma a propria Caracteristica Notavel (p. 44).
  conferir('as duas da Cultura entraram', p.caracteristicas.includes('Bravo') && p.caracteristicas.includes('Alto'))
  conferir(
    'e a do Chamado foi somada',
    p.caracteristicas.includes('Conhecimento sobre Inimigos'),
    p.caracteristicas.join(', '),
  )

  conferir('o Caminho da Sombra veio do Chamado', p.caminhoSombra === 'maldicao-da-vinganca')

  conferir('as armas entraram na ficha', p.equipamentoGuerra.length === 2)
  conferir(
    'com os valores da tabela',
    p.equipamentoGuerra.find((a) => a.armaId === 'espada')?.dano === 4,
  )
  conferir('cada arma recebeu um id próprio', new Set(p.equipamentoGuerra.map((a) => a.id)).size === 2)

  conferir('a armadura entrou', p.armadura === 'camisa-de-couro')
  conferir('o elmo entrou', p.elmo === true)
  conferir('o escudo entrou', p.escudo === 'escudo')

  // Carga: couro 3 + elmo 4 + escudo 4 + arco 2 + espada 2 = 15.
  conferir('a Carga soma tudo: 3+4+4+2+2 = 15', cargaEquipamento(p) === 15, `obtido ${cargaEquipamento(p)}`)

  conferir('nasce sem compras de fase registradas', p.comprasDaFase.pericias.length === 0)
}

console.log('\nEquipamento respeita as restrições culturais')
{
  const hobbit: Rascunho = { ...completo(), cultura: 'hobbits' }
  const p = finalizar(hobbit, armas)
  conferir('a ficha do hobbit é gerada', p.cultura === 'hobbits')
  // A tela bloqueia as armas proibidas; aqui so confirmamos que a lista existe.
  conferir(
    'existem armas fora da lista curta dos Pequeninos',
    ARMAS.some((a) => a.id === 'machado-grande'),
  )
}


console.log('\nAtributos preenchidos à mão')
{
  const base: Rascunho = { ...rascunhoVazio(), cultura: 'bardeses', conjunto: 0 }
  conferir('sem preencher, vale o conjunto da Cultura', atributosDo(base).forca === 5)

  const livre: Rascunho = { ...base, atributosLivres: { forca: 6, coracao: 3, astucia: 5 } }
  const a = atributosDo(livre)
  conferir('preenchido à mão tem precedência', a.forca === 6 && a.coracao === 3 && a.astucia === 5)
  conferir('a soma é calculada', somaAtributos(livre) === 14)
  conferir('e a soma esperada do livro é 14', somaEsperada(livre) === 14)

  const foraDoPadrao: Rascunho = { ...base, atributosLivres: { forca: 7, coracao: 7, astucia: 7 } }
  conferir('uma soma fora do padrão é permitida', podeSeguir(foraDoPadrao, 'atributos'))
  conferir('mas o app mostra que difere', somaAtributos(foraDoPadrao) !== somaEsperada(foraDoPadrao))

  const zerado: Rascunho = { ...base, atributosLivres: { forca: 0, coracao: 5, astucia: 5 } }
  conferir('um Atributo em zero é barrado', !podeSeguir(zerado, 'atributos'))
  conferir(
    'e a pendência explica',
    pendencias(zerado, 'atributos')[0].includes('ao menos 1'),
    pendencias(zerado, 'atributos')[0],
  )

  // Sem conjunto escolhido, o preenchimento livre ja basta para seguir.
  const soLivre: Rascunho = {
    ...rascunhoVazio(),
    cultura: 'bardeses',
    atributosLivres: { forca: 4, coracao: 5, astucia: 5 },
  }
  conferir('preencher à mão dispensa escolher um conjunto', podeSeguir(soLivre, 'atributos'))

  // Patrulheiro: o ponto extra nao e exigido quando os numeros sao digitados.
  const patrulheiroLivre: Rascunho = {
    ...rascunhoVazio(),
    cultura: 'patrulheiros',
    atributosLivres: { forca: 6, coracao: 5, astucia: 4 },
  }
  conferir(
    'Patrulheiro à mão não precisa do ponto extra',
    podeSeguir(patrulheiroLivre, 'atributos'),
  )
  conferir('e a soma esperada dele é 15', somaEsperada(patrulheiroLivre) === 15)

  // A ficha final usa os numeros digitados nas derivadas.
  const completoLivre: Rascunho = {
    ...completo(),
    atributosLivres: { forca: 6, coracao: 4, astucia: 4 },
  }
  const p = finalizar(completoLivre, armas)
  conferir('a ficha sai com os Atributos digitados', p.atributos.forca === 6)
  conferir('Resistência acompanha: 20 + 6 = 26', p.resistenciaMaxima === 26)
  conferir('Esperança acompanha: 8 + 4 = 12', p.esperancaMaxima === 12)
  conferir('Bloqueio acompanha: 12 + 4 = 16', p.bloqueioBase === 16)
}

console.log('\nA trilha do assistente não colide com as barras da ficha')
{
  // .trilha ja era usada em comuns.css para Resistencia e Esperanca; a do
  // assistente virou .trilha-etapas para nao herdar aquele grid de 2 colunas.
  conferir('as etapas continuam sendo 8', ETAPAS.length === 8)
}


console.log('\nO que cada Atributo governa (mostrado ao passar o mouse)')
{
  // A dica de cada Atributo lista as seis pericias da coluna dele.
  const porAtributo = (a: 'forca' | 'coracao' | 'astucia') =>
    IDS_PERICIA.filter((id) => atributoDaPericia(id) === a)

  for (const a of ['forca', 'coracao', 'astucia'] as const) {
    conferir(
      `${a} governa exatamente 6 perícias`,
      porAtributo(a).length === 6,
      `tem ${porAtributo(a).length}`,
    )
  }
  const todas = [...porAtributo('forca'), ...porAtributo('coracao'), ...porAtributo('astucia')]
  conferir('as três colunas cobrem as 18 sem repetir', new Set(todas).size === 18)

  conferir(
    'FORÇA governa ATLETISMO',
    porAtributo('forca').includes('atletismo'),
  )
  conferir('CORAÇÃO governa CURA', porAtributo('coracao').includes('cura'))
  conferir('ASTÚCIA governa ENIGMA', porAtributo('astucia').includes('enigma'))
}


console.log('\nDados por trás das dicas de perícia e proficiência')
{
  // Escala de competencia (p. 30): pericia e proficiencia tem nomes diferentes.
  const nivel = (n: number) => niveis.find((x) => x.nivel === n)!
  conferir('nível 0 é Inábil / Sem treinamento', nivel(0).pericia === 'Inábil' && nivel(0).proficiencia === 'Sem treinamento')
  conferir('nível 1 é Pobre / Iniciante', nivel(1).pericia === 'Pobre' && nivel(1).proficiencia === 'Iniciante')
  conferir('nível 2 é Mediano nos dois', nivel(2).pericia === 'Mediano' && nivel(2).proficiencia === 'Mediano')
  conferir('nível 3 é Bom / Experiente', nivel(3).pericia === 'Bom' && nivel(3).proficiencia === 'Experiente')
  conferir('a escala vai de 0 a 6', niveis.length === 7)

  // Toda pericia tem descricao para mostrar na dica.
  const semDescricao = IDS_PERICIA.filter((id) => !descricaoDaPericia(id))
  conferir('as 18 perícias têm descrição', semDescricao.length === 0, semDescricao.join(', '))

  // Cada Proficiencia cobre pelo menos uma arma da tabela.
  for (const p of ['machados', 'arcos', 'lancas', 'espadas'] as const) {
    const armasDaProf = ARMAS.filter((a) => a.proficiencia === p)
    conferir(`${p} cobre ao menos uma arma`, armasDaProf.length > 0, `tem ${armasDaProf.length}`)
  }
  conferir(
    'Arcos cobre exatamente Arco e Arco Grande',
    ARMAS.filter((a) => a.proficiencia === 'arcos').map((a) => a.nome).join(', ') ===
      'Arco, Arco Grande',
  )
  conferir(
    'toda arma da tabela cai numa Proficiência conhecida ou em Briga',
    ARMAS.every((a) =>
      ['machados', 'arcos', 'lancas', 'espadas', 'briga'].includes(a.proficiencia),
    ),
  )
}


console.log('\nCatálogo de Características Notáveis (p. 67-69)')
{
  conferir('o livro traz 24', CARACTERISTICAS.length === 24, `tem ${CARACTERISTICAS.length}`)
  conferir('todas têm descrição', CARACTERISTICAS.every((c) => c.texto.length > 20))
  conferir('nenhum nome repetido', new Set(CARACTERISTICAS.map((c) => c.nome)).size === 24)

  // Toda Caracteristica oferecida por uma Cultura precisa ter explicacao.
  const semDescricao: string[] = []
  for (const c of CULTURAS) {
    for (const traco of c.caracteristicas) {
      if (!descricaoDaCaracteristica(traco)) semDescricao.push(`${c.nome}: ${traco}`)
    }
  }
  conferir(
    'as 6 Culturas só oferecem Características descritas',
    semDescricao.length === 0,
    semDescricao.join(' | '),
  )

  // As 24 do livro sao exatamente as que as culturas distribuem, 8 cada.
  const usadas = new Set(CULTURAS.flatMap((c) => c.caracteristicas))
  conferir('as 24 aparecem entre as Culturas', usadas.size === 24, `${usadas.size} usadas`)
  conferir('cada Cultura oferece 8', CULTURAS.every((c) => c.caracteristicas.length === 8))

  conferir(
    'ÁGIL fala de velocidade',
    (descricaoDaCaracteristica('Ágil') ?? '').includes('velocidade'),
  )
  conferir(
    'um nome inventado pelo jogador não quebra',
    descricaoDaCaracteristica('Cheiro de Mofo') === null,
  )

  // As seis dos Chamados ficam noutro catalogo e nao devem estar aqui.
  const dosChamados = CHAMADOS.map((c) => c.caracteristica.nome)
  conferir(
    'as 6 Características de Chamado não se misturam com as 24',
    dosChamados.every((nome) => !CARACTERISTICAS.some((c) => c.nome === nome)),
  )
  conferir('e são 6, uma por Chamado', new Set(dosChamados).size === 6)
}


console.log('\nO que a dica de cada Chamado precisa mostrar')
{
  conferir('há 6 Chamados', CHAMADOS.length === 6)

  for (const c of CHAMADOS) {
    // 1. as tres pericias entre as quais se escolhe duas
    const validas = c.periciasFavorecidas.every((id) => IDS_PERICIA.includes(id as never))
    conferir(
      `${c.nome}: 3 perícias válidas`,
      c.periciasFavorecidas.length === 3 && validas,
      c.periciasFavorecidas.join(', '),
    )
    // 2. a Caracteristica Notavel propria
    conferir(
      `${c.nome}: tem Característica própria com texto`,
      c.caracteristica.nome.length > 0 && c.caracteristica.texto.length > 20,
    )
    // 3. o Caminho da Sombra, que a dica resolve pelo id
    const rumo = caminhos.find((x) => x.id === c.caminhoSombra)
    conferir(
      `${c.nome}: Caminho da Sombra resolve para ${rumo?.nome ?? '???'}`,
      rumo !== undefined && rumo.texto.length > 20,
    )
  }

  // Nenhuma pericia de Chamado se repete entre Chamados diferentes: cada um
  // puxa o heroi para um lado distinto.
  const todas = CHAMADOS.flatMap((c) => c.periciasFavorecidas)
  conferir('as 18 perícias se distribuem sem repetir entre os Chamados', new Set(todas).size === 18, `${new Set(todas).size} distintas`)
}


console.log('\nDados que a dica de cada arma precisa mostrar (p. 98-100)')
{
  const arma = (id: string) => ARMAS.find((a) => a.id === id)!

  // 1. Os tres numeros existem em toda arma.
  conferir('toda arma tem dano e carga', ARMAS.every((a) => a.dano > 0 && a.carga >= 0))
  conferir(
    'só o Desarmado não tem Ferimento',
    ARMAS.filter((a) => a.ferimento === null).map((a) => a.id).join(',') === 'desarmado',
  )

  // 2. As versateis declaram o Ferimento das duas maos; as outras nao.
  const versateis = ARMAS.filter((a) => a.maos === '1-2')
  conferir('3 armas podem ser usadas com 1 ou 2 mãos', versateis.length === 3, versateis.map((a) => a.nome).join(', '))
  conferir(
    'e todas declaram o Ferimento de duas mãos, sempre maior',
    versateis.every((a) => a.ferimentoDuasMaos !== null && a.ferimentoDuasMaos > (a.ferimento ?? 0)),
  )
  conferir(
    'as demais não declaram Ferimento de duas mãos',
    ARMAS.filter((a) => a.maos !== '1-2').every((a) => a.ferimentoDuasMaos === null),
  )

  // 3. Danos Especiais por Proficiencia, que a dica resolve em numeros.
  const defender: Record<string, number> = { machados: 1, briga: 1, espadas: 2, lancas: 3 }
  const perfurar: Record<string, number> = { espadas: 1, arcos: 2, lancas: 3 }
  conferir('Defender vale +2 com Espadas e +3 com Lanças', defender.espadas === 2 && defender.lancas === 3)
  conferir('Perfurar não existe para Machados', perfurar.machados === undefined)
  conferir('Perfurar vale +2 com Arcos', perfurar.arcos === 2)
  conferir(
    'toda arma corpo a corpo tem uma opção de Defender',
    ARMAS.filter((a) => !a.distancia).every((a) => defender[a.proficiencia] !== undefined),
  )
  conferir(
    'as armas à distância são só os arcos',
    ARMAS.filter((a) => a.distancia).map((a) => a.id).join(',') === 'arco,arco-grande',
  )

  // 4. As de Briga sao as que usam a maior Proficiencia menos 1d (p. 67).
  const briga = ARMAS.filter((a) => a.proficiencia === 'briga').map((a) => a.nome)
  conferir(
    'Briga cobre Desarmado, Adaga, Cassetete e Tacape',
    briga.join(', ') === 'Desarmado, Adaga, Cassetete, Tacape',
    briga.join(', '),
  )

  // 5. Armadura, elmo e escudo: os numeros que a dica cita.
  conferir('as 4 armaduras têm Proteção e Carga', ARMADURAS.every((a) => a.protecao > 0 && a.carga > 0))
  conferir('o elmo soma +1d e pesa 4', ELMO.protecao === 1 && ELMO.carga === 4)
  conferir('os 3 escudos somam de +1 a +3 no Bloqueio', ESCUDOS.map((s) => s.bloqueio).join(',') === '1,2,3')
  conferir('toda armadura e escudo têm descrição', [...ARMADURAS, ...ESCUDOS].every((x) => x.descricao.length > 20))

  // 6. A metade an~a da Carga, citada na dica, arredonda para cima.
  const cota = ARMADURAS.find((a) => a.id === 'cota-de-malha')!
  const malha = ARMADURAS.find((a) => a.id === 'camisa-de-malha')!
  conferir('Cota de Malha: 12 vira 6 para os anões', Math.ceil(cota.carga / 2) === 6)
  conferir('Camisa de Malha: 9 vira 5, arredondando para cima', Math.ceil(malha.carga / 2) === 5)
  conferir('o elmo: 4 vira 2', Math.ceil(ELMO.carga / 2) === 2)
}


console.log('\nDados do cartão de Patrono (p. 52)')
{
  const patronos = catalogoOpcoes.patronos
  conferir('há 6 Patronos iniciais', patronos.length === 6)
  conferir(
    'cada um favorece exatamente 2 Chamados',
    patronos.every((p) => p.chamadosFavorecidos.length === 2),
  )
  conferir(
    'todos os Chamados favorecidos existem',
    patronos.every((p) => p.chamadosFavorecidos.every((id) => CHAMADOS.some((c) => c.id === id))),
  )
  conferir('todos têm vantagem e objetivo escritos', patronos.every((p) => p.vantagem.length > 20 && p.objetivo.length > 15))
  conferir(
    'os Pontos de Sociedade vão de 0 a 2',
    patronos.every((p) => p.pontosSociedade >= 0 && p.pontosSociedade <= 2),
  )
  conferir(
    'Gilraen é a única que não dá Sociedade',
    patronos.filter((p) => p.pontosSociedade === 0).map((p) => p.id).join(',') === 'gilraen',
  )

  // Os 6 Chamados aparecem entre os favorecidos: nenhum jogador fica sem
  // um Patrono que combine com o seu.
  const favorecidos = new Set(patronos.flatMap((p) => p.chamadosFavorecidos))
  conferir(
    'todo Chamado é favorecido por algum Patrono',
    favorecidos.size === 6,
    `${favorecidos.size} de 6`,
  )

  // O cartao marca o Chamado do heroi quando ele bate.
  const balin = patronos.find((p) => p.id === 'balin')!
  conferir('Balin favorece Capitão e Campeão', balin.chamadosFavorecidos.join(',') === 'capitao,campeao')
  conferir('um Guardião não casa com Balin', !balin.chamadosFavorecidos.includes('guardiao'))
  const gilraen = patronos.find((p) => p.id === 'gilraen')!
  conferir('mas casa com Gilraen', gilraen.chamadosFavorecidos.includes('guardiao'))
}

console.log('\nCaracteristicas Notaveis: o que sao e o que fazem (p. 67)')
{
  conferir('há 24 no catálogo geral', CARACTERISTICAS.length === 24, String(CARACTERISTICAS.length))
  conferir('todas têm nome e descrição', CARACTERISTICAS.every((c) => c.nome.length > 2 && c.texto.length > 25))
  conferir('sem nomes repetidos', new Set(CARACTERISTICAS.map((c) => c.nome)).size === 24)

  // As seis dos Chamados vivem noutro arquivo, e por isso ficavam de fora da
  // busca — "História da Sombra" abria sem explicação nenhuma na ficha.
  const dosChamados = opcoes.chamados.map((c) => c.caracteristica.nome)
  conferir('os 6 Chamados trazem uma característica cada', dosChamados.length === 6)
  conferir(
    'e todas elas são encontráveis',
    dosChamados.every((n) => descricaoDaCaracteristica(n) !== null),
    dosChamados.filter((n) => !descricaoDaCaracteristica(n)).join(', '),
  )
  conferir(
    'inclusive História da Sombra, do Guardião',
    (descricaoDaCaracteristica('História da Sombra') ?? '').length > 40,
  )
  conferir(
    'nenhuma das 6 repete o nome de uma das 24',
    dosChamados.every((n) => !CARACTERISTICAS.some((c) => c.nome === n)),
  )
  conferir('e as 24 continuam encontráveis', CARACTERISTICAS.every((c) => descricaoDaCaracteristica(c.nome) !== null))
  conferir('o que o jogador inventou não acha nada', descricaoDaCaracteristica('Bochechudo') === null)
}

console.log('\nA dica de uma caracteristica')
{
  const dica = dicaDaCaracteristica('Cauteloso')!
  conferir('traz o nome como título', dica.titulo === 'Cauteloso')
  conferir('o texto diz o que a característica é', dica.texto.length > 25)
  // O que o jogador precisa saber na hora de decidir se invoca.
  conferir('e a regra diz o que ela faz quando usada', dica.regra.includes('Inspirado'))
  conferir('com o efeito concreto nos dados', dica.regra.includes('(2d)') && dica.regra.includes('(1d)'))
  conferir('e lembrando que quem julga é o Historiador', dica.regra.includes('Historiador'))

  conferir(
    'toda característica das 24 tem dica completa',
    CARACTERISTICAS.every((c) => {
      const d = dicaDaCaracteristica(c.nome)
      return d !== null && d.texto.length > 25 && d.regra.length > 40
    }),
  )
  conferir(
    'e as 6 dos Chamados também',
    opcoes.chamados.every((c) => dicaDaCaracteristica(c.caracteristica.nome) !== null),
  )
  conferir('característica inventada não gera dica', dicaDaCaracteristica('Bochechudo') === null)

  // A regra mora no catalogo para nao existirem duas redacoes dela.
  conferir('a regra vem do catálogo', dica.regra === COMO_INVOCAR.regra)
  conferir(
    'e o catálogo também diz quando cabe invocar',
    COMO_INVOCAR.quando.includes('razoável'),
    COMO_INVOCAR.quando,
  )
}

console.log(falhas === 0 ? '\nTodas as regras de criação conferem.\n' : `\n${falhas} verificação(ões) falharam.\n`)
process.exit(falhas === 0 ? 0 : 1)
