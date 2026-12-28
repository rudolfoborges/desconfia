# Carta: notas do modelo

Feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `letter.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/letter.glb` | como o Tripo exportou, com textura de 2K; só para referência |

## `letter.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 34.808 bytes (34 KB) |
| Malha | 300 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 0,34 × 0,24 × 0,03 m; centro na origem |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

Um nó, `letter`, com a origem no centro.

- As costas são lisas, em z = -0,015. O lacre é a parte mais alta, em z = 0,015.

`p2-tripo/letter.glb` exige `EXT_meshopt_compression` e `KHR_mesh_quantization`, e a frente dele está em +X.

## Ajustes feitos sem crédito

- Textura refeita a partir da referência, que é mais nítida que a do Tripo.
- A malha foi de 454 para 300 triângulos.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 500 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b1f6-6411-78b5-83cf-2c1619ad8f44` |
| Modelo | `01a2b1f6-e954-78b1-8e67-e79f298f34f0` |
| Exportação | `01a2b1f7-5f34-73be-9646-399b8d44ae8b` |
