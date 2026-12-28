# Pilha de malas: notas do modelo

Feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `suitcases.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/suitcases.glb` | como o Tripo exportou; só para referência |

## `suitcases.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 124.968 bytes (122 KB) |
| Malha | 1.498 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 2,00 × 1,50 × 1,60 m; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da peça está em x = z = 0. Um nó só, `suitcases`.

- **Pilha:** cinco malas. A mão sai da mostarda, na fileira do meio, à direita (+x), perto de (0,57, 0,88, 0,45).
- **Primeiro ponto do porão:** lá a pilha tem 1,80 de largura, e o modelo tem 2,00. Use escala 0,9 em x.

Do código sai tudo.

## Ajustes feitos sem crédito

- Fechei as frestas da mala marrom e da azul e as costas da mostarda.
- Uma correia passava 5 cm do chão. A base foi nivelada.
- A malha foi reduzida para 1.498 triângulos.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo. `side.png` é a original.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 1.400 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b434-1838-7e5e-8135-b240858adf5e` |
| Modelo | `01a2b434-bde8-7ab6-9bdb-4bf3da179467` |
| Exportação | `01a2b435-b9de-7d97-b830-f46da4a7700c` |
