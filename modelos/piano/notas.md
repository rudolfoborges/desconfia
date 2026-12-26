# Piano: notas do modelo

Feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `referencia.png` (frente) e `lado.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `piano.glb` | **o que vai para o jogo** |
| `previa.png` | frente, três quartos, lado e costas |
| `p2-tripo/piano.glb` | como o Tripo exportou; só para referência |

## `piano.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 121.316 bytes (118 KB) |
| Malha | 1.168 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 1024 × 1024, só cor |
| Medidas | 2,00 × 1,10 × 1,25 m; base em y = 0, centro em x = z = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

Um nó, `piano`, com a origem no centro da base.

- **Tampo:** plano em y = 1,10, de ponta a ponta, com z de -0,62 a -0,10. Dali para a frente ele cai até y = 1,05.
- **Teclas:** y entre 0,46 e 0,54, com z de 0,38 a 0,60. Faltam três. É mais baixo que o teclado de hoje (0,75).
- **Frente do corpo, acima das teclas:** z entre 0,21 e 0,24.

Posições testadas em imagem para o que o código põe:

| Enfeite | Onde |
| --- | --- |
| Vela | base em (0,70, 1,10, -0,25), como hoje |
| Caveira | (-0,50, 1,23, -0,25), como hoje |
| Partitura | (0, 0,76, 0,27), testada em pé. Na posição de hoje, ela some dentro do corpo |

## Ajustes feitos sem crédito

- A madeira veio vinho. Passei para roxo quase preto, sem mexer em teclas e pedais.
- O tampo veio ondulado. A metade de trás foi nivelada.
- Repintei manchas claras no tampo e nas costas.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo. `lado.png` é a original.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 1.400 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b21a-efa1-748e-9474-9a3f4ec9a171` |
| Modelo | `01a2b21b-7b72-7d80-b50b-db9d7f49f9c1` |
| Exportação | `01a2b21d-c0ea-7d7b-835b-ada96354883e` |
