# Luminária de pé: notas do modelo

Feito no Tripo com **Smart Mesh P2** em 28/12/2026, a partir de `reference.png` (frente) e `side.png` (lado). Sem ossos de animação.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `surgical-lamp.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/surgical-lamp.glb` | como o Tripo exportou, com 746 triângulos; só para referência |

## `surgical-lamp.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 66.284 bytes (65 KB) |
| Malha | 700 triângulos, 2 nós (`surgical-lamp` 270 e `head` 430), 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 0,64 × 0,50 × 2,03 m; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da peça está em x = z = 0. Medidas em largura × fundura × altura.

Os dois nós são irmãos.

| Nó | Origem |
| --- | --- |
| `surgical-lamp` | (0, 0, 0), base e haste |
| `head` | (0, 1,76, 0), no centro da cúpula |

- **Lente:** plana, virada para +z. Centro em **(0, 1,753, 0,173)**, que é (0, -0,007, 0,173) em relação a `head`, e raio **0,175**. A borda vai até z = 0,19.
- **Base:** 0,50 de diâmetro. A haste entra na cúpula até y = 1,53.
- **Conferido com a cabeça girada** 0,5 para baixo e 0,6 para o lado: a haste continua dentro da cúpula.

## Ajustes feitos sem crédito

- A ponta torta da haste foi alinhada com o centro da base, para a cabeça girar no lugar.
- A cúpula foi reduzida em 8%, para a altura total ficar perto de 2,00.
- As pontas do lenço ganharam avesso.
- Redução de triângulos, com desvio máximo de 2,5 cm no lenço.
- As cópias que foram para o Tripo não foram esticadas. As originais estão intactas.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2baa8-c8b8-7cdf-850c-5006ff9cb2a9` |
| Modelo | `01a2baa9-45a7-7dd6-8d63-c78ba54a48f3` |
| Exportação | `01a2baac-2b99-7a59-8f83-b2f591f37c16` |
