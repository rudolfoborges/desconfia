# Piano: notas do modelo

Feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `piano.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/piano.glb` | original do Tripo, só para referência |

## `piano.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 193.180 bytes (188,7 KiB) |
| Malha | 1.682 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 1024 × 1024, só cor |
| Medidas | 2,00 × 1,10 × 1,25 m. Base em y = 0, centro em x = z = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O piano da sala de jantar da mansão é uma peça estática. O nó `piano` tem a origem no centro da base.

- O **tampo** mantém a parte plana em y = 1,10 m e a inclinação original na frente. O ponto de apoio permanece livre.
- O **teclado** conserva as 13 teclas tortas e os três vãos. As teclas ficam entre y = 0,46 e 0,60 m. Os dois pedais mantêm a forma e a posição originais.
- O jogo desenha a vela, a caveira e a partitura em `web/src/furniture.ts`. A partitura fica entre os olhos do maestro.

## Ajustes feitos sem crédito

- As duas vistas foram esticadas por script antes de ir para o Tripo. `side.png` é a original.
- A primeira versão escureceu a madeira, corrigiu manchas e nivelou a parte de trás do tampo.
- Em 29/12/2026, a revisão no Blender preservou os 1.168 triângulos do piano e acrescentou 514 para os olhos, as sobrancelhas, a gota de suor, o colarinho, a gravata-borboleta e os adornos.
- A textura de cor traz os veios da madeira em tom de ameixa, os filetes dourados, o marfim gasto das teclas e o brilho dos pedais. O jogo usa sombreamento facetado.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 1.400 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b21a-efa1-748e-9474-9a3f4ec9a171` |
| Modelo | `01a2b21b-7b72-7d80-b50b-db9d7f49f9c1` |
| Exportação | `01a2b21d-c0ea-7d7b-835b-ada96354883e` |
