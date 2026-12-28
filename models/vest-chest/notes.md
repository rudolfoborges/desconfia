# Baú dos coletes: notas do modelo

Feito no Tripo com **Smart Mesh P2** em 27/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `vest-chest.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/vest-chest.glb` | como o Tripo exportou, com 533 triângulos; só para referência |

## `vest-chest.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 71.264 bytes (70 KB) |
| Malha | 481 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 1,40 × 0,64 × 0,80 m no corpo; os coletes passam 8 cm na frente; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da peça está em x = z = 0. Medidas em largura × fundura × altura.

- **Lugar da placa:** frente lisa com y de 0,18 a 0,47, em z entre 0,257 e 0,270. Uma placa de 0,80 × 0,28 em (0, 0,33, 0,283) foi testada em imagem. A do código, de 0,30, encosta na moldura de baixo.
- **Tampa:** entreaberta, com três coletes laranja para fora. O mais saliente chega a z = 0,389.
- **Costas:** duas dobradiças, até z = -0,335.

Do código sai tudo, menos a placa.

## Ajustes feitos sem crédito

- As duas dobradiças que o Tripo pôs em cima da tampa saíram, e as marcas delas também.
- As dobradiças de trás foram refeitas em blocos. O Tripo tinha feito uma só.
- A alça de corda é pintada. A da esquerda tinha saído apagada, e virou cópia da direita.
- A sombra de uma fita foi apagada da frente.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b7b6-e216-7327-aacd-1c741a8b5cf5` |
| Modelo | `01a2b7b7-75df-7b9b-bae7-3fd0881a12e7` |
| Exportação | `01a2b7b7-f8e6-752d-a6c2-8f69770fdf31` |
