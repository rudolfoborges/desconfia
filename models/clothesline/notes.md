# Varal: notas do modelo

Feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `clothesline.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/clothesline.glb` | como o Tripo exportou; só para referência |

## `clothesline.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 94.488 bytes (92 KB) |
| Malha | 900 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 2,80 × 0,20 × 1,90 m; os pés têm 0,40 de fundura; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da peça está em x = z = 0. Um nó só, `clothesline`.

- **Lençol direito:** azulado, com x de 0,27 a 1,17. É plano onde vai a etiqueta, com a frente em z entre 0,02 e 0,03. A etiqueta do código está em z = 0,15 e ficaria 12 cm à frente do pano: passe para (0,8, 1,6, 0,06), testada em imagem com um cartão do tamanho dela.
- **Lençol esquerdo:** branco, com x de -1,15 a -0,26.
- **Barra dos lençóis:** y = 0,26. Eles sobem até perto de y = 1,80 e têm frente e costas.
- **Corda:** perto de y = 1,80 no lençol direito.
- **Ceroula:** no meio, com o bumbum abotoado virado para +z. A aba chega a z = 0,18.

Do código sai tudo.

## Ajustes feitos sem crédito

- Os lençóis vieram grossos como colchão. Ficaram com metade da espessura, centrados na corda.
- A malha caiu de 970 para 900 triângulos.
- A primeira referência tinha a corda baixa e os lençóis estreitos. Foi refeita antes de gastar crédito no Tripo.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo. `side.png` é a original.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 900 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b45d-29fe-7d72-9918-3f42f630cfc5` |
| Modelo | `01a2b45d-9cdc-7875-9847-10273faa9a8f` |
| Exportação | `01a2b45e-2a94-71fb-a083-3ceefa05d2fe` |
