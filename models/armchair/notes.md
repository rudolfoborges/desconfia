# Poltrona: notas do modelo

Feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `armchair.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/armchair.glb` | original do Tripo, só para referência |

## `armchair.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 101.972 bytes (99,6 KiB) |
| Malha | 1.394 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 0,90 × 1,00 × 0,90 m. Base em y = 0, centro em x = z = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

Um nó, `armchair`, com a origem no centro da base. A poltrona fica na biblioteca da mansão, perto do cofre.

- O **assento** fica entre y = 0,31 e 0,34, mais baixo que o do sofá.
- A **mola** sai do rasgo no assento e dá três voltas contínuas. O centro da ponta fica em (−0,009, 0,573, 0,306).
- Os **braços** chegam a y = 0,51. O remendo xadrez fica à esquerda de quem olha a poltrona de frente.

## Ajustes feitos sem crédito

- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo. `side.png` é a original.
- A primeira versão manteve os 872 triângulos do Tripo e ajustou a escala e a textura.
- Em 29/12/2026, a revisão no Blender trocou os três pedaços da mola por uma hélice contínua e refez os botões. O enchimento, as abas do rasgo e os rebites ganharam relevo. A estrutura, o encosto torto e as medidas externas foram preservados.
- As costuras em losango, o remendo, os veios da madeira e os filetes dourados ficam na textura de cor. O jogo usa essa textura com sombreamento facetado.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 850 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b21c-38b1-7ebf-8acb-cf399b51c24b` |
| Modelo | `01a2b21c-c024-71f0-ab3f-2098d4975d65` |
| Exportação | `01a2b21d-c47e-7af8-823f-1241b2acc0a6` |
