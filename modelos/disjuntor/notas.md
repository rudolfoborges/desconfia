# Quadro de luz: notas do modelo

Feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `referencia.png` (frente) e `lado.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `disjuntor.glb` | **o que vai para o jogo** |
| `previa.png` | frente, três quartos, lado e por cima |
| `p2-tripo/disjuntor.glb` | como o Tripo exportou, com textura de 2K; só para referência |

## `disjuntor.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 89.096 bytes (87 KB) |
| Malha | 895 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 1024 × 1024, só cor |
| Medidas | 1,20 × 1,30 × 0,25 m; costas planas em z = -0,125, base em y = 0, centro em x = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

Um nó, `disjuntor`, com a origem no centro da base.

- **Fundo do vão:** liso e escuro em z = -0,073, com x de -0,445 a 0,460 e y de 0,195 a 0,990. A moldura chega a z = 0,09.
- **Chaves:** as quatro do código cabem com x de -0,36 a 0,36, mas por meio centímetro na esquerda. Testadas com o centro em (x, 0,50, -0,02). De lado, a moldura cobre parte da última; mais para a frente, em z = 0,03, ela deve aparecer melhor (não testado).
- **Lâmpada:** testada em (0, 0,86, 0). Na altura de hoje (y = 1,00) ela bateria na moldura.
- **Canos do código:** o topo só chega a y = 1,30 no centro, no arco do raio. Em x = ±0,30 ele fica em y = 1,19: os canos dali precisam descer 0,11 m.

`p2-tripo/disjuntor.glb` exige `EXT_meshopt_compression` e `KHR_mesh_quantization`, e a frente dele está em +X.

## Ajustes feitos sem crédito

- Tirei a face de trás, com sete rebites, e fechei com um plano.
- O modelo veio sem as paredes do vão e com o fundo virado para trás. Fiz os dois de novo.
- O vão foi alargado. Rebites, dobradiças e raio mantêm a proporção.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 1400 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b1f6-f265-7b13-9355-16af9e4adc6e` |
| Modelo | `01a2b1f7-7edb-76d1-a133-af964767688a` |
| Exportação | `01a2b1f8-34ba-7bdf-8cca-fd5e1534e728` |
