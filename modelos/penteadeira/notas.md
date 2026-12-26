# Penteadeira: notas do modelo

Feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `referencia.png` (frente) e `lado.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `penteadeira.glb` | **o que vai para o jogo** |
| `previa.png` | frente, três quartos, lado e costas |
| `p2-tripo/penteadeira.glb` | como o Tripo exportou; só para referência |

## `penteadeira.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 84.456 bytes (82 KB) |
| Malha | 958 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 1,80 × 1,95 × 0,65 m, contando o espelho e a gaveta; base em y = 0, centro em x = z = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

Um nó, `penteadeira`, com a origem no centro da base.

- **Tampo:** y entre 0,77 e 0,80, livre com x de -0,85 a 0,85 e z de -0,15 a 0,10. No meio ele afunda para 0,77.
- **Frascos:** cabem em x = -0,60, -0,45 e 0,55, com a base em y = 0,79 e z = 0. Testado em imagem.
- **Espelho:** oval, com o centro em (0, 1,33), de x = -0,28 a 0,28 e y = 0,85 a 1,71. A face está em z = -0,248 e a moldura avança até z = -0,206.
- **Rachaduras:** em z = -0,24, com o centro do desenho em y = 1,33, no lugar de 1,40. Testado em imagem, sem girar os riscos.
- **Gaveta:** meio aberta, até z = 0,325.

## Ajustes feitos sem crédito

- O espelho veio sem vidro. Fiz a face lilás e um fundo escuro atrás.
- Tirei duas peças soltas.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo. `lado.png` é a original.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 900 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b21d-769e-767e-994b-07a2277b2e93` |
| Modelo | `01a2b21d-f22d-7c77-93ae-06768309c3f8` |
| Exportação | `01a2b21e-1755-7b77-8016-bcb7e3d24b4a` |
