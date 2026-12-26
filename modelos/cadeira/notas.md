# Cadeira: notas do modelo

Feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `referencia.png` (frente) e `lado.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `cadeira.glb` | **o que vai para o jogo** |
| `previa.png` | frente, três quartos, lado e costas |
| `p2-tripo/cadeira.glb` | como o Tripo exportou; só para referência |

## `cadeira.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 51.192 bytes (50 KB) |
| Malha | 250 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 0,46 × 1,09 × 0,46 m; base em y = 0, centro em x = z = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

Um nó, `cadeira`, com a origem no centro da base.

- **Almofada:** y entre 0,43 e 0,46.
- **Encosto:** atrás, em z = -0,20.
- **Em volta da mesa:** a frente é +Z. Para o encosto cair onde está hoje, ponha o centro da cadeira a uns 0,18 m para dentro da borda da mesa. No lado +z da mesa, gire `Math.PI` (não testado).
- As oito cópias podem dividir a mesma geometria e o mesmo material.

## Ajustes feitos sem crédito

- A malha foi de 438 para 250 triângulos, com a textura refeita sobre a malha nova.
- A madeira foi clareada.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo. `lado.png` é a original.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 500 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b21a-ea60-768b-8fe3-486c74965ca0` |
| Modelo | `01a2b21b-7110-7121-83cf-b3427c6802e9` |
| Exportação | `01a2b21d-bfc0-7624-ae1b-8089caa4aa68` |
