# Freezer: notas do modelo

Feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `freezer.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/freezer.glb` | como o Tripo exportou; só para referência |

## `freezer.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 91.460 bytes (89 KB) |
| Malha | 878 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 1,85 × 0,85 × 0,95 m na tampa; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro em x = z = 0 é o da tampa. O puxador e a manga passam dela e chegam a z = 0,52. Um nó só, `freezer`.

- **Placa:** a frente, à esquerda, é plana em z = 0,367, com x de -0,75 a -0,05 e y de 0,20 a 0,65. A placa do código entra em (-0,45, 0,50, 0,373), testada em imagem. Hoje ela está em z = 0,431 e ficaria no ar.
- **Tampa:** topo em y entre 0,935 e 0,95.
- **Manga:** à direita (+x), pendurada para fora da tampa.

Do código sai tudo, menos a placa.

## Ajustes feitos sem crédito

- O branco veio bege. Clareei a textura, azulei o gelo e limpei o lugar da placa.
- Um miolo da cor do gelo fecha a fresta entre a tampa e o corpo.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo. `side.png` é a original.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 900 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b432-d575-7125-9362-f66986e4f978` |
| Modelo | `01a2b433-6997-7e17-8b60-d128b04ed944` |
| Exportação | `01a2b435-b735-7275-afbf-7765fdb74391` |
