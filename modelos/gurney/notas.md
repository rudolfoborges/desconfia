# Maca: notas do modelo

Feito no Tripo com **Smart Mesh P2** em 28/12/2026, a partir de `front.png` (frente) e `side.png` (`reference.png` é o desenho de três quartos). Sem ossos de animação.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `gurney.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/gurney.glb` | como o Tripo exportou, com 870 triângulos; só para referência |

## `gurney.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 90.880 bytes (89 KB) |
| Malha | 870 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 2,00 × 0,75 × 0,88 m; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da peça está em x = z = 0. Medidas em largura × fundura × altura.

- **Frente:** grade e cintas em +z, travesseiro em -x.
- **Topo do colchão:** plano, em **y = 0,741**, de x -0,92 a +0,92 e de z -0,30 a +0,23. O travesseiro vai até x ≈ -0,50 e chega a 0,88.
- **Vão livre embaixo:** de y = 0 até **0,50**.
- **Cintas:** pendem só na frente, até z = 0,374. A primeira vai de x -0,51 a -0,39 e desce até y 0,29; a segunda, de 0,20 a 0,31 e até y 0,10.
- **Grade:** x ±0,79, até y 0,73, com a face da frente em z = 0,323.
- **Placas que o código põe na lateral** (0,86 × 0,20): atrás, cabem em z = -0,385, y = 0,50. Na frente, a placa cobre a segunda cinta em z = 0,385; para caber entre as duas cintas, a largura precisa cair para 0,56, com o centro em x = -0,10.

Do código saem, em `web/src/hospital-furniture.ts`, o carrinho, o colchão e o travesseiro. As saias de lençol e o volume sob o lençol não existem no modelo: ficam no código se a cena precisar deles. Em `web/src/hospital-ram.ts` ficam o balde da frente, as barras de empurrar e as placas. Em `web/src/hospital-sleepwalker.ts`, `BED` passa de 0,86 para 0,74 se aquela maca usar este modelo.

## Ajustes feitos sem crédito

- As alturas do estrado, da grade e do colchão foram acertadas por script para as medidas pedidas.
- O topo do colchão foi aplainado. A malha é a do Tripo, sem simplificar.
- As cópias das duas vistas que foram para o Tripo foram esticadas por script para a proporção pedida. As originais estão intactas.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2ba95-1a26-7dde-a78b-15bcf374b7d1` |
| Modelo | `01a2ba95-9bc5-78e2-804b-be5a9b979284` |
| Exportação | `01a2ba96-d847-7da0-b768-de52048d9469` |
