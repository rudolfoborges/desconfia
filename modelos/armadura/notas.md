# Armadura: notas do modelo

Feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `referencia.png` (frente) e `lado.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `armadura.glb` | **o que vai para o jogo** |
| `previa.png` | frente, três quartos, lado e costas |
| `p2-tripo/armadura.glb` | como o Tripo exportou; só para referência |

## `armadura.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 171.304 bytes (167 KB) |
| Malha | 1.469 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 1024 × 1024, só cor |
| Medidas | 0,90 × 2,25 × 0,90 m, contando o espanador e o penacho; base em y = 0, centro em x = z = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

Um nó, `armadura`, com a origem no centro da base.

- **Elmo:** topo em y = 2,04.
- **Pedestal:** 0,68 m de lado, com o topo em y = 0,22. O pedestal do código (0,70) sai.
- **Espanador:** em pé, na mão do lado +x.
- **Esconderijo:** entre y = 1,00 e 1,50, o corpo tapa quase tudo de quem está atrás. As canelas são finas: abaixo de y = 0,80, as pernas da pessoa aparecem entre elas, vistas de frente.

## Ajustes feitos sem crédito

- A malha foi de 1.633 para 1.469 triângulos.
- O aço veio rosado. Puxei para o cinza-arroxeado e escureci a fresta do elmo.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo. `lado.png` é a original.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 1.450 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b21c-30c4-7f1f-982b-bbadacfdaa80` |
| Modelo | `01a2b21c-a7b9-7c41-b467-14946c1fcbf3` |
| Exportação | `01a2b21d-c219-73eb-8838-2f473db1f5d6` |
