# Lareira do hotel: notas do modelo

Feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `hotel-fireplace.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/hotel-fireplace.glb` | como o Tripo exportou; só para referência |

## `hotel-fireplace.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 139.252 bytes (136 KB) |
| Malha | 1.471 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 1024 × 1024, só cor |
| Medidas | 2,16 × 0,70 × 3,20 m na prateleira; os pilares têm 2,00; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro em x = z = 0 é o da prateleira. As costas ficam em z = -0,35, e o focinho do alce chega a z = 0,52. Um nó só, `hotel-fireplace`.

- **Boca:** x de -0,55 a 0,55 e y de 0 a 1,12. O fundo escuro está em z = -0,335.
- **Prateleira:** topo plano em y = 1,72, com z de -0,35 a 0,33. A borda da frente fica em z = 0,345, e por baixo ela começa perto de y = 1,46.
- **Pilares:** frente em z entre 0,11 e 0,14.
- **Chaminé:** vai até o teto, em y = 3,20.

Do código saem pedra, prateleira, chaminé, fundo da boca, alce e gorro. Ficam a laje, a lenha e as chamas, nas posições de hoje (laje e chamas testadas em imagem). As meias ficam, mas passam para z = 0,36, encostadas na prateleira; hoje elas ficariam no ar.

## Ajustes feitos sem crédito

- A prateleira foi nivelada.
- A boca ganhou um fundo escuro.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo. `side.png` é a original.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 1.500 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b431-03c1-773e-b373-7a52fd46ef16` |
| Modelo | `01a2b432-af17-70dc-84f6-b0f83d4418e3` |
| Exportação | `01a2b435-59ee-74cc-aa81-7010f96f6dc5` |
