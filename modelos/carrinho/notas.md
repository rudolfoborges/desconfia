# Carrinho de malas: notas do modelo

Feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `referencia.png` (frente) e `lado.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `carrinho.glb` | **o que vai para o jogo** |
| `previa.png` | frente, três quartos, lado e costas |
| `p2-tripo/carrinho.glb` | como o Tripo exportou; só para referência |

## `carrinho.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 127.976 bytes (125 KB) |
| Malha | 1.500 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 1,60 × 0,90 × 1,70 m; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da peça está em x = z = 0. Um nó só, `carrinho`.

- **Plataforma:** y = 0,29.
- **Palmeira:** em cima da mala vinho, à direita de quem olha (+x), de cachecol. As folhas aparecem dos dois lados.

Do código sai tudo: o modelo já traz as malas e a palmeira.

## Ajustes feitos sem crédito

- As folhas da palmeira vieram com um lado só. Ganharam o verso.
- A malha caiu de 1.555 para 1.500 triângulos.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo. `lado.png` é a original.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 1.450 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b431-1206-7e04-a913-da293971838c` |
| Modelo | `01a2b431-a385-7cbe-9025-fa34b8615090` |
| Exportação | `01a2b435-b4cb-7534-8bf1-4fef49dd6f77` |
