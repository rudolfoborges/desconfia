# Lareira: notas do modelo

Feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `fireplace.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/fireplace.glb` | como o Tripo exportou; só para referência |

## `fireplace.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 78.868 bytes (77 KB) |
| Malha | 856 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 1024 × 1024, só cor |
| Medidas | 1,60 × 2,00 × 0,58 m; base em y = 0, centro em x = z = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

Um nó, `fireplace`, com a origem no centro da base.

- **Boca livre:** x de -0,53 a 0,50. Em y, de 0,01 a 1,37 embaixo dos dentes e até 1,50 no meio. O fundo está em z = -0,262.
- **Prateleira:** topo plano em y = 2,00, com x de -0,75 a 0,75 e z de -0,20 a 0,20. Por baixo, ela começa em y = 1,75; a borda da frente fica em z = 0,285.
- **Pedra da frente:** z entre 0,13 e 0,18.

Posições testadas em imagem para o que o código põe:

| Enfeite | Onde |
| --- | --- |
| Chaminé | como hoje; topo da peça em y = 2,00 |
| Vela | base em (-0,67, 2,00, 0). Em x = -0,55 ela encosta na chaminé |
| Meia | (0,62, 1,61, 0,20), pendurada embaixo da prateleira. Na posição de hoje, ela ficaria no ar |
| Lenha e brasas | como hoje, um pouco mais baixas: lenha em y = 0,09, brasas em y = 0,20 |

A peça não tem laje no chão. A laje do código (0,08 de altura) cobre só o pé da boca.

## Ajustes feitos sem crédito

- As costas vieram com 336 faces viradas para dentro. Saíram, e um plano fechou a parte de trás.
- A boca foi alargada para 1 m e ganhou um forro escuro e limpo.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo. `side.png` é a original.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 1.200 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b219-c76a-738e-b914-3256e8dbbd86` |
| Modelo | `01a2b21a-8ce9-7f39-b885-e599bc5db97a` |
| Exportação | `01a2b21d-7b8a-713c-bcd1-752b9884137c` |
