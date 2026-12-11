# CLAUDE.md — App do Historiador (O Um Anel 2ª ed.)

Fork pessoal do Marcos (markinho1010). O app serve **só ao mestre** para conduzir a mesa.
Os jogadores não têm acesso. A mesa é online, no Owlbear Rodeo.

## Como trabalhar com o Marcos

- **Discutir antes de implementar.** Proponha a mudança em poucas linhas e espere o "pode ir".
- Ele é leigo em programação: respostas curtas, em português, sem jargão.
- Tudo na interface em português, com termos do livro (VALOR, Golpe Perfurante, NA…).

## Regras de produto

- **O app não sorteia dados.** Mestre e jogadores rolam na mão ou no Owlbear. O app diz o que
  rolar e o NA, recebe as faces (componente `EntradaDeDados`, `lerJogada` em `src/nucleo/dados.ts`)
  e calcula: d12 11 = Olho, 12 = Runa; cada d6 com 6 = ícone; Exausto zera 1–3.
- As abas seguem os cartões do **Guia do Historiador** do Marcos (Word, fora do repositório):
  cola no topo + passo a passo (ver `src/componentes/AtaqueGuiado.tsx`).
- O servidor escuta só em `127.0.0.1` (`server/index.js`). Não voltar para `0.0.0.0`.

## Conteúdo do livro

- Mapas, retratos e ilustrações (`public/mapas`, `public/patronos`, `public/culturas`) e o PDF
  **nunca vão para o GitHub** (estão no `.gitignore`). Depois de instalar/atualizar o app, eles
  são copiados para `resources\app\dist\` da pasta instalada.

## Comandos

- `npm ci` · `npm run build` · `npm run testar-tudo` (precisa passar inteiro antes de subir).
- Regras novas em `src/nucleo/*.ts`, com teste em `scripts/testar_*.ts` registrado no `package.json`
  e no `testar-tudo`.
- Instalador Windows: o GitHub Actions (`.github/workflows/instalador-historiador.yml`) gera a cada
  push no branch `ajustes-historiador`; o `.exe` sai em Artifacts. O Marcos não tem Node no PC.
