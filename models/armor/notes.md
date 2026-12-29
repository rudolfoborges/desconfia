# Armadura: notas do modelo

Feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `armor.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/armor.glb` | original do Tripo, só para referência |

## `armor.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 176.580 bytes (172,4 KiB) |
| Malha | 1.687 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 1024 × 1024, só cor |
| Medidas | 0,90 × 2,25 × 0,90 m, contando o espanador e o penacho. Base em y = 0, centro em x = z = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

Um nó, `armor`, com a origem no centro da base.

- O **elmo** chega a y = 2,04.
- O **pedestal** faz parte da malha. Tem cerca de 0,66 × 0,70 m e o topo em y = 0,225.
- O **espanador** fica em pé, na mão do lado +X.
- O **esconderijo** fica no quarto do general, no andar de cima da mansão. Entre y = 1,00 e 1,50, o corpo tapa quase tudo de quem está atrás. Abaixo de y = 0,80, as pernas da pessoa aparecem entre as canelas da armadura, vistas de frente.

## Ajustes feitos sem crédito

- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo. `side.png` é a original.
- Na primeira versão, a malha passou de 1.633 para 1.469 triângulos. O aço rosado ficou cinza-arroxeado e a fresta do elmo escureceu.
- Em 29/12/2026, a revisão no Blender preservou os 1.469 triângulos e acrescentou 218 para as fendas do elmo, os rebites, o brasão e os adornos do pedestal. A posição, a escala e a silhueta do cavaleiro foram mantidas.
- O aço azulado, os filetes dourados, o penacho vermelho e o amarelo do espanador estão na textura de cor. O jogo usa só essa textura com sombreamento facetado.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 1.450 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b21c-30c4-7f1f-982b-bbadacfdaa80` |
| Modelo | `01a2b21c-a7b9-7c41-b467-14946c1fcbf3` |
| Exportação | `01a2b21d-c219-73eb-8838-2f473db1f5d6` |
