# Vela: notas do modelo

Feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `reference.png` (só a frente). Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `candle.glb` | **o que vai para o jogo** |
| `preview.png` | quatro vistas |
| `p2-tripo/candle.glb` | como o Tripo exportou, com textura de 2K; só para referência |

## `candle.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 66.508 bytes (65 KB) |
| Malha | 650 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 0,16 × 0,34 × 0,15 m; base em y = 0, centro em x = z = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

Um nó, `candle`, com a origem no centro da base.

- **Ponta do pavio: (0,010, 0,340, 0,001).** O pavio sai da cera em y = 0,30.
- Chama testada em imagem: cone de 0,03 × 0,10 m com o centro em (0,010, 0,375, 0,001). O pavio aparece um pouco por baixo.
- A borda da cera chega a y = 0,324, acima do pé do pavio: uma chama menor pode sumir atrás dela.

`p2-tripo/candle.glb` exige `EXT_meshopt_compression` e `KHR_mesh_quantization`, e a frente dele está em +X.

## Ajustes feitos sem crédito

- Largura e profundidade reduzidas em 13% em relação à altura, para dar os 0,16 m pedidos.
- Tirei uma peça solta sem área.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 700 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b1f6-5c14-7972-b419-27267c292031` |
| Modelo | `01a2b1f6-c24f-755d-a727-94c2d094dfc2` |
| Exportação | `01a2b1f7-0886-758b-aa25-ed6d65cc45af` |
