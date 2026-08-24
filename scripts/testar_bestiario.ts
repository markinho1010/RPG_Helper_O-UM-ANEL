/**
 * Verificacao do bestiario.
 * Rode com:  npm run testar-bestiario
 *
 * Duas coisas aqui. Primeiro o catalogo: os grupos saem dos titulos do
 * Capitulo 8 por scripts/agrupar_adversarios.py, e este teste confere que o
 * resultado bate com o Sumario do livro — se o script errar a leitura das
 * colunas, a contagem denuncia. Depois a regra de por criaturas em campo, que
 * o Bestiario e o Combate agora compartilham.
 */
import bestiario from '../src/catalogo/adversarios.json'
import { porEmCampo } from '../src/nucleo/combate.ts'
import type { Adversario, Combatente } from '../src/nucleo/tipos.ts'

let falhas = 0

function conferir(nome: string, condicao: boolean, detalhe = '') {
  if (condicao) {
    console.log(`  ok    ${nome}`)
  } else {
    falhas++
    console.log(`  FALHA ${nome} ${detalhe}`)
  }
}

const ADVERSARIOS = bestiario.adversarios as unknown as Adversario[]
const doGrupo = (g: string) => ADVERSARIOS.filter((a) => a.grupo === g)
const doSub = (s: string) => ADVERSARIOS.filter((a) => a.subgrupo === s)

console.log('\nCatálogo de adversários')
{
  conferir('há 24 adversários', ADVERSARIOS.length === 24, String(ADVERSARIOS.length))
  conferir('todos têm id único', new Set(ADVERSARIOS.map((a) => a.id)).size === 24)
  conferir('todos têm grupo e subgrupo', ADVERSARIOS.every((a) => !!a.grupo && !!a.subgrupo))
  conferir(
    'todos têm Resistência e Poder positivos',
    ADVERSARIOS.every((a) => a.resistencia > 0 && a.poder > 0),
  )
  conferir('todos têm ao menos um ataque', ADVERSARIOS.every((a) => a.ataques.length > 0))
  conferir(
    'e dois traços, como o formato de apresentação do livro',
    ADVERSARIOS.every((a) => a.caracteristicas.length >= 2),
  )
}

console.log('\nSeções do Capítulo 8 (Sumário, p. 146-157)')
{
  const grupos = ADVERSARIOS.reduce<string[]>(
    (l, a) => (l.includes(a.grupo) ? l : [...l, a.grupo]),
    [],
  )
  conferir(
    'os grupos saem na ordem do livro, com os nomeados por último',
    grupos.join(' · ') ===
      'Homens Malignos · Orcs · Trolls · Mortos-Vivos · Lobos dos Ermos · Adversários Nomeados',
    grupos.join(' · '),
  )

  // As contagens vem do Sumario: se o script errar a leitura das colunas, uma
  // criatura cai na secao vizinha e um destes numeros muda.
  conferir('Homens Malignos tem 5', doGrupo('Homens Malignos').length === 5)
  conferir('Orcs tem 6', doGrupo('Orcs').length === 6)
  conferir('Trolls tem 4', doGrupo('Trolls').length === 4)
  conferir('Mortos-Vivos tem 3', doGrupo('Mortos-Vivos').length === 3)
  conferir('Lobos dos Ermos tem 3', doGrupo('Lobos dos Ermos').length === 3)
  conferir('Adversários Nomeados tem 3', doGrupo('Adversários Nomeados').length === 3)

  conferir(
    'Sulistas Hostis e Rufiões dividem os Homens Malignos',
    doSub('Sulistas Hostis').length === 2 && doSub('Rufiões').length === 3,
  )
  conferir(
    'Grandes Orcs e Orcs do Norte dividem os Orcs',
    doSub('Grandes Orcs').length === 2 && doSub('Orcs do Norte').length === 4,
  )
  conferir(
    'Trolls das Cavernas e Trolls de Pedra dividem os Trolls',
    doSub('Trolls das Cavernas').length === 2 && doSub('Trolls de Pedra').length === 2,
  )
  conferir(
    'Aparições e Espectros dividem os Mortos-Vivos',
    doSub('Aparições').length === 1 && doSub('Espectros').length === 2,
  )
  conferir(
    'Wargs e Lobisomens dividem os Lobos dos Ermos',
    doSub('Wargs').length === 2 && doSub('Lobisomens').length === 1,
  )

  conferir(
    'todo subgrupo pertence a um só grupo',
    [...new Set(ADVERSARIOS.map((a) => a.subgrupo))].every(
      (s) => new Set(doSub(s).map((a) => a.grupo)).size === 1,
    ),
  )

  // Os nomeados nao sao do bestiario: vem do Capitulo 9, ligados a lugares.
  const nomeados = doGrupo('Adversários Nomeados').map((a) => a.nome).sort()
  conferir(
    'os nomeados são o Rei das Aparições, Búrzgul e Cinzas',
    nomeados.join(', ') === 'Búrzgul, Cinzas, O Rei Das Aparições',
    nomeados.join(', '),
  )
  conferir(
    'e todos apontam para o Capítulo 9',
    doGrupo('Adversários Nomeados').every((a) => a.subgrupo.includes('Capítulo 9')),
  )
}

console.log('\nHabilidades Mortais')
{
  const comTexto = ADVERSARIOS.filter((a) => a.habilidades[0]?.texto)
  const semTexto = ADVERSARIOS.filter((a) => !a.habilidades[0]?.texto)
  const paraRevisar = ADVERSARIOS.filter((a) => a.revisar)
  conferir('23 das 24 têm texto de habilidade', comTexto.length === 23, String(comTexto.length))
  conferir(
    'a única sem nenhuma é o Guarda Orc',
    semTexto.length === 1 && semTexto[0].nome === 'Guarda Orc',
    semTexto.map((a) => a.nome).join(', '),
  )
  // O livro escreve "HABILIDADES MORTAIS: —" para ele. Isso e um achado, nao
  // uma falha de leitura, entao a lista fica vazia e ele nao pede revisao — e
  // assim a tela sabe dizer "sem Habilidades Mortais" em vez de "nao recuperadas".
  conferir('e ele fica com a lista vazia, não com o travessão como texto', semTexto[0].habilidades.length === 0)
  conferir('e não é marcado para revisão', !semTexto[0].revisar)
  conferir(
    'nenhuma habilidade guardada é só pontuação',
    comTexto.every((a) => a.habilidades[0].texto.replace(/[\s.—–-]/g, '').length > 20),
  )
  conferir('só 2 continuam marcadas para revisão', paraRevisar.length === 2, String(paraRevisar.length))
  conferir(
    'e são a Aparição Tumular e o Espectro Mortal',
    paraRevisar.map((a) => a.nome).sort().join(', ') === 'Aparição Tumular, Espectro Mortal',
    paraRevisar.map((a) => a.nome).join(', '),
  )
  conferir(
    'nenhuma habilidade confiável passa de 900 caracteres',
    comTexto.filter((a) => !a.revisar).every((a) => a.habilidades[0].texto.length <= 900),
  )
  conferir(
    'e nenhuma ficou com hifenização de quebra de linha',
    comTexto.every((a) => !/[a-záéíóúâêôãõç]- [a-záéíóúâêôãõç]/.test(a.habilidades[0].texto)),
  )
}

console.log('\nPôr criaturas em campo')
{
  const orc = ADVERSARIOS.find((a) => a.nome === 'Soldado Orc')!
  const troll = ADVERSARIOS.find((a) => a.nome === 'Grande Troll Das Cavernas')!

  const um = porEmCampo(orc, 1, [])
  conferir('uma só criatura entra sem número no nome', um[0].nome === 'Soldado Orc')
  conferir('com a Resistência cheia da ficha', um[0].resistenciaAtual === orc.resistencia)
  conferir('e o Ódio cheio', um[0].vontadeAtual === orc.vontade)
  conferir('em pé e sem ninguém engajado', !um[0].abatido && um[0].engajadoCom.length === 0)

  const tres = porEmCampo(orc, 3, [])
  conferir('três entram numeradas', tres.map((c) => c.nome).join(', ') === 'Soldado Orc 1, Soldado Orc 2, Soldado Orc 3')
  conferir('com ids diferentes', new Set(tres.map((c) => c.id)).size === 3)

  // A numeracao continua de onde parou, senao nascem dois "Soldado Orc 1".
  const maisDois = porEmCampo(orc, 2, tres)
  conferir(
    'a numeração continua a partir dos que já estão em campo',
    maisDois.map((c) => c.nome).join(', ') === 'Soldado Orc 4, Soldado Orc 5',
    maisDois.map((c) => c.nome).join(', '),
  )
  conferir(
    'e nenhum nome se repete no campo inteiro',
    new Set([...tres, ...maisDois].map((c) => c.nome)).size === 5,
  )

  // Uma criatura sozinha ganha numero se ja houver outra igual em campo.
  const sozinhaDepois = porEmCampo(orc, 1, tres)
  conferir('a quarta sozinha ainda ganha número', sozinhaDepois[0].nome === 'Soldado Orc 4')

  // Criaturas de especies diferentes nao interferem na contagem uma da outra.
  const outraEspecie = porEmCampo(troll, 1, tres)
  conferir(
    'outra criatura não herda a numeração da primeira',
    outraEspecie[0].nome === 'Grande Troll Das Cavernas',
  )

  const abatidos: Combatente[] = tres.map((c) => ({ ...c, abatido: true }))
  conferir(
    'os abatidos ainda contam na numeração, para não reaproveitar nome',
    porEmCampo(orc, 1, abatidos)[0].nome === 'Soldado Orc 4',
  )

  conferir('quantidade zero ainda põe uma em campo', porEmCampo(orc, 0, []).length === 1)
}

console.log(falhas === 0 ? '\nO bestiário confere.\n' : `\n${falhas} verificação(ões) falharam.\n`)
process.exit(falhas === 0 ? 0 : 1)
