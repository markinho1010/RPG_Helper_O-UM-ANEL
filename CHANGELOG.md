# Histórico de versões

A versão aparece no canto do cabeçalho das duas aplicações, para dar para conferir qual build
está instalado quando alguma coisa não bate com o esperado.

## 0.2.0

A versão em que o auxiliar virou **dois aplicativos instaláveis**, em vez de uma página só.

### Duas aplicações

- A **Ficha do Jogador** e o **Historiador** viraram aplicações separadas, cada uma com seu
  build, seu ícone e sua pasta de dados.
- A Ficha do Jogador é autônoma: não sobe servidor, não abre porta, não fala com a rede. A
  ficha fica no navegador dele.
- **Instaladores Windows** para as duas, por Electron + NSIS.
- A ponte entre elas é um arquivo `.json`. O Historiador vê o que vai acontecer com cada
  herói antes de importar — quem entra novo, quem substitui quem —, e a comparação é por
  `id`: reexportar depois da sessão substitui a ficha, não duplica.
- O Historiador **abre e edita a ficha inteira** do jogador, e devolve no fim da sessão.

### Na mesa

- **Painel do Historiador**: onde a mesa está, o que fazer agora, e quem está em apuros —
  tudo lido do estado guardado, não conselho genérico.
- **Eventos de Jornada** refeitos em três passos: o app rola só os dados que decidem qual
  evento e sobre quem; a narração e o teste do jogador voltaram a ser de vocês. Com a
  orientação de narração do livro, evento a evento.
- **Cartões de combate**: o que cada postura ganha e paga, e os Danos Especiais — no painel do
  Historiador e na caixa de ataque do jogador, resolvidos para a arma na mão.
- **Bestiário** agrupado pelas seções do livro, com busca nas habilidades e "pôr em campo"
  direto do cartão.
- **Papéis da Jornada** na ficha, com a reserva de dados e o NA do próprio herói.

### Na tela

- **Animação dos dados**: eles giram e param um a um, e o veredito só aparece no fim.
- **As faces dos dados** explicadas nas duas telas: o 11 é o Olho, o 12 é a runa.
- **Ilustrações** de Culturas e Patronos na criação de personagem.
- **Mapa dos Jogadores** na ficha, com **lápis, borracha e desfazer** — o desenho fica preso
  ao mapa em qualquer zoom, e é guardado.
- O assistente de criação virou o caminho óbvio da tela inicial.

### Regras que estavam erradas ou faltando

- O **11 e o 12 do Dado de Façanha estavam trocados** no motor. Nenhum resultado saía errado,
  mas a tela ensinaria a coisa errada.
- O **Olho de Sauron sem estar Arrasado** não impede o sucesso — só conta como zero. A tela
  agora diz isso, em vez de deixar parecer que o app esqueceu de somar o dado.
- A **Retaguarda não pode ser escolhida à vontade**: os inimigos não podem passar do dobro dos
  aventureiros, e cada herói lá atrás precisa de outros dois no corpo a corpo.
- As **seis Características Notáveis dos Chamados** não eram encontradas — "História da
  Sombra" abria sem explicação nenhuma.
- O **Guarda Orc** não tem Habilidades Mortais: o livro traz um travessão, e a extração antiga
  colava ali o texto do Soldado Orc.
- **11 das 24 criaturas** estavam sem Habilidades Mortais, por causa da diagramação em duas
  colunas. Hoje são 22 limpas, e as duas restantes vêm marcadas.

### Por dentro

- As **migrações de ficha** passaram a ter um dono só, usado pelo servidor, pelo navegador do
  jogador e pela importação. O servidor encolheu de 318 para 229 linhas.
- **815 verificações** em onze suítes, todas contra o livro.
- Uma verificação nova carrega cada página **pelo mesmo `file://` do aplicativo** e mede se o
  React montou e se as imagens vieram: empacotar uma tela em branco só apareceria depois de
  instalar.

## 0.1.0

A primeira versão: uma página só, servida na rede local, com a ficha do jogador e o painel do
Historiador conversando ao vivo por WebSocket. Motor de dados completo, catálogo transcrito do
livro, criação de personagem em oito etapas, e as ferramentas de Combate, Jornada, Conselho e
Fase de Sociedade.
