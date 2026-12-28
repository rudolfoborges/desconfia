# Carrinho de remédios: notas do modelo

Feito no Tripo com **Smart Mesh P2** em 28/12/2026, a partir de `reference.png` (frente) e `side.png` (lado). Sem ossos de animação.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `medicine-cart.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/medicine-cart.glb` | como o Tripo exportou, com 1.316 triângulos; só para referência |

## `medicine-cart.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 96.688 bytes (94 KB) |
| Malha | 1.200 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 1,05 × 0,52 × 1,12 m, com a alça; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da peça está em x = z = 0. Medidas em largura × fundura × altura.

- **Bandeja de cima:** vazia, com o fundo em **y ≈ 0,99** e a borda em 1,03. Área livre de x -0,30 a 0,45 e z -0,16 a 0,15.
- **Alça:** em -x.
- **Nas outras bandejas:** cinco frascos sem rótulo, balde e pato. Fazem parte da mesma malha.

## Ajustes feitos sem crédito

- Bandeja de cima nivelada: a borda da frente estava 5 cm mais baixa.
- Pontas das duas bandejas de baixo e fundo do balde fechados, onde faltava malha.
- Redução leve de triângulos, com desvio máximo perto de 1 cm.
- As cópias das duas vistas que foram para o Tripo foram esticadas por script para a proporção pedida. As originais estão intactas.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2baaa-9493-72d9-b47a-2a1c93c8942d` |
| Modelo | `01a2baab-22db-7861-bc4b-0636d489d655` |
| Exportação | `01a2baac-318f-7921-906e-2683253a7b46` |
