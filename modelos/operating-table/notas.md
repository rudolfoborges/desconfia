# Mesa de cirurgia: notas do modelo

Feito no Tripo com **Smart Mesh P2** em 28/12/2026, a partir de `reference.png` (frente) e `side.png` (lado). Sem ossos de animação.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `operating-table.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/operating-table.glb` | como o Tripo exportou, com 746 triângulos; só para referência |

## `operating-table.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 69.740 bytes (68 KB) |
| Malha | 746 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 2,00 × 1,00 × 0,95 m, sem contar manivela e pedal; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da mesa está em x = z = 0. A manivela sai até x = 1,11 e o pedal até z = 0,62. Medidas em largura × fundura × altura.

- **Topo do colchão:** plano, em **y = 0,951**, em três partes, de x -0,99 a +0,95 e de z -0,46 a +0,44.
- **Embaixo:** vão livre até y ≈ 0,70. O colar da coluna desce até 0,61, em x ±0,21. A coluna fica no meio, e a base, de x -0,47 a 0,46 e z ±0,41.
- **Manivela:** em +x. **Pedal:** em +z.

## Ajustes feitos sem crédito

- As três partes do colchão foram aplainadas na mesma altura.
- Tampo e base tiveram escalas diferentes na fundura, para a coluna não ficar oval.
- As cópias foram com 2,13 de largura e 0,99 de fundura, já com a manivela e o pedal. As originais estão intactas.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2baa7-f5cb-7101-89a0-cc4929045bbe` |
| Modelo | `01a2baa8-5eb3-7565-8ae1-e42e5cfca3ce` |
| Exportação | `01a2baac-2944-7895-ac5b-da4e5b807439` |
