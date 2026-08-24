/**
 * Verificacao dos Conselhos (p. 104-108) e das Fases de Sociedade (p. 117-123).
 * Rode com:  npm run testar-sociedade
 */
import {
  COMPROMISSOS,
  bonusYule,
  compromissosDisponiveis,
  custoDoNivel,
  custoParaSubir,
  desfechoDoConselho,
  esperancaRecuperada,
  limiteCompromissos,
  limiteDeTempo,
  modificadorDaAtitude,
  podeSubir,
  sombraRemovida,
  sucessosDaJogada,
  situacaoDoConselho,
  CUSTO_CURAR_CICATRIZES,
  compromissosPorHeroi,
  curarCicatriz,
  nivelDeSociedade,
  podeCurarCicatrizes,
  compraDeHeroico,
  compraDePericia,
  compraDeProficiencia,
  comprarHeroico,
  comprarPericia,
  comprarProficiencia,
  comprasFeitas,
  liberarCompras,
} from '../src/nucleo/sociedade.ts'
import { criarPersonagem } from '../src/nucleo/personagem.ts'
import type { EstadoConselho, Personagem } from '../src/nucleo/tipos.ts'
import catalogoOpcoes from '../src/catalogo/opcoes.json'
import type { Jogada } from '../src/nucleo/dados.ts'

let falhas = 0

function conferir(nome: string, condicao: boolean, detalhe = '') {
  if (condicao) {
    console.log(`  ok    ${nome}`)
  } else {
    falhas++
    console.log(`  FALHA ${nome} ${detalhe}`)
  }
}

const heroi = (mudancas: Partial<Personagem> = {}, cultura = 'bardeses'): Personagem => ({
  ...criarPersonagem(cultura, 'Teste'),
  ...mudancas,
})

/** Jogada minima o bastante para o que estas regras consultam. */
const jogada = (sucesso: boolean, icones = 0) => ({ sucesso, icones }) as Jogada

const conselho = (mudancas: Partial<EstadoConselho> = {}): EstadoConselho => ({
  ativo: true,
  objetivo: '',
  resistencia: 6,
  atitude: 'aberto',
  portaVoz: '',
  introducaoFeita: true,
  introducaoSucesso: true,
  limiteTempo: 6,
  tentativasUsadas: 0,
  sucessos: 0,
  registro: [],
  ...mudancas,
})

console.log('\nAtitude do público (p. 106)')
{
  conferir('Relutante: perde 1d', modificadorDaAtitude('relutante') === -1)
  conferir('Aberto: sem modificador', modificadorDaAtitude('aberto') === 0)
  conferir('Amigável: ganha 1d', modificadorDaAtitude('amigavel') === 1)
}

console.log('\nIntrodução define o limite de tempo (p. 106)')
{
  conferir('sucesso sem ícones: limite = Resistência', limiteDeTempo(6, jogada(true, 0)) === 6)
  conferir('sucesso com 2 ícones: limite = Resistência + 2', limiteDeTempo(6, jogada(true, 2)) === 8)
  conferir('fracasso: limite = Resistência', limiteDeTempo(9, jogada(false, 0)) === 9)
  conferir('fracasso com ícones não soma', limiteDeTempo(3, jogada(false, 3)) === 3)
}

console.log('\nSucessos acumulados (p. 106)')
{
  conferir('fracasso não soma nada', sucessosDaJogada(jogada(false, 2)) === 0)
  conferir('sucesso simples vale 1', sucessosDaJogada(jogada(true, 0)) === 1)
  conferir('cada ícone vale um sucesso a mais', sucessosDaJogada(jogada(true, 2)) === 3)
}

console.log('\nDesfecho do Conselho (p. 108)')
{
  conferir(
    'sem Introdução ainda não há desfecho',
    desfechoDoConselho(conselho({ introducaoFeita: false })) === null,
  )
  conferir(
    'com tentativas sobrando e Resistência não alcançada, segue em aberto',
    desfechoDoConselho(conselho({ sucessos: 3, tentativasUsadas: 2 })) === null,
  )
  conferir(
    'alcançar a Resistência é Sucesso, mesmo antes do prazo',
    desfechoDoConselho(conselho({ sucessos: 6, tentativasUsadas: 2 })) === 'sucesso',
  )
  conferir(
    'exceder a Resistência também é Sucesso',
    desfechoDoConselho(conselho({ sucessos: 8, tentativasUsadas: 6 })) === 'sucesso',
  )
  conferir(
    'prazo esgotado com alguns sucessos: Fracasso ou sucesso com problemas',
    desfechoDoConselho(conselho({ sucessos: 4, tentativasUsadas: 6 })) === 'problemas',
  )
  conferir(
    'prazo esgotado sem nenhum sucesso: Desastre',
    desfechoDoConselho(conselho({ sucessos: 0, tentativasUsadas: 6 })) === 'desastre',
  )
  conferir(
    'sucessos parciais após falha na Introdução: Desastre',
    desfechoDoConselho(
      conselho({ sucessos: 4, tentativasUsadas: 6, introducaoSucesso: false }),
    ) === 'desastre',
  )
  conferir(
    'falha na Introdução não impede o Sucesso se a Resistência for alcançada',
    desfechoDoConselho(
      conselho({ sucessos: 6, tentativasUsadas: 6, introducaoSucesso: false }),
    ) === 'sucesso',
  )
}

console.log('\nTabela de custos de experiência (p. 119)')
{
  const esperado: [number, number][] = [
    [1, 4],
    [2, 8],
    [3, 12],
    [4, 20],
    [5, 26],
    [6, 30],
  ]
  for (const [nivel, custo] of esperado) {
    conferir(`nível ${nivel} custa ${custo}`, custoDoNivel(nivel) === custo, `obtido ${custoDoNivel(nivel)}`)
  }
  conferir('subir de 3 para 4 custa 20', custoParaSubir(3) === 20)
  conferir('não há nível acima de 6', custoParaSubir(6) === null)
  conferir('com 20 pontos dá para sair do 3', podeSubir(3, 20))
  conferir('com 19 pontos não dá', !podeSubir(3, 19))
  conferir('no nível 6 não dá para subir com pontos nenhum', !podeSubir(6, 999))
}

console.log('\nRecuperação Espiritual (p. 119)')
{
  // Bardes com CORACAO 7, Esperanca maxima 15.
  const b = heroi({ esperancaAtual: 2 })
  b.atributos.coracao = 7
  b.esperancaMaxima = 15
  conferir('fase comum recupera o valor de CORAÇÃO', esperancaRecuperada(b, false) === 7)
  conferir('o Yule recupera tudo o que falta', esperancaRecuperada(b, true) === 13)
  conferir('quem está cheio não recupera nada', esperancaRecuperada({ ...b, esperancaAtual: 15 }, true) === 0)
  conferir(
    'a recuperação nunca ultrapassa o máximo',
    esperancaRecuperada({ ...b, esperancaAtual: 12 }, false) === 3,
  )

  // Fidelidade dos Dunedain: metade do CORACAO, arredondando para cima (p. 43).
  const patrulheiro = heroi({ esperancaAtual: 1 }, 'patrulheiros')
  patrulheiro.atributos.coracao = 5
  patrulheiro.esperancaMaxima = 11
  conferir(
    'Patrulheiros recuperam metade do CORAÇÃO, arredondando para cima',
    esperancaRecuperada(patrulheiro, false) === 3,
    `obtido ${esperancaRecuperada(patrulheiro, false)}`,
  )
}

console.log('\nRemoção de Sombra (p. 119 e 36)')
{
  const h = heroi({ sombra: 5 })
  conferir('remove o que o Historiador liberou', sombraRemovida(h, 2) === 2)
  conferir('nunca remove mais Sombra do que existe', sombraRemovida({ ...h, sombra: 1 }, 3) === 1)
  conferir('nada liberado, nada removido', sombraRemovida(h, 0) === 0)

  // A Longa Derrota: elfos removem no maximo 1 ponto (p. 36).
  const elfo = heroi({ sombra: 5 }, 'elfos')
  conferir('Elfos de Lindon removem no máximo 1', sombraRemovida(elfo, 3) === 1)
  conferir('e 0 continua sendo 0 para os elfos', sombraRemovida(elfo, 0) === 0)
}

console.log('\nBônus de Yule (p. 120)')
{
  const h = heroi()
  h.atributos.astucia = 4
  conferir('ganha pontos de Perícia iguais à ASTÚCIA', bonusYule(h) === 4)
}

console.log('\nCompromissos (p. 121)')
{
  const semChamado = [heroi(), heroi()]
  const comuns = compromissosDisponiveis(semChamado, false)
  conferir('fase comum esconde os compromissos de Yule', comuns.every((c) => !c.yule))
  conferir(
    'o Yule mostra todos',
    compromissosDisponiveis(semChamado, true).length === COMPROMISSOS.length,
  )

  const campeao = heroi({ chamado: 'campeao' })
  const comCampeao = compromissosDisponiveis([campeao], false)
  conferir(
    'o Campeão libera Compor uma Música como extra',
    comCampeao.find((c) => c.id === 'compor-uma-musica')!.extraLiberado,
  )
  conferir(
    'sem o Chamado, o compromisso aparece mas não como extra',
    !comuns.find((c) => c.id === 'compor-uma-musica')!.extraLiberado,
  )

  conferir(
    'fase comum sem Chamados: 1 compromisso',
    limiteCompromissos(semChamado, false).total === 1,
  )
  conferir(
    'fase comum com um Chamado que libera extra: 2',
    limiteCompromissos([campeao], false).total === 2,
  )
  conferir(
    'Yule com 3 heróis sem Chamados: 3',
    limiteCompromissos([heroi(), heroi(), heroi()], true).total === 3,
  )
  conferir(
    'Yule com 3 heróis e um extra liberado: 4',
    limiteCompromissos([campeao, heroi(), heroi()], true).total === 4,
  )

  // Cada Chamado do livro libera exatamente um compromisso extra.
  const chamadosComExtra = COMPROMISSOS.filter((c) => c.chamadoExtra).map((c) => c.chamadoExtra)
  conferir(
    'os 6 Chamados liberam 6 compromissos extras distintos',
    new Set(chamadosComExtra).size === 6,
    `obtido ${new Set(chamadosComExtra).size}`,
  )
}


console.log('\nCompra de níveis: só sobe quem pode pagar (p. 119)')
{
  const h = heroi()
  h.pericias.historia = { nivel: 3, favorecida: false }
  h.experiencia = { ...h.experiencia, pontosPericia: 20, pontosAventura: 12 }

  const c = compraDePericia(h, 'historia')
  conferir('mostra o custo do próximo nível', c.custo === 20, `obtido ${c.custo}`)
  conferir('com pontos exatos, pode comprar', c.pode)

  const pobre = { ...h, experiencia: { ...h.experiencia, pontosPericia: 19 } }
  const cp = compraDePericia(pobre, 'historia')
  conferir('com 1 ponto a menos, não pode', !cp.pode)
  conferir('e diz quantos faltam', (cp.motivo ?? '').includes('Faltam 1'), cp.motivo ?? '')

  const depois = comprarPericia(h, 'historia')
  conferir('comprar sobe o nível', depois.pericias.historia.nivel === 4)
  conferir('e desconta os pontos', depois.experiencia.pontosPericia === 0)
  conferir('e registra a compra da fase', depois.comprasDaFase.pericias.includes('historia'))

  conferir(
    'não dá para subir a mesma perícia duas vezes na fase',
    !compraDePericia(depois, 'historia').pode,
  )
  conferir(
    'comprar de novo não muda nada',
    comprarPericia(depois, 'historia').pericias.historia.nivel === 4,
  )
  conferir(
    'outra perícia continua liberada',
    compraDePericia(
      { ...depois, experiencia: { ...depois.experiencia, pontosPericia: 30 } },
      'enigma',
    ).pode,
  )

  const guerreiro = heroi()
  guerreiro.proficiencias.espadas = { nivel: 1, favorecida: false }
  guerreiro.experiencia = { ...guerreiro.experiencia, pontosAventura: 8, pontosPericia: 0 }
  conferir('proficiência usa Pontos de Aventura', compraDeProficiencia(guerreiro, 'espadas').pode)
  const g2 = comprarProficiencia(guerreiro, 'espadas')
  conferir('sobe a proficiência', g2.proficiencias.espadas.nivel === 2)
  conferir('descontando de Aventura', g2.experiencia.pontosAventura === 0)
  conferir('sem tocar nos Pontos de Perícia', g2.experiencia.pontosPericia === 0)

  const mestre = heroi()
  mestre.pericias.enigma = { nivel: 6, favorecida: false }
  mestre.experiencia = { ...mestre.experiencia, pontosPericia: 99 }
  conferir('no nível 6 não há o que comprar', !compraDePericia(mestre, 'enigma').pode)
  conferir('e o custo é nulo', compraDePericia(mestre, 'enigma').custo === null)
}

console.log('\nVALOR e SABEDORIA: um ou outro por fase (p. 119)')
{
  const h = heroi()
  h.experiencia = { ...h.experiencia, pontosAventura: 40 }

  conferir(
    'no início dá para subir os dois',
    compraDeHeroico(h, 'valor').pode && compraDeHeroico(h, 'sabedoria').pode,
  )

  const comValor = comprarHeroico(h, 'valor')
  conferir('subir VALOR funciona', comValor.valor === 2)
  conferir('descontando 8, o custo do nível 2', comValor.experiencia.pontosAventura === 32)
  conferir('registra qual dos dois foi', comValor.comprasDaFase.heroico === 'valor')
  conferir('SABEDORIA fica bloqueada na mesma fase', !compraDeHeroico(comValor, 'sabedoria').pode)
  conferir(
    'e o motivo explica a regra',
    (compraDeHeroico(comValor, 'sabedoria').motivo ?? '').includes('dos dois'),
  )
  conferir('VALOR também não sobe de novo', !compraDeHeroico(comValor, 'valor').pode)
  conferir('tentar mesmo assim não muda nada', comprarHeroico(comValor, 'sabedoria').sabedoria === 1)

  const liberado = liberarCompras(comValor)
  conferir('uma fase nova libera tudo de novo', compraDeHeroico(liberado, 'sabedoria').pode)
  conferir('e zera o registro', comprasFeitas(liberado) === 0)
  conferir('sem devolver os pontos já gastos', liberado.experiencia.pontosAventura === 32)
}

console.log('\nRegistro de compras da fase')
{
  let h = heroi()
  h.experiencia = { ...h.experiencia, pontosPericia: 40, pontosAventura: 40 }
  conferir('começa sem compras', comprasFeitas(h) === 0)
  h = comprarPericia(h, 'enigma')
  h = comprarProficiencia(h, 'arcos')
  h = comprarHeroico(h, 'sabedoria')
  conferir('conta perícia, proficiência e heroico', comprasFeitas(h) === 3, `obtido ${comprasFeitas(h)}`)
}


console.log('\nLeitura de como o Conselho está indo')
{
  const s = (mud: Partial<EstadoConselho>) => situacaoDoConselho(conselho(mud))

  conferir('alcançar a Resistência é reconhecido', s({ sucessos: 6 }).tom === 'alcancado')
  conferir(
    'antes da Introdução, o prazo ainda é desconhecido',
    s({ introducaoFeita: false, sucessos: 1 }).texto.includes('ainda vai definir'),
  )

  // Folga: faltam bem menos sucessos do que tentativas.
  const folgado = s({ sucessos: 4, tentativasUsadas: 0, limiteTempo: 8 })
  conferir('com folga, o tom é tranquilo', folgado.tom === 'tranquilo', folgado.texto)
  conferir('e conta quantos faltam', folgado.faltam === 2 && folgado.restam === 8)

  // Apertado: da para chegar, mas sem sobra.
  const apertado = s({ sucessos: 4, tentativasUsadas: 6, limiteTempo: 8 })
  conferir('faltando 2 com 2 tentativas, está apertado', apertado.tom === 'apertado', apertado.texto)
  conferir('e sugere gastar Esperança', apertado.texto.includes('Esperança'))

  // Critico: sucessos simples nao bastam mais.
  const critico = s({ sucessos: 2, tentativasUsadas: 6, limiteTempo: 8 })
  conferir('faltando 4 com 2 tentativas, é crítico', critico.tom === 'critico', critico.texto)
  conferir(
    'e explica que só ícones salvam',
    critico.texto.includes('ícones'),
  )

  conferir('sem tentativas restando, é crítico', s({ sucessos: 1, tentativasUsadas: 8, limiteTempo: 8 }).tom === 'critico')
  conferir('faltam nunca fica negativo', s({ sucessos: 99 }).faltam === 0)
  conferir('restam nunca fica negativo', s({ tentativasUsadas: 99, limiteTempo: 8 }).restam === 0)
}


console.log('\nNível de Sociedade da Companhia (p. 25, 40 e 52)')
{
  const patronos = catalogoOpcoes.patronos
  const semPatrono = [heroi(), heroi(), heroi()]
  const base = nivelDeSociedade(semPatrono, patronos)
  conferir('sem Patrono, vale o número de heróis', base.total === 3, `obtido ${base.total}`)
  conferir('e a conta é decomposta', base.parcelas.length === 1)

  // Gandalf da +2.
  const comGandalf = semPatrono.map((p) => ({ ...p, patrono: 'gandalf' }))
  const g = nivelDeSociedade(comGandalf, patronos)
  conferir('Gandalf soma +2: 3 + 2 = 5', g.total === 5, `obtido ${g.total}`)
  conferir('e a parcela do Patrono aparece', g.parcelas.some((x) => x.rotulo.includes('Patrono')))

  // Gilraen nao da Sociedade nenhuma.
  const comGilraen = semPatrono.map((p) => ({ ...p, patrono: 'gilraen' }))
  conferir('Gilraen não soma nada', nivelDeSociedade(comGilraen, patronos).total === 3)
  conferir(
    'e nem cria parcela vazia',
    !nivelDeSociedade(comGilraen, patronos).parcelas.some((x) => x.rotulo.includes('Patrono')),
  )

  // Sangue de Bri: 1 por homem de Bri.
  const comBri = [heroi({}, 'bree'), heroi({}, 'bree'), heroi({}, 'bardeses')]
  const b = nivelDeSociedade(comBri, patronos)
  conferir('Sangue de Bri soma 1 por homem de Bri: 3 + 2 = 5', b.total === 5, `obtido ${b.total}`)

  // Fortalecer a Sociedade soma na fase.
  conferir('o Compromisso soma +1', nivelDeSociedade(semPatrono, patronos, 1).total === 4)

  // Tudo junto.
  const tudo = [
    { ...heroi({}, 'bree'), patrono: 'bilbo' },
    { ...heroi({}, 'bree'), patrono: 'bilbo' },
    { ...heroi({}, 'anoes'), patrono: 'bilbo' },
  ]
  // 3 herois + 2 de Bilbo + 2 de Bri + 1 do compromisso = 8
  conferir('todas as parcelas somam: 3 + 2 + 2 + 1 = 8', nivelDeSociedade(tudo, patronos, 1).total === 8, `obtido ${nivelDeSociedade(tudo, patronos, 1).total}`)
  conferir('sem heróis, o nível é zero', nivelDeSociedade([], patronos).total === 0)
}

console.log('\nCurar Cicatrizes (p. 122)')
{
  const custo = CUSTO_CURAR_CICATRIZES
  conferir('o Compromisso custa 5 Pontos de Aventura', custo === 5)

  const semCicatriz = heroi({ cicatrizesSombra: 0 })
  semCicatriz.experiencia = { ...semCicatriz.experiencia, pontosAventura: 20 }
  conferir('sem Cicatriz não há o que curar', !podeCurarCicatrizes(semCicatriz).pode)
  conferir('e o motivo explica', (podeCurarCicatrizes(semCicatriz).motivo ?? '').includes('Cicatriz'))

  const pobre = heroi({ cicatrizesSombra: 2 })
  pobre.experiencia = { ...pobre.experiencia, pontosAventura: 3 }
  conferir('sem os pontos, não pode', !podeCurarCicatrizes(pobre).pode)
  conferir('e diz quantos faltam', (podeCurarCicatrizes(pobre).motivo ?? '').includes('Faltam 2'))

  const pronto = heroi({ cicatrizesSombra: 2 })
  pronto.experiencia = { ...pronto.experiencia, pontosAventura: 7 }
  conferir('com Cicatriz e pontos, pode', podeCurarCicatrizes(pronto).pode)

  const depois = curarCicatriz(pronto)
  conferir('remove exatamente 1 Cicatriz', depois.cicatrizesSombra === 1)
  conferir('e desconta os 5 pontos', depois.experiencia.pontosAventura === 2)
  conferir('curar de novo agora é bloqueado', !podeCurarCicatrizes(depois).pode)
  conferir('tentar mesmo assim não muda nada', curarCicatriz(pobre).cicatrizesSombra === 2)
}

console.log('\nDe quem é cada Compromisso')
{
  const mapa = compromissosPorHeroi([
    { id: 'curar-cicatrizes', heroi: 'a' },
    { id: 'juntar-rumores', heroi: 'b' },
    { id: 'recontar-uma-historia', heroi: 'a' },
    { id: 'fortalecer-a-sociedade', heroi: '' },
  ])
  conferir('agrupa por herói', mapa.get('a')?.length === 2 && mapa.get('b')?.length === 1)
  conferir('o compromisso do grupo não tem dono', !mapa.has(''))
  conferir('sem compromissos, o mapa é vazio', compromissosPorHeroi([]).size === 0)
}

console.log(falhas === 0 ? '\nTodas as regras de Conselho e Sociedade conferem.\n' : `\n${falhas} verificação(ões) falharam.\n`)
process.exit(falhas === 0 ? 0 : 1)
