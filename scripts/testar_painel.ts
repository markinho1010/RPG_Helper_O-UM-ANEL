/**
 * Verificacao do painel do Historiador.
 * Rode com:  npm run testar-painel
 *
 * O painel nao inventa estado: ele le a mesa. O que estes testes garantem e
 * que a leitura esta certa — que a cena mostrada e a que esta aberta, e que
 * um passo so aparece quando o estado guardado realmente o justifica.
 */
import historiador from '../src/catalogo/historiador.json'
import { cenaAtual, proximosPassos, alertasDaCompanhia } from '../src/nucleo/painel.ts'
import { criarPersonagem } from '../src/nucleo/personagem.ts'
import { mesaVazia } from '../src/nucleo/mesaVazia.ts'
import type { Mesa, Personagem } from '../src/nucleo/tipos.ts'

let falhas = 0

function conferir(nome: string, condicao: boolean, detalhe = '') {
  if (condicao) {
    console.log(`  ok    ${nome}`)
  } else {
    falhas++
    console.log(`  FALHA ${nome} ${detalhe}`)
  }
}

/** Um heroi saudavel: Resistencia acima da Carga e Sombra bem abaixo da Esperanca. */
function heroi(nome: string): Personagem {
  const p = criarPersonagem('bardeses', nome)
  return { ...p, resistenciaAtual: 30, esperancaAtual: 10, sombra: 0, fadiga: 0 }
}

const temPasso = (m: Mesa, id: string) => proximosPassos(m).some((p) => p.id === id)
const ids = (m: Mesa) => proximosPassos(m).map((p) => p.id).join(', ')

console.log('\nCena aberta')
{
  const m = mesaVazia()
  conferir('sem subsistema aberto, a cena é comum', cenaAtual(m).id === 'livre')
  conferir('e ela não aponta para aba nenhuma', cenaAtual(m).aba === null)

  const comSociedade = { ...m, sociedade: { ...m.sociedade, ativa: true, destino: 'Valfenda' } }
  conferir('a Fase de Sociedade aberta vira a cena', cenaAtual(comSociedade).id === 'sociedade')
  conferir('e o detalhe traz o refúgio', cenaAtual(comSociedade).detalhe.includes('Valfenda'))

  const comConselho = {
    ...comSociedade,
    conselho: { ...m.conselho, ativo: true, objetivo: 'Pedir passagem', resistencia: 6, sucessos: 2 },
  }
  conferir('o Conselho tem precedência sobre a Sociedade', cenaAtual(comConselho).id === 'conselho')
  conferir('e o detalhe traz o placar', cenaAtual(comConselho).detalhe.includes('2 de 6'))

  const comJornada = {
    ...comConselho,
    jornada: { ...m.jornada, ativa: true, destino: 'Bri', hexagonosTotais: 12, hexagonosPercorridos: 4 },
  }
  conferir('a Jornada tem precedência sobre o Conselho', cenaAtual(comJornada).id === 'jornada')
  conferir(
    'e o detalhe diz em que hexágono a Companhia está',
    cenaAtual(comJornada).detalhe.includes('4 de 12'),
  )

  const comCombate = {
    ...comJornada,
    combate: { ...m.combate, ativo: true, rodada: 3 },
  }
  conferir('o Combate interrompe tudo', cenaAtual(comCombate).id === 'combate')
  conferir('e o detalhe traz a rodada', cenaAtual(comCombate).detalhe.includes('Rodada 3'))

  // Combate aberto e rodada 0 e um estado real: dizer "Rodada 0" nao ajuda.
  const naoComecou = { ...comJornada, combate: { ...m.combate, ativo: true, rodada: 0 } }
  conferir(
    'combate aberto na rodada 0 diz que ainda não começou',
    cenaAtual(naoComecou).detalhe.includes('Ainda não começou'),
  )
  conferir('e não mostra "Rodada 0"', !cenaAtual(naoComecou).detalhe.includes('Rodada 0'))

  // Campos em branco nao podem virar buraco no texto.
  const semNada = { ...m, jornada: { ...m.jornada, ativa: true, hexagonosTotais: 5 } }
  conferir(
    'destino em branco vira aviso, não texto vazio',
    cenaAtual(semNada).detalhe.includes('não anotado'),
  )
}

console.log('\nMesa sem heróis')
{
  const m = mesaVazia()
  conferir('o único passo é criar personagens', ids(m) === 'sem-herois')
}

console.log('\nPassos do Combate')
{
  const base = mesaVazia()
  const a = heroi('Aragorn')
  const b = heroi('Bard')
  const emLuta: Mesa = {
    ...base,
    personagens: [a, b],
    combate: { ...base.combate, ativo: true, rodada: 1 },
  }

  conferir('combate sem adversário pede para pôr criaturas em campo', temPasso(emLuta, 'combate-sem-inimigos'))
  conferir(
    'e não cobra postura enquanto não há inimigo',
    !temPasso(emLuta, 'combate-postura'),
    ids(emLuta),
  )

  const orc = {
    id: 'c1',
    adversarioId: 'orc-soldado',
    nome: 'Soldado Orc',
    resistenciaAtual: 8,
    vontadeAtual: 2,
    engajadoCom: [] as string[],
    abatido: false,
    notas: '',
  }
  const comOrc: Mesa = { ...emLuta, combate: { ...emLuta.combate, combatentes: [orc] } }

  conferir('com inimigo em campo, cobra a postura de quem não escolheu', temPasso(comOrc, 'combate-postura'))
  conferir(
    'e o texto nomeia os dois heróis',
    proximosPassos(comOrc).find((p) => p.id === 'combate-postura')!.texto.includes('Aragorn e Bard'),
  )
  conferir(
    'o passo explica por que a postura vem primeiro',
    proximosPassos(comOrc).find((p) => p.id === 'combate-postura')!.porque!.includes('Engajamento'),
  )

  const comPostura: Mesa = {
    ...comOrc,
    personagens: [
      { ...a, postura: 'vanguarda' },
      { ...b, postura: 'retaguarda' },
    ],
  }
  conferir('escolhidas as posturas, o passo some', !temPasso(comPostura, 'combate-postura'))
  conferir('e entra o de emparelhar o corpo a corpo', temPasso(comPostura, 'combate-engajar'))

  const engajado: Mesa = {
    ...comPostura,
    combate: { ...comPostura.combate, combatentes: [{ ...orc, engajadoCom: [a.id] }] },
  }
  conferir('feito o engajamento, o passo some', !temPasso(engajado, 'combate-engajar'))
  conferir('e ninguém agiu ainda, então não manda encerrar', !temPasso(engajado, 'combate-rodada'))

  const todosAgiram: Mesa = {
    ...engajado,
    combate: { ...engajado.combate, agiram: [a.id, b.id, orc.id] },
  }
  conferir('quando heróis e inimigos agiram, manda encerrar a rodada', temPasso(todosAgiram, 'combate-rodada'))

  const soHerois: Mesa = { ...engajado, combate: { ...engajado.combate, agiram: [a.id, b.id] } }
  conferir('faltando o inimigo agir, ainda não manda encerrar', !temPasso(soHerois, 'combate-rodada'))

  const orcCaido: Mesa = {
    ...comPostura,
    combate: { ...comPostura.combate, combatentes: [{ ...orc, abatido: true }] },
  }
  conferir('com todos abatidos, manda encerrar o combate', temPasso(orcCaido, 'combate-vencido'))
  conferir('e não cobra mais engajamento', !temPasso(orcCaido, 'combate-engajar'))
  conferir(
    'nem manda encerrar a rodada só porque não sobrou quem agir',
    !temPasso(orcCaido, 'combate-rodada'),
    ids(orcCaido),
  )
}

console.log('\nPassos da Jornada')
{
  const base = mesaVazia()
  const a = heroi('Aragorn')
  const viagem: Mesa = {
    ...base,
    personagens: [a],
    jornada: { ...base.jornada, ativa: true, destino: 'Bri', hexagonosTotais: 6 },
  }

  conferir('no começo, cobra os papéis de viagem', temPasso(viagem, 'jornada-papeis'))
  conferir(
    'e nomeia os quatro papéis que faltam',
    proximosPassos(viagem).find((p) => p.id === 'jornada-papeis')!.texto.includes('Batedor'),
  )
  conferir('e pede a primeira Jogada de Marcha', temPasso(viagem, 'jornada-marcha'))
  conferir(
    'chamando-a de primeira enquanto não houve evento',
    proximosPassos(viagem).find((p) => p.id === 'jornada-marcha')!.texto.includes('primeira'),
  )

  const andando: Mesa = {
    ...viagem,
    jornada: { ...viagem.jornada, hexagonosPercorridos: 2 },
  }
  conferir('depois de partir, não cobra mais os papéis', !temPasso(andando, 'jornada-papeis'))
  conferir(
    'e diz quantos hexágonos faltam',
    proximosPassos(andando).find((p) => p.id === 'jornada-marcha')!.texto.includes('4 hexágono'),
  )

  const chegou: Mesa = { ...viagem, jornada: { ...viagem.jornada, hexagonosPercorridos: 6 } }
  conferir('ao chegar, manda encerrar a jornada', temPasso(chegou, 'jornada-chegou'))
  conferir('e não pede mais marcha', !temPasso(chegou, 'jornada-marcha'))
  conferir(
    'lembrando que a Fadiga entra na Carga',
    proximosPassos(chegou).find((p) => p.id === 'jornada-chegou')!.porque!.includes('Carga'),
  )

  const longa: Mesa = { ...viagem, jornada: { ...viagem.jornada, hexagonosTotais: 40 } }
  conferir('viagem longa avisa para dividir em trechos', temPasso(longa, 'jornada-dividir'))
  conferir('viagem curta não avisa', !temPasso(viagem, 'jornada-dividir'))
}

console.log('\nPassos do Conselho')
{
  const base = mesaVazia()
  const a = heroi('Aragorn')
  const conselho: Mesa = {
    ...base,
    personagens: [a],
    conselho: { ...base.conselho, ativo: true, objetivo: 'Pedir passagem', resistencia: 6 },
  }

  conferir('sem porta-voz, é ele que o painel cobra', temPasso(conselho, 'conselho-portavoz'))
  conferir('e não cobra a Introdução ainda', !temPasso(conselho, 'conselho-introducao'))

  const comVoz: Mesa = { ...conselho, conselho: { ...conselho.conselho, portaVoz: a.id } }
  conferir('escolhido o porta-voz, cobra a Introdução', temPasso(comVoz, 'conselho-introducao'))
  conferir(
    'lembrando de dizer a atitude antes da jogada',
    proximosPassos(comVoz).find((p) => p.id === 'conselho-introducao')!.porque!.includes('atitude'),
  )

  const andando: Mesa = {
    ...comVoz,
    conselho: {
      ...comVoz.conselho,
      introducaoFeita: true,
      limiteTempo: 4,
      tentativasUsadas: 1,
      sucessos: 2,
    },
  }
  conferir('feita a Introdução, mostra como o Conselho está indo', temPasso(andando, 'conselho-andamento'))

  const ganho: Mesa = {
    ...andando,
    conselho: { ...andando.conselho, sucessos: 6 },
  }
  const passoGanho = proximosPassos(ganho).find((p) => p.id === 'conselho-andamento')!
  conferir('alcançada a Resistência, o passo vira ação', passoGanho.urgencia === 'acao')

  const apertado: Mesa = {
    ...andando,
    conselho: { ...andando.conselho, limiteTempo: 4, tentativasUsadas: 4, sucessos: 1 },
  }
  const passoApertado = proximosPassos(apertado).find((p) => p.id === 'conselho-andamento')!
  conferir('sem tempo e sem sucessos, o passo vira perigo', passoApertado.urgencia === 'perigo')
}

console.log('\nPassos da Fase de Sociedade')
{
  const base = mesaVazia()
  const a = { ...heroi('Aragorn'), experiencia: { pontosAventura: 0, pontosSociedade: 0, pontosPericia: 0 } }
  const fase: Mesa = {
    ...base,
    personagens: [a],
    sociedade: { ...base.sociedade, ativa: true, destino: 'Valfenda' },
  }

  conferir('fase aberta cobra a recuperação', temPasso(fase, 'sociedade-recuperacao'))
  conferir('e cobra os Compromissos', temPasso(fase, 'sociedade-compromissos'))
  conferir('sem pontos guardados, não cobra gasto de experiência', !temPasso(fase, 'sociedade-gastar'))
  conferir('e não fala de Yule fora de Yule', !temPasso(fase, 'sociedade-yule'))

  const yule: Mesa = { ...fase, sociedade: { ...fase.sociedade, yule: true } }
  conferir('em Yule, cobra o bônus da festa', temPasso(yule, 'sociedade-yule'))

  const aplicada: Mesa = {
    ...fase,
    sociedade: {
      ...fase.sociedade,
      recuperacaoAplicada: true,
      compromissos: [{ id: 'descansar', heroi: a.id }],
    },
  }
  conferir('aplicada a recuperação, o passo some', !temPasso(aplicada, 'sociedade-recuperacao'))
  conferir('escolhido o Compromisso, o passo some', !temPasso(aplicada, 'sociedade-compromissos'))

  const comPontos: Mesa = {
    ...aplicada,
    personagens: [{ ...a, experiencia: { pontosAventura: 3, pontosSociedade: 0, pontosPericia: 2 } }],
  }
  conferir('com pontos na mão, lembra de gastar', temPasso(comPontos, 'sociedade-gastar'))
  conferir(
    'e lembra do limite de 1 nível por Perícia',
    proximosPassos(comPontos).find((p) => p.id === 'sociedade-gastar')!.porque!.includes('1 nível'),
  )
}

console.log('\nSugestão de encerrar o arco')
{
  const base = mesaVazia()
  const inteiro = heroi('Aragorn')
  const gasto = { ...heroi('Bard'), resistenciaAtual: 1, fadiga: 6 }

  const sadia: Mesa = { ...base, personagens: [inteiro, heroi('Bard')] }
  conferir('Companhia inteira não recebe a sugestão', !temPasso(sadia, 'hora-de-sociedade'))

  const cansada: Mesa = { ...base, personagens: [inteiro, gasto] }
  conferir('metade em apuros sugere abrir a Fase de Sociedade', temPasso(cansada, 'hora-de-sociedade'))

  // A sugestao so faz sentido fora de uma cena; no meio de um combate atrapalha.
  const emLuta: Mesa = { ...cansada, combate: { ...base.combate, ativo: true, rodada: 2 } }
  conferir('mas não no meio de um combate', !temPasso(emLuta, 'hora-de-sociedade'))
}

console.log('\nAlertas da Companhia')
{
  conferir('Companhia inteira não gera alerta', alertasDaCompanhia([heroi('Aragorn')]).length === 0)

  const exausto = { ...heroi('Bard'), resistenciaAtual: 2, fadiga: 5 }
  const dele = alertasDaCompanhia([exausto])
  conferir('herói Exausto gera alerta', dele.some((a) => a.texto.includes('Exausto')))
  conferir('e o alerta diz o efeito na jogada', dele.some((a) => a.texto.includes('1, 2 ou 3')))

  const arrasado = { ...heroi('Frodo'), esperancaAtual: 3, sombra: 3 }
  const seus = alertasDaCompanhia([arrasado])
  conferir('herói Arrasado gera alerta', seus.some((a) => a.texto.includes('Arrasado')))
  conferir('marcado como perigo', seus.find((a) => a.texto.includes('Arrasado'))!.urgencia === 'perigo')
  conferir(
    'e quem já está Arrasado não recebe também o aviso de estar perto',
    !seus.some((a) => a.texto.includes('A um ponto')),
  )

  const naBeira = { ...heroi('Sam'), esperancaAtual: 4, sombra: 3 }
  conferir(
    'a um ponto de Sombra do limite, o painel avisa antes',
    alertasDaCompanhia([naBeira]).some((a) => a.texto.includes('A um ponto')),
  )

  const ferido = { ...heroi('Gimli'), ferido: true }
  conferir('herói Ferido gera alerta de perigo', alertasDaCompanhia([ferido])[0].urgencia === 'perigo')
}

console.log('\nConteúdo do fluxo (Prólogo p. 12-13, Cap. 2 p. 16, Cap. 5 p. 92-93)')
{
  const ciclo = historiador.cicloDeJogo
  conferir('o ciclo tem as duas fases', ciclo.fases.length === 2)
  conferir(
    'na ordem Aventura, Sociedade',
    ciclo.fases.map((f) => f.id).join(',') === 'aventura,sociedade',
  )
  conferir(
    'a Fase de Aventura dura de 2 a 3 sessões',
    ciclo.fases[0].duracao.includes('2 a 3'),
  )
  conferir(
    'e traz as três etapas da sessão',
    ciclo.fases[0].etapas.map((e) => e.nome).join(',') === 'Introdução,Cenas,Fim da sessão',
  )
  conferir('todas as etapas explicam o que fazer', ciclo.fases.every((f) => f.etapas.every((e) => e.texto.length > 40)))
  conferir('o ciclo explica como as fases se ligam', ciclo.elo.length > 60)

  const cena = historiador.conduzirUmaCena
  conferir('conduzir uma cena tem os 3 passos do livro', cena.passos.length === 3)
  conferir('o último passo é o julgamento do Historiador', cena.passos[2].includes('jogada de dados'))

  const dados = historiador.quandoJogarOsDados
  conferir('há 3 categorias de jogada', dados.categorias.length === 3)
  conferir(
    'e são Perigo, Conhecimento e Manipulação',
    dados.categorias.map((c) => c.nome).join(',') === 'Perigo,Conhecimento,Manipulação',
  )
  conferir(
    'cada uma diz quando jogar e quando não jogar',
    dados.categorias.every((c) => c.jogue.length > 10 && c.naoJogue.length > 10),
  )
  conferir('a regra lembra que sucesso sem dúvida é automático', dados.regra.includes('automático'))

  const tipos = historiador.tiposDeCena
  conferir('há 4 tipos de cena', tipos.length === 4)
  conferir(
    'a cena comum não aponta para subsistema nenhum',
    tipos.find((t) => t.id === 'livre')!.aba === null,
  )
  conferir(
    'as outras três apontam para as abas certas',
    ['combate', 'jornada', 'conselho'].every((id) => tipos.find((t) => t.id === id)!.aba === id),
  )
  conferir(
    'todos dizem quando usar, como resolver e o que a aba oferece',
    tipos.every((t) => t.quando.length > 30 && t.resolucao.length > 30 && t.ferramenta.length > 30),
  )

  conferir('o roteiro da primeira sessão tem ao menos 5 passos', historiador.primeiraSessao.length >= 5)
  conferir(
    'e lembra de declarar o Nível de Risco',
    historiador.primeiraSessao.some((p) => p.includes('Nível de Risco')),
  )

  // Os ids de cena precisam bater com os que o painel produz.
  const idsDoPainel = ['combate', 'jornada', 'conselho', 'livre']
  conferir(
    'os tipos de cena do catálogo casam com os ids do painel',
    tipos.every((t) => idsDoPainel.includes(t.id)),
    tipos.map((t) => t.id).join(','),
  )
}

console.log(falhas === 0 ? '\nO painel do Historiador confere.\n' : `\n${falhas} verificação(ões) falharam.\n`)
process.exit(falhas === 0 ? 0 : 1)
