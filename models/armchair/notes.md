# Poltrona: notas do modelo

Feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `armchair.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/armchair.glb` | como o Tripo exportou; só para referência |

## `armchair.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 79.392 bytes (78 KB) |
| Malha | 872 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 0,90 × 1,00 × 0,90 m; base em y = 0, centro em x = z = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

Um nó, `armchair`, com a origem no centro da base.

- **Assento:** y entre 0,31 e 0,34, mais baixo que o do sofá.
- **Mola:** sai do meio do assento, com a ponta em (0,03, 0,47, 0,29).
- **Braços:** até y = 0,51.

## Ajustes feitos sem crédito

- Só escala e textura. A malha veio pronta.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo. `side.png` é a original.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 850 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b21c-38b1-7ebf-8acb-cf399b51c24b` |
| Modelo | `01a2b21c-c024-71f0-ab3f-2098d4975d65` |
| Exportação | `01a2b21d-c47e-7af8-823f-1241b2acc0a6` |
