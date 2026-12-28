# Queijo gigante: notas do modelo

Feito no Tripo com **Smart Mesh P2** em 27/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `giant-cheese.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/giant-cheese.glb` | como o Tripo exportou, com 576 triângulos; só para referência |

## `giant-cheese.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 60.868 bytes (59 KB) |
| Malha | 498 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 0,84 × 0,84 × 0,34 m, mais a cartola, até 0,535 m; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O eixo do queijo é o y, em x = z = 0. A base é fechada. Medidas em largura × fundura × altura.

- **Queijo:** raio de 0,42 e espessura de 0,34, com a cinta vermelha no meio.
- **Cartola:** presa em cima, no centro.
- **Para rolar:** o contorno é um polígono, e o raio varia uns 2 cm fora dos buracos.

Do código sai tudo.

## Ajustes feitos sem crédito

- O Tripo só fez buracos na metade da frente. Os de trás são pintados, para o queijo não ficar careca quando gira.
- Queijo e cartola foram centrados no eixo.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b7b5-f2af-707b-93b6-c76a8fad8942` |
| Modelo | `01a2b7b6-8f0f-7996-a738-aaf7c66cbbf3` |
| Exportação | `01a2b7b7-d0fe-7dd7-9b0e-3b05694c0774` |
