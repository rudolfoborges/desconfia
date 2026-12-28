# Mesa: notas do modelo

Feito no Tripo com **Smart Mesh P2** em 26/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `table.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/table.glb` | como o Tripo exportou; só para referência |

## `table.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 51.744 bytes (51 KB) |
| Malha | 500 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 1,80 × 1,20 × 0,80 m; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da peça está em x = z = 0. Um nó só, `table`. Medidas em largura × fundura × altura.

- **Tampo:** plano em y = 0,80, livre de ponta a ponta.
- **Vão embaixo:** livre até o saiote, em y = 0,622. As pernas ficam nos cantos, com |x| acima de 0,63 e |z| acima de 0,32.
- **Piada:** uma perna saiu curta e está apoiada em um tijolo, na frente, à direita.

Do código sai tudo, menos a vela.

## Ajustes feitos sem crédito

- O tampo foi nivelado em y = 0,80.
- A primeira referência saiu em perspectiva. Foi refeita antes de gastar crédito no Tripo.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 500 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b483-867a-7ae7-b4e3-9812529fa392` |
| Modelo | `01a2b484-09df-77ec-bf52-34be2a00f331` |
| Exportação | `01a2b485-5820-7df4-afbf-2725e56badb7` |
