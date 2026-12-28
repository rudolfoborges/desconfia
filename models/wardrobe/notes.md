# Armário: notas do modelo

Móvel feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `reference.png` (frente) e `side.png` (lado). Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `wardrobe.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/wardrobe.glb` | como o Tripo exportou, com textura de 2K; só para referência |

## `wardrobe.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 245.124 bytes (239 KB) |
| Malha | 3.568 triângulos, 1 nó (`wardrobe`), 1 material |
| Textura | 1 JPEG embutido, 1024 × 1024, só cor |
| Medidas | 1,10 × 2,30 × 0,90 m, com os puxadores; base em y = 0, centro em x = z = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

As frestas são rebaixos com fundo escuro, e não furos: não dá para ver através delas. As portas não abrem; o móvel treme inteiro.

`p2-tripo/wardrobe.glb` exige `EXT_meshopt_compression` e `KHR_mesh_quantization`, e a frente dele está em +X.

## Ajustes feitos sem crédito

- Largura e profundidade esticadas em 12% e 7% para chegar às medidas pedidas.
- O fundo das frestas ficou de uma cor escura só, porque a textura tinha manchas de madeira.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa.

| Etapa | ID |
| --- | --- |
| Vistas geradas pelo Tripo, sem custo e não usadas | `01a2b144-4ce2-774c-8abd-25ef43650cdd` |
| Smart Mesh P2 | `01a2b147-a58e-7eb2-9ffd-dcaa3a6c99a3` |
| Modelo | `01a2b148-4c07-7ce5-9986-53b26a1ae25b` |
| Exportação | `01a2b148-a3f0-7e48-a895-59c100603a41` |
