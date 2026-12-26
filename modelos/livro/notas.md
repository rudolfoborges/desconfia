# Livro: notas do modelo

Feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `referencia.png` (capa), `lado.png` (páginas) e `lombada.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `livro.glb` | **o que vai para o jogo** |
| `previa.png` | claro como vem no arquivo e, no fim, com uma tinta de teste |
| `p2-tripo/livro.glb` | como o Tripo exportou, com textura de 2K; só para referência |

## `livro.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 52.524 bytes (51 KB) |
| Malha | 700 triângulos, 2 nós, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 0,26 × 0,36 × 0,10 m; base em y = 0, centro em x = z = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

| Nó | Triângulos | O que tem |
| --- | --- | --- |
| `capa` | 377 | capa, contracapa e lombada, em couro quase branco |
| `miolo` | 323 | páginas e as quatro cantoneiras douradas |

- As duas origens ficam em (0, 0, 0). A lombada está à esquerda de quem olha (−x).
- **Tinta:** multiplique a cor só no material de `capa`. Os dois nós dividem o material do arquivo: clone antes de tingir. Testado em imagem com cinco cores, sem manchar páginas nem ouro.

`p2-tripo/livro.glb` exige `EXT_meshopt_compression` e `KHR_mesh_quantization`, e a frente dele está em +X.

## Ajustes feitos sem crédito

- A lombada da referência saiu marrom. Clareei a imagem por script, sem gerar outra.
- O modelo veio em uma peça só. A divisão em nós foi feita por script, pela cor e pela posição.
- A textura do Tripo borrou nas costas. Refiz a textura a partir das três imagens de referência.
- A malha foi de 828 para 700 triângulos.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 800 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b1f4-279f-7aa9-b309-31d7f6c89e93` |
| Modelo | `01a2b1f4-9d39-7a50-9b1e-222235ac325f` |
| Exportação | `01a2b1f5-e29c-7abe-9ef4-7cd7387d44e9` |
