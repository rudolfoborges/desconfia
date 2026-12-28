# Cesto de roupa suja: notas do modelo

Feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `basket.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/basket.glb` | como o Tripo exportou; só para referência |

## `basket.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 129.544 bytes (127 KB) |
| Malha | 1.448 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 1,40 × 1,20 × 0,90 m; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da peça está em x = z = 0. Um nó só, `basket`.

- **Borda:** perto de y = 0,60. A roupa sobe até 0,90.
- **Cueca de coração:** na frente, com x de -0,30 a 0,32 e y de 0,22 a 0,62. A meia azul fica à esquerda dela.

Do código sai tudo, inclusive a cueca e os corações.

## Ajustes feitos sem crédito

- A cueca veio lisa. Pintei os cinco corações da referência.
- A roupa de trás veio borrada. Cada peça ganhou a sua cor.
- Um fundo escuro fecha as frestas junto da borda.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo. `side.png` é a original.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 1.400 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b434-1ef8-7764-be4a-56803187115e` |
| Modelo | `01a2b434-b48c-7d9a-94f3-57a330af2ea0` |
| Exportação | `01a2b435-bb0e-71b3-93b5-58a0643337bf` |
