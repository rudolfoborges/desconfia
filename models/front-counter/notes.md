# Balcão da recepção: notas do modelo

Feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `front-counter.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/front-counter.glb` | como o Tripo exportou; só para referência |

## `front-counter.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 123.524 bytes (121 KB) |
| Malha | 1.095 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 1024 × 1024, só cor |
| Medidas | 4,60 × 0,70 × 1,10 m no tampo; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro em x = z = 0 é o do tampo. O corrimão de latão passa dele e chega a z = 0,385. Um nó só, `front-counter`.

- **Tampo:** plano em y = 1,10, com x de -2,25 a 2,25 e z de -0,33 a 0,32.
- **Frente do corpo:** z = 0,26. O painel pendurado por um prego chega a 0,31.
- **Costas:** têm painéis, porque alguém se esconde ali.

Do código saem o corpo, o tampo, os painéis e o corrimão. Ficam a placa "Volto já", a pilha de cartas e a dentadura, nas posições de hoje (o tampo está na mesma altura).

## Ajustes feitos sem crédito

- O tampo veio caído para a frente. Foi nivelado.
- Um miolo escuro fecha as frestas entre a frente e as colunas.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo. `side.png` é a original.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 1.200 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b432-cfe7-7e42-8359-9bb45b7a1fce` |
| Modelo | `01a2b433-436c-750e-ad52-28f9e4f46c7c` |
| Exportação | `01a2b435-b5ff-79b0-ad74-29b28bca648a` |
