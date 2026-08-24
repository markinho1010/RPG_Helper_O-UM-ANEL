# O Um Anel — Auxiliar de Mesa

Duas aplicações para mesas de **O Um Anel 2ª edição**, no mesmo repositório:

| | | |
|---|---|---|
| **Ficha do Jogador** | `jogador.html` | Criação de personagem e ficha em jogo. **Não usa servidor:** a ficha fica no navegador, e chega ao Historiador por um arquivo exportado. |
| **Historiador** | `historiador.html` | Companhia, Combate, Jornada, Conselho, Sociedade, Bestiário e Referência. Usa o servidor, que guarda a sessão entre um encontro e outro. |

Elas não se falam. A ponte é um arquivo `.json` — ver **A troca de fichas**, abaixo.

A versão aparece no canto do cabeçalho das duas, para dar para conferir qual build está
instalado. O que mudou em cada uma está em [CHANGELOG.md](CHANGELOG.md).

## Levar para a mesa

```bash
npm install     # só na primeira vez
npm run mesa
```

O terminal imprime os endereços. Você abre o **Historiador**; os jogadores abrem a **Ficha
do Jogador**, seja pelo endereço da rede local, seja no computador deles — ela não depende
desta máquina nem de estar conectada a nada.

Para desenvolver (recarga automática):

```bash
npm run dev     # Vite na 5173 + servidor na 8787
```

O `npm run build` esvazia o `dist/` antes, por `scripts/limpar_dist.mjs`. Não é zelo
excessivo: nem o `emptyOutDir` do Vite nem o `fs.rmSync` do Node davam conta nesta pasta —
os dois retornavam sucesso e os arquivos continuavam lá. O dist ia acumulando assets de
builds antigos até aparecerem dentro dos instaladores. O script apaga, **confere se sumiu**,
e cai para o comando do sistema quando não sumiu.

## A troca de fichas

O jogador clica em **exportar** e o navegador salva um `.json`. O Historiador abre em
**Companhia → Importar fichas** e o herói entra na mesa.

Antes de gravar qualquer coisa, o Historiador vê o que vai acontecer com cada herói:

```
+  Hanar, filho de Hanar    entra novo na Companhia
↻  Loki                     substitui a ficha atual de Loki
=  Bard                     igual ao que já está na mesa
```

A comparação é por `id`, não por nome: reexportar depois de uma sessão **substitui** a
ficha, e dois heróis de mesmo nome continuam sendo dois. As idênticas nem são regravadas.

O arquivo é aberto no meio da sessão, às vezes o arquivo errado, às vezes uma ficha de
meses atrás — então a leitura se defende. JSON inválido, arquivo de outro programa, versão
futura do formato e lixo no meio de fichas boas viram uma frase clara na tela, nunca uma
tela branca. Uma ficha solta, sem envelope, também é aceita: quem copiou do `mesa.json` ou
editou o JSON à mão não devia esbarrar num erro de formato com o conteúdo claramente certo.

Fichas antigas passam pela migração ao entrar — a mesma que o servidor aplica no
`mesa.json` e que o app do jogador aplica ao abrir. As três leituras usam
`src/nucleo/migracoes.ts`, para uma ficha válida de um lado nunca abrir quebrada do outro.

### A volta

O Historiador não fica com uma cópia só de leitura. Em **Companhia**, cada cartão tem
**abrir ficha**: a ficha inteira do jogador — os três modos, a validação de experiência, as
jogadas — em largura total, editável ali mesmo. É o mesmo componente da tela do jogador,
recebendo de fora qual herói mostrar, e não uma segunda implementação.

No fim da sessão, **Devolver as fichas** exporta a Companhia inteira, ou você usa
**exportar** no cartão de cada herói para mandar um arquivo por jogador. Cada um abre em
**Abrir uma ficha salva** e a ficha dele é substituída pela versão em dia.

O `id` é o que faz isso funcionar: ele atravessa as duas viagens, então a ficha substitui em
vez de duplicar, por mais vezes que o ciclo se repita.

**O que a separação custa:** o Historiador não vê Fadiga, Sombra e condições mudarem ao
vivo, e as rolagens dos jogadores não caem no registro compartilhado. O que ele tem é o
ciclo por arquivo — recebe no começo, edita durante, devolve no fim.

## Instaladores

Cada frente vira um aplicativo Windows próprio, instalável lado a lado:

```bash
npm run empacotar              # os dois
npm run empacotar-jogador      # só a Ficha do Jogador
npm run empacotar-historiador  # só o Historiador
```

Saem em `instaladores/`, cerca de 100 MB cada — quase tudo é o Electron.

| | Ficha do Jogador | Historiador |
|---|---|---|
| Servidor | nenhum | sobe dentro do aplicativo |
| Portas abertas | nenhuma | 8787, em 0.0.0.0 |
| `node_modules` | não empacota | express e ws |
| Dados | `%APPDATA%/oum-jogador` | `%APPDATA%/oum-historiador/dados/mesa.json` |

Cada um tem `appId`, ícone e pasta de dados próprios. Sem isso os dois brigariam pelo cache
do Electron e dividiriam o mesmo armazenamento local — a ficha do jogador esbarrando no
estado da mesa.

O Historiador continua escutando em 0.0.0.0, então quem não quiser instalar nada ainda pode
abrir a Ficha do Jogador pelo navegador, no endereço que o menu **Mesa → Copiar endereço para
os jogadores** mostra.

Para testar sem gerar instalador:

```bash
npm run app-jogador
npm run app-historiador
```

### Os papéis da Jornada, na ficha

A ficha traz os quatro papéis — Guia, Caçador, Vigia, Batedor — com o que cada um faz, a
perícia que o resolve **já com a reserva de dados e o NA do próprio herói**, e quem da
Companhia está cobrindo. O jogador assume ou larga o papel dali mesmo. Numa viagem é o herói
que cobre o papel quem rola quando o evento cai sobre ele, e na hora quase ninguém lembra
qual perícia é a sua.

### A página desenha mesmo?

```bash
npm run conferir-apps
```

Existe uma falha que nenhum outro teste pega: a janela abre, o título está certo, o processo
vive — e a página está em branco, porque um asset não carregou. Foi o que aconteceu quando o
Vite gerava caminhos absolutos: aberto por `file://` dentro do Electron, `/assets/…` vira a
raiz do disco, e nada reclama.

Por isso o `base: './'` no `vite.config.ts`, e por isso esta verificação carrega cada página
**pelo mesmo `file://` que o aplicativo usa** e pergunta à própria página se o React montou,
se a folha de estilo entrou e se o texto esperado está lá. Ela roda antes do
`electron-builder` nos dois empacotamentos: empacotar uma tela em branco é o defeito mais
caro de descobrir, porque só aparece depois de instalar.

Ela também abre o assistente de criação e mede as ilustrações: uma imagem com caminho errado
não quebra nada visivelmente — some, e a tela continua de pé —, então `naturalWidth === 0` é
o único sinal.

### Detalhes que valem saber

O servidor é empacotado como um bundle (`npm run construir-servidor`), e não como código
solto: assim nada de TypeScript precisa ser interpretado dentro do aplicativo, e o catálogo
de armas que as migrações leem vai junto.

Os caminhos do servidor deixaram de ser relativos ao repositório. `OUM_RAIZ` diz onde estão
`dist/` e `src/catalogo/`; `OUM_DADOS` diz onde gravar o `mesa.json`. Sem as duas, tudo
funciona como antes.

**A mesa que você já tem não migra sozinha.** O aplicativo instalado grava em
`%APPDATA%/oum-historiador/dados/`. Para levar a mesa atual para lá, use **Mesa → Abrir a
pasta dos dados** e copie o `dados/mesa.json` do repositório para dentro dela.

Os ícones são gerados por `python scripts/gerar_icones.py` (precisa de Pillow) e ficam
versionados em `build/`, então empacotar não depende de Python.

## O que o app calcula sozinho

O valor de ter isso num app, em vez de no papel, está nos números derivados e condicionais:

| Regra | Onde está no livro | O que o app faz |
| --- | --- | --- |
| NA = 20 − Atributo | p. 18 | Recalcula os três NAs a cada mudança de Atributo |
| Exausto: Resistência ≤ Carga total | p. 71 | Acende sozinho; a Fadiga entra na Carga automaticamente |
| Arrasado: Sombra ≥ Esperança atual | p. 22 | Acende sozinho |
| Exausto altera a leitura dos dados | p. 22 | Zera os Dados de Sucesso com 1, 2 ou 3 |
| Arrasado altera a leitura dos dados | p. 22 | O Olho de Sauron faz a ação falhar |
| Favorecida / Desfavorecida | p. 20 | Dois Dados de Façanha, melhor ou pior; e se cancelam quando coincidem |
| Esperança e Inspiração | p. 20 | +1d, ou +2d se Inspirado — e desconta a Esperança da ficha |
| Grau de sucesso | p. 18 | Conta os ícones e mostra quantos há para gastar em Sucesso Especial |
| Runa e Olho invertidos para adversários | p. 144 | Rolagens do Historiador usam a leitura invertida |
| Estatísticas derivadas por Cultura | p. 31–44 | Resistência, Esperança e Bloqueio a partir dos Atributos |
| Descanso curto e prolongado | p. 71 | Botões que já sabem se o herói está Ferido |
| Proteção = armadura + elmo | p. 99 | Monta o teste de PROTEÇÃO contra o Ferimento da arma |
| Carga de armadura, elmo e escudo | p. 100 | Entra na Carga total, e por isso no Exausto |
| Bênção Formidável dos anões | p. 32 | Metade da Carga de armadura e elmo, arredondando para cima |
| Ataque com a arma | p. 100 | A arma traz Proficiência, Dano e Ferimento; o NA soma o Bloqueio do inimigo |
| Armas de uma ou duas mãos | p. 100 | Espada Longa, Lança e Machado de Haste Longa mudam o Ferimento |
| Ataques de Briga | p. 67 | Maior Proficiência de Combate, perdendo (1d) |
| Danos Especiais | p. 98 | Após o acerto, lista o que gastar os ícones já com os números da sua arma |
| Restrições culturais de arma | p. 32 e 38 | Naugrim e Pequeninos bloqueiam as armas que seu povo não usa |
| Conselhos | p. 104-108 | Limite de tempo pela Introdução, sucessos com ícones, desfecho automático |
| Recuperação Espiritual | p. 119 | Esperança pelo CORAÇÃO (tudo no Yule) e Sombra de 1 a 3 |
| Fidelidade dos Dúnedain | p. 43 | Patrulheiros recuperam metade do CORAÇÃO |
| A Longa Derrota | p. 36 | Elfos removem no máximo 1 de Sombra por fase |
| Custos de experiência | p. 119 | Mostra o preço do próximo nível e só deixa comprar quem tem |
| Compromissos | p. 121 | Conta quantos cabem e quais os Chamados da Companhia liberam |
| Nivel de Sociedade | p. 25, 40 e 52 | Herois + Patrono + Sangue de Bri + Fortalecer a Sociedade |
| Curar Cicatrizes | p. 122 | Gasta 5 Pontos de Aventura e remove 1 Cicatriz de Sombra |
| Compra de niveis | p. 119 | So habilita o que o heroi pode pagar, e desconta os pontos |
| Limite de 1 nivel por fase | p. 119 | Bloqueia subir a mesma pericia duas vezes na mesma Fase de Sociedade |
| VALOR ou SABEDORIA | p. 119 | Subir um bloqueia o outro ate a proxima fase |
| Sequencia de criacao | p. 28 | Assistente de 8 etapas, na ordem do livro |
| Experiencia Anterior | p. 46 | 10 pontos, com as tabelas de custo proprias da criacao |
| Reis dos Homens | p. 43 | Patrulheiros distribuem 1 ponto extra de Atributo |
| Caracteristica do Chamado | p. 44 | Somada automaticamente as duas da Cultura |
| Atributos | p. 28 | Conjuntos da Cultura, sorteio por Dado de Sucesso, ou preenchidos a mao |
| Consequencias do Fracasso | p. 130 | Risco declarado antes da jogada; a falha mostra o que significa |
| Ordem das acoes da rodada | p. 97 | Companhia primeiro, por postura, e os adversarios depois |
| Jogada de Marcha | p. 110 | 3 hexagonos +1 por icone, ou 2/1 na falha conforme a estacao |
| Duracao da viagem | p. 111 | 1 dia por hexagono, +1 por terreno dificil, metade a cavalo |
| Marcha forcada | p. 111 | 1 dia a cada 2 hexagonos, ao custo de 1 Fadiga por dia |
| Eventos de Jornada | p. 112 | Sorteia alvo e evento, ajusta por região e aplica a Fadiga a todos |

Antes de rolar, o app mostra a reserva de dados montada e **de onde veio cada dado** —
serve tanto para conferir quanto para ensinar as regras a quem está aprendendo.

## As faces dos dados

As duas telas trazem um painel **As faces dos dados**, com o número que cada face especial
ocupa num dado comum (p. 16) e o que ela faz:

| | Dado de Façanha | |
|---|---|---|
| **11** | Olho de Sauron | vale zero; se o herói está Arrasado, a ação falha |
| **12** | Runa de Gandalf | sucesso automático, não importa o total |
| 1–10 | faces numéricas | valem o próprio número |

No Dado de Sucesso, o **6** vale 6 *e* rende um ícone para gastar; o **1, 2 e 3** viram zero
para quem está Exausto.

O painel do Historiador acrescenta a inversão: para servos da Sombra o Olho é o sucesso
automático e a runa é que vale zero (p. 144). Passar o mouse sobre um dado no resultado de
qualquer rolagem também diz que face é aquela e que número ela seria.

### A queda dos dados

Toda rolagem passa por `ResultadoJogada`, então a animação vive num lugar só e vale para as
cinco telas que jogam dados. Os dados giram mostrando faces aleatórias e param um a um — o
Dado de Façanha primeiro, que é quem decide runa e Olho —, e enquanto caem o veredito, o
total e o motivo ficam invisíveis, mas ocupando o mesmo espaço, para a caixa não saltar.

Três telas mostram, ao lado do resultado, algo que só aparece num desfecho: a Consequência do
Fracasso, a leitura da Jogada de Marcha e as opções de gastar ícones. Elas esperam o aviso
`aoAssentar` — se entrassem junto, o jogador saberia o resultado antes do último dado cair.

A queda inteira leva menos de um segundo mesmo na maior reserva do jogo, e quem configurou
`prefers-reduced-motion` recebe o resultado direto, sem encenação.

## Dois cartões de combate

Os dois aparecem em mais de um lugar, então moram em `src/componentes/CartoesDeCombate.tsx`.

**As quatro posturas** ficam no fim da aba Combate do Historiador. A escolha é a primeira
coisa da rodada e a que mais muda o resultado, mas o livro descreve as quatro em páginas que
ninguém folheia no meio da luta. Cada uma mostra a atitude, o que **ganha** e o que **paga**
em blocos separados — a Vanguarda ganha (1d) e concede (1d), e ler isso em duas colunas
neutras não ajudava quem está decidindo — mais a Tarefa de combate.

Isso trouxe à tona uma exigência que o app não carregava: a **Retaguarda não pode ser
escolhida à vontade**. Os inimigos não podem passar do dobro do número de aventureiros, e
cada herói lá atrás precisa de outros dois lutando corpo a corpo — ou seja, a Companhia
inteira tem que ser ao menos o triplo de quem está na Retaguarda. `cabeNaRetaguarda()`
calcula isso e diz o motivo quando não cabe. Informa, não impede: o livro deixa o Historiador
liberar mais em terreno favorável.

**Os Danos Especiais** ficam na mesma aba e também na caixa de ataque do jogador, dos dois
lados da rolagem: antes, recolhível, dizendo o que os ícones vão poder comprar; e depois de
acertar, com a contagem de ícones no título. Na ficha o cartão vem **resolvido para a arma na
mão** — "+2 no Bloqueio" em vez de "+1 com Machados, +2 com Espadas, +3 com Lanças". No painel
do Historiador vem a tabela inteira, que é o que ele precisa para os adversários.

## Eventos de Jornada

O app rola só o que é dele: os dois dados que decidem **qual** evento acontece e **sobre quem**
recai. Dali em diante ele guia e espera, porque o teste de Perícia é do jogador (p. 113) e a
cena é sua.

A tela sai em três passos:

1. **Narre a cena.** A orientação vem da seção *descrevendo eventos de jornada* (p. 114), que
   existe justamente porque a tabela sozinha não basta — "Escolhas Ruins, 2 de Fadiga" não é
   uma cena. Cada evento traz o tom, o que aconteceu, três ou mais exemplos concretos para
   puxar, e a citação que o livro usa.
2. **Peça a jogada.** Quem é o alvo, qual Perícia, e os modificadores a anunciar antes de ele
   rolar: **+1d** ao longo de uma estrada, **−1d** em terreno difícil. Você marca qual herói
   fez o teste.
3. **O que ele tirou?** Passou ou falhou. Só então aparece a consequência e o que o app vai
   aplicar, item por item, antes de você confirmar.

O painel **Como narrar cada evento** traz as sete de uma vez, para ler antes da sessão.

### O que o app aplica, e o que ele não toca

Os efeitos são declarados como dados em `tabelas.json`, não deduzidos do nome do evento. Entra
o que é mecânico e sem ambiguidade — Fadiga, Sombra, Esperança, Ferido, dias a mais ou a menos
na viagem. Fica de fora o que é narrativa: *"improvisa um encontro que favorece a Companhia"*
não é coisa que o app tenha como inventar no seu lugar.

A Fadiga do evento é cobrada de todos aconteça o que acontecer, com a única exceção que o
livro abre: o Encontro Fortuito bem-sucedido.

## O painel do Historiador

A aba **Painel** abre primeiro e responde três perguntas antes de qualquer regra:

**Onde a mesa está.** Mais de um subsistema pode ficar ligado ao mesmo tempo, então a cena
mostrada segue a ordem em que eles interrompem o jogo: um combate para tudo, uma jornada
segura enquanto dura, e a Fase de Sociedade só existe fora da aventura.

**O que fazer agora.** Uma lista lida do estado guardado, não conselhos genéricos. Um passo
só aparece quando a mesa realmente o justifica — ninguém escolheu postura, o Conselho está
sem porta-voz, a Companhia chegou ao destino e a Fadiga não foi aplicada. Cada um leva para
a aba certa em um clique, e os que dependem de uma regra pouco óbvia trazem o porquê junto.

**Quem está em apuros.** Ferido, Exausto e Arrasado com o efeito concreto na jogada, mais um
aviso para quem está a um ponto de Sombra de ficar Arrasado.

Abaixo vem o material de referência: o ciclo das duas fases com as etapas de cada uma e a
fase atual em destaque, os quatro tipos de cena com quando usar e o que a aba oferece, os
três passos de uma cena, as três categorias que justificam pedir dados (Perigo, Conhecimento,
Manipulação — cada uma dizendo também quando **não** jogar) e um roteiro de primeira sessão
que fica marcado no navegador.

A leitura da mesa mora em `src/nucleo/painel.ts`, separada da tela e coberta por testes.

## Dicas para quem está aprendendo

Todo campo da ficha tem um marcador redondo de ajuda ao lado. Passando o mouse
(ou navegando por teclado até ele) abre um cartão com duas partes: o que aquilo
é, e a regra concreta que importa na mesa — por exemplo, em **Arrasado**:

> A Sombra tomou conta do seu ânimo. Acende sozinho, comparando Sombra com Esperança.
>
> **Na mesa:** Fica Arrasado quando a Sombra iguala ou supera a Esperança atual. Enquanto
> estiver: se o Dado de Façanha mostrar o Olho de Sauron, a ação falha, não importa o total.

Os nomes das perícias mostram a descrição da própria perícia, mais quantos dados
você joga e contra qual NA — calculado com os valores do seu herói naquele momento.

As **Características Notáveis** dizem as duas coisas: o que a característica é, e o que ela
faz quando usada — invocar numa jogada de Perícia em que ela plausivelmente ajude deixa o
herói Inspirado, e aí gastar 1 de Esperança rende (2d) em vez de (1d). A regra mora em
`caracteristicas.json`, para não existirem duas redações dela, e vale também para as
sugestões da Cultura, que é onde o jogador ainda está escolhendo.

As seis características exclusivas dos Chamados ficam em `opcoes.json` e antes não eram
procuradas — "História da Sombra" abria sem explicação nenhuma. Um teste agora cobre as 30.

Quem já conhece as regras desliga tudo no botão **Dicas ligadas**, no topo da
ficha; a escolha fica guardada no navegador de cada jogador.

Chamado, Padrão de Vida, Patrono e Caminho da Sombra são listas com os valores do
livro, e a dica de cada um descreve **o item escolhido** — as perícias favorecidas do
Chamado, o Tesouro inicial do Padrão de Vida, a vantagem do Patrono. Escolher um
Chamado preenche o Caminho da Sombra correspondente (p. 44), a menos que o jogador
já tenha posto outro ali de propósito.

Os textos ficam em `src/catalogo/ajuda.json`, seguindo o Glossário de Termos do
Jogo do livro (p. 24 e 25). Para conferir que nenhum campo aponta para um verbete
inexistente:

```bash
python scripts/conferir_dicas.py
```

Os textos dos catálogos foram escritos aos poucos, e alguns entraram sem acentuação. Para
varrer os campos que viram texto na tela e acusar palavras que deveriam ter acento:

```bash
python scripts/conferir_textos.py
```

## Estrutura

```
electron/jogador.cjs       Aplicativo do jogador: só uma janela sobre a página
electron/historiador.cjs   Aplicativo do Historiador: sobe o servidor dentro de si
build/*.yml                Configuração dos dois instaladores
index.html                 Porta de entrada: escolhe entre as duas aplicações
jogador.html               A aplicação do jogador (sem servidor)
historiador.html           A aplicação do Historiador
server/index.js            Servidor do Historiador: estado, WebSocket, persistência
src/nucleo/ficha.ts        O formato de troca: exportar, validar, planejar a importação
src/nucleo/migracoes.ts    Migração de ficha, usada pelas três leituras
src/nucleo/mesaVazia.ts    O formato de uma mesa nova, usado pelo servidor e pelo app local
src/nucleo/dados.ts        Motor de dados (Façanha, Sucesso, condições, adversários)
src/nucleo/regras.ts       Estatísticas derivadas, condições, montagem das jogadas
src/nucleo/personagem.ts   Criação de ficha a partir da Cultura Heroica
src/catalogo/              Conteúdo extraído do livro, em JSON
src/componentes/Ajuda.tsx  Dicas de regras que aparecem ao passar o mouse
src/componentes/LegendaDosDados.tsx  As faces do d12 e do d6, nas duas telas
src/componentes/rolagem-animada.ts   A queda dos dados: quem para quando
src/nucleo/criacao.ts      Regras da criacao: rascunho, validacao e conclusao
src/telas/Criacao.tsx      O assistente de criacao, em 8 etapas
src/telas/Jogador.tsx      A ficha
src/AppJogador.tsx         Casca da aplicação do jogador
src/AppHistoriador.tsx     Casca da aplicação do Historiador
src/nucleo/painel.ts       Leitura do estado da mesa: cena aberta, próximos passos, alertas
src/nucleo/combate.ts      Pôr criaturas em campo, compartilhado pelo Bestiário e pelo Combate
src/telas/Mestre.tsx       As abas do Historiador
src/telas/mestre/Painel.tsx  A tela inicial: onde a mesa está e o que fazer agora
public/mapas/              Mapas extraídos do PDF (fora do git)
scripts/                   Extração do PDF e verificação das regras
dados/mesa.json            O estado da sua mesa (criado ao rodar; fora do git)
```

### Desenhar no mapa

Os dois visores trazem lápis, borracha, seis cores, três espessuras, desfazer e limpar. O
desenho fica guardado no navegador de quem o fez, **um por mapa**, e volta ao reabrir.

O que decide o desenho é o zoom. Os pontos são guardados em **coordenada da imagem, de 0 a
1** — nunca em pixel de tela. É isso que mantém o X preso à caverna quando alguém amplia o
mapa ou redimensiona a janela; guardar pixel de tela pareceria funcionar até o primeiro zoom,
e o jogador só descobriria depois de ter rabiscado a viagem inteira. Pelo mesmo motivo a
espessura é uma fração da largura da imagem: um traço fino continua fino ampliado.

Na tela, a imagem e o canvas ficam dentro do mesmo elemento transformado — o zoom e o arrasto
levam o desenho junto sem uma linha de conta, e não há como os dois saírem do lugar um do
outro. A resolução do canvas acompanha a da imagem, e não a da janela, que é o que mantém o
traço nítido ampliado.

A borracha apaga com `destination-out`: como o canvas é uma camada à parte, ela come só o que
foi desenhado e nunca o mapa.

Os rabiscos **não viajam na ficha exportada** — são anotações de mesa, não parte do herói.

## As ilustrações

Nenhuma vai para o controle de versão, e a tela funciona sem todas elas — quem clonar o
repositório vê a ficha inteira, sem imagem quebrada e sem buraco no layout.

**Patronos.** Os seis retratos saem do Apêndice do livro (p. 213-220):

```bash
python scripts/extrair_patronos.py
```

Eles são recortados por região da página, e não extraídos como imagem solta: no PDF vêm
sobrepostos ao fundo de pergaminho, e a imagem solta sairia sem ele, com as bordas duras. As
regiões foram conferidas uma a uma, olhando as páginas renderizadas. Tom Bombadil é o único
sem retrato próprio — usa a ilustração de página inteira que fecha a seção.

**Culturas.** Estas o app não extrai: ponha os seis arquivos em `public/culturas/` com os
nomes que `src/componentes/Retrato.tsx` espera. **Não use `dist/`** — ele é saída de build, e
`npm run build` o esvazia por completo a cada vez. `public/` é o que o Vite copia para lá.

## O mapa da campanha

A aba **Jornada** do Historiador traz os dois: o Mapa da Jornada (com a grade hexagonal, as
cores das regiões e as Áreas Perigosas numeradas) e o Mapa dos Jogadores, com zoom, arrasto e
tela cheia.

A ficha do jogador traz **só o Mapa dos Jogadores**. A grade hexagonal e as Áreas Perigosas
numeradas são informação do Historiador, e entregá-las junto estragaria metade da surpresa de
uma viagem.

As imagens saem do PDF do livro e não vão para o controle de versão. Com o PDF na raiz:

```bash
pip install pymupdf
python scripts/extrair_mapas.py
```

Se preferir usar um mapa seu, basta largar a imagem em `public/mapas/` com o mesmo nome. Sem
os arquivos, o visor explica como gerá-los em vez de mostrar uma imagem quebrada.

## Verificar as regras

```bash
npm run testar
```

Roda 49 verificações do motor de dados sobre amostras de 40 000 jogadas — cada regra do
Capítulo 2 checada por invariante, não por resultado isolado.

```bash
npm run testar-protecao
```

Roda 31 verificações do equipamento defensivo: as tabelas de armadura e escudo conferidas
valor a valor contra o livro, a Proteção, o Bloqueio, a Carga (inclusive a metade dos anões)
e os requisitos de Padrão de Vida.

```bash
npm run testar-armas
```

Roda 67 verificações das armas: a tabela inteira conferida valor a valor, o Ferimento de uma
e de duas mãos, os dados de ataque (inclusive a Briga), os Danos Especiais por Proficiência
e as restrições culturais.

```bash
npm run testar-sociedade
```

Roda 112 verificações dos Conselhos e das Fases de Sociedade: o limite de tempo dado pela
Introdução, a contagem de sucessos, os três desfechos possíveis, a tabela de custos de
experiência, a recuperação de Esperança e Sombra com as exceções culturais, a contagem de
Compromissos e as regras de compra de níveis, com os limites por fase.

```bash
npm run testar-criacao
```

Roda 183 verificações da criação de personagem: as tabelas de Experiência Anterior, o gasto
dos 10 pontos, o ponto extra dos Patrulheiros, os Atributos preenchidos à mão, a validação
de cada etapa e a ficha que sai no fim — derivadas, Favorecidas, Característica do Chamado
e Carga do equipamento.

```bash
npm run testar-historiador
```

Roda 58 verificações das ferramentas do Historiador: os três Níveis de Risco com a
consequência de cada um, a obrigação de avisar os jogadores acima de Padrão, a orientação
contextual das seis abas e a ordem em que as ações da rodada são resolvidas.

```bash
npm run testar-jornada
```

Roda 73 verificações da Jornada: a Jogada de Marcha com o alcance por estação e por ícones,
a chegada ao destino, o cálculo de duração com terreno difícil, cavalo e marcha forçada, o
alívio de Fadiga no fim da viagem, e os Eventos — as faixas do dado cobrindo 1 a 10 sem
buraco nem sobreposição, o que cada desfecho muda, e o que o app aplica sozinho.

```bash
npm run testar-painel
```

Roda 85 verificações do painel do Historiador: a cena que o painel mostra em cada
combinação de subsistemas abertos, cada passo aparecendo só quando o estado guardado o
justifica, os alertas de condição e o conteúdo do fluxo conferido contra o livro.

```bash
npm run testar-bestiario
```

Roda 42 verificações do bestiário: os grupos conferidos contra o Sumário do livro criatura a
criatura, o estado das Habilidades Mortais, e a regra de pôr criaturas em campo — a
numeração que continua de onde parou, para não nascerem dois "Soldado Orc 1".

```bash
npm run testar-ficha
```

Roda 75 verificações da troca de fichas: o envelope e o nome do arquivo, a ida e volta
completa, cada forma de arquivo inválido virando mensagem em vez de exceção, a migração de
uma ficha antiga ao entrar, o que a importação decide fazer com cada herói, e o ciclo
inteiro de uma sessão — o herói vai, volta editado, e substitui a cópia do jogador sem
duplicar nem perder nada.

```bash
npm run testar-desenho
```

Roda 40 verificações do desenho do mapa: a conversão do ponteiro para coordenada da imagem
em qualquer zoom, o desfazer, e a leitura do que estava guardado — que nunca pode lançar, nem
com o localStorage estragado.

```bash
npm run testar-tudo
```

Roda as onze suítes de uma vez — 815 verificações no total.

## O catálogo

`src/catalogo/` traz o conteúdo do livro em JSON:

- **culturas.json** — as 6 Culturas Heroicas: conjuntos de Atributos, perícias iniciais,
  proficiências, derivadas, Bênção Cultural, traços e Características Notáveis.
- **pericias.json** — as 18 perícias por Atributo e Grupo, e a escala de níveis.
- **opcoes.json** — as listas fechadas da ficha: 6 Chamados (com perícias favorecidas e
  Característica Notável), 6 Caminhos da Sombra, 6 Padrões de Vida (com o Tesouro inicial)
  e os 6 Patronos iniciais (Chamados favorecidos, Sociedade, vantagem e objetivo).
- **equipamento.json** — as 16 armas (Dano, Ferimento de uma e duas mãos, Carga,
  Proficiência), as 4 armaduras, o elmo e os 3 escudos, mais a tabela de Danos Especiais.
- **sociedade.json** — Conselhos (Resistências, atitudes do público, perícias de cada etapa,
  desfechos), a tabela de custos de experiência, a recuperação de Sombra e os 9 Compromissos.
- **historiador.json** — os 3 Níveis de Risco com o que cada falha significa e os exemplos
  do livro, mais a orientação contextual de cada aba do painel.
- **caracteristicas.json** — as 24 Características Notáveis com a descrição de cada uma.
- **tabelas.json** — papéis e eventos de Jornada, Sucesso Especial, danos especiais de
  adversário, tarefas de combate.
- **adversarios.json** — 24 adversários, extraídos por `scripts/extrair_adversarios.py`.

### Como o bestiário é extraído

Os **números** saem por `extrair_adversarios.py`, que lê o PDF como texto corrido, e foram
conferidos contra o livro: Resistência, Ódio/Determinação, Bloqueio, Armadura, Nível de
Atributo e os ataques.

As **Habilidades Mortais** exigiram outro caminho. O livro é diagramado em duas colunas, e
lido como texto corrido o conteúdo se embaralha — a primeira tentativa recuperou só 13 das
24. O `completar_habilidades.py` usa o pymupdf, que devolve os blocos com coordenadas: dá
para ordenar por coluna e reconstruir a ordem de leitura. Cada criatura é delimitada pela
janela entre o seu bloco de estatísticas e o da próxima, limitada à página seguinte.

Hoje 22 das 24 saem limpas. As que vêm longas demais são marcadas com `revisar: true` e
aparecem com etiqueta laranja na aba Bestiário — texto longo demais significa que a criatura
vizinha entrou junto, e é melhor sinalizar do que fingir que está certo.

Uma descoberta pelo caminho: o **Guarda Orc** traz `HABILIDADES MORTAIS: —` no livro — ele
não tem nenhuma. A extração antiga colava ali 211 caracteres sobre um chicote, que são o
texto do Soldado Orc. Hoje o travessão vira lista vazia, e a tela sabe dizer *"Sem
Habilidades Mortais"* em vez de *"não recuperadas"* — duas situações diferentes que antes
apareciam iguais.

Os **grupos** saem por `agrupar_adversarios.py`, que lê os títulos do Capítulo 8 e atribui
cada criatura ao título que a precede na ordem de leitura — com a mesma correção de colunas,
porque um título no alto da coluna direita parece vir depois de um bloco mais abaixo na
esquerda. O resultado reproduz o Sumário: Homens Malignos (5), Orcs (6), Trolls (4),
Mortos-Vivos (3) e Lobos dos Ermos (3), cada um com as subseções do livro.

Três adversários do catálogo não estão nesse capítulo: o Rei das Aparições, Búrzgul e Cinzas
são personagens nomeados do Capítulo 9, ligados a lugares. Eles ficam num grupo à parte, e o
script recusa gravar se os que sobrarem do bestiário não forem exatamente esses três.

Para reextrair (com o PDF do livro na raiz do projeto):

```bash
pip install pypdf pymupdf
python scripts/extrair_adversarios.py
python scripts/completar_habilidades.py
python scripts/agrupar_adversarios.py
```


## O que ainda não tem

- Virtudes e Recompensas como catálogo — hoje são campos de texto livre na ficha
- Lista de músicas da Companhia (o Compromisso Compor uma Música registra a intenção,
  mas as canções ainda não têm onde morar)
- Mapa hexagonal da jornada — o registro acompanha a contagem, não o traçado
