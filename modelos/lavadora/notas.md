# Lavadora: notas do modelo

Feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `referencia.png` (frente) e `lado.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `lavadora.glb` | **o que vai para o jogo** |
| `previa.png` | frente, três quartos, lado e costas |
| `p2-tripo/lavadora.glb` | como o Tripo exportou; só para referência |

## `lavadora.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 70.912 bytes (69 KB) |
| Malha | 343 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 0,80 × 0,72 × 0,95 m; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da peça está em x = z = 0. Um nó só, `lavadora`.

- **Porta:** centro em (0, 0,44), com 0,25 de raio no aro e 0,18 no vidro. O vidro fica em z = 0,317, e o aro, em 0,35.
- **Luzinha:** à direita (+x), em (0,28, 0,79, 0,323). Para dar a cor de cada máquina, ponha a bolinha do código ali.
- **Botão:** (-0,23, 0,79, 0,335).
- **Nada passa de z = 0,36.** A porta que o código desenha em um dos enredos fica na frente do aro, sem encostar (só pelas medidas).

Do código saem o corpo, o painel, a porta e o botão. É uma máquina só: repita a cada 0,80.

## Ajustes feitos sem crédito

- O P2 entregou 560 triângulos. Reduzi para 343 e refiz a textura.
- O branco veio bege. Clareei, e o aro ficou cinza.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo. `lado.png` é a original.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 500 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b435-4892-7124-abfd-945017f748c8` |
| Modelo | `01a2b435-dff8-7c02-8af6-4b4553648ce7` |
| Exportação | `01a2b436-2d66-7e8f-a8cd-9971e1d0c109` |
