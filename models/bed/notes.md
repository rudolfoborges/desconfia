# Cama: notas do modelo

Feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `bed.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/bed.glb` | original do Tripo, só para referência |

## `bed.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 195.992 bytes (191,4 KiB) |
| Malha | 1.699 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 1024 × 1024, só cor |
| Medidas | 2,20 × 1,75 × 2,30 m. Base em y = 0, centro em x = z = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

Um nó, `bed`, com a origem no centro da base. A mansão usa a mesma cama nos quartos da condessa e do general, em sentidos opostos.

- O **colchão** tem o topo plano em y ≈ 0,716 m nos dois pontos de apoio. Nas coordenadas locais da cama, a pista da condessa fica em x = −0,50 e z = 0,55. A do general fica em x = 0,50 e z = −0,05.
- Os **travesseiros** chegam a y = 0,948 m e ocupam a faixa de z = −0,992 a −0,447 m.
- A **peseira** começa a 0,291 m do chão. A travessa chega a 0,643 m e as bolas dos pés a 0,774 m.
- O **esconderijo** fica no quarto da condessa. A câmera fica a 0,22 m do chão, com avanço de 0,05 m (`web/src/mansion.ts`). A altura de 0,30 m na planta do servidor é a do ponto de interação.

## Ajustes feitos sem crédito

- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo. `side.png` é a original.
- Na primeira versão, a colcha lisa ganhou retalhos e a cabeceira ganhou o painel da frente com tábuas pintadas. A peseira foi alargada para acompanhar a cabeceira e o fundo do colchão ficou escuro.
- Em 29/12/2026, a revisão no Blender preservou os 1.449 triângulos anteriores e acrescentou 250. A cabeceira torta ganhou uma lua sonolenta, estrelas em relevo e um painel no verso. A peseira ganhou um losango e estrelas.
- Os veios da madeira, os filetes dourados, as faixas nas fronhas e os bordados da colcha ficam na textura de cor. O jogo usa essa textura com sombreamento facetado.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 1.400 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b219-cb6e-7648-a175-88fbda0df887` |
| Modelo | `01a2b21a-a383-7d5b-93dc-245b3c0cdefb` |
| Exportação | `01a2b21d-bd55-7341-a060-233ddd0be8fc` |
