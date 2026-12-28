# Caixa: notas do modelo

Feito no Tripo com **Smart Mesh P2** em 27/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `crate.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/crate.glb` | como o Tripo exportou, com 497 triângulos; só para referência |

## `crate.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 21.416 bytes (21 KB) |
| Malha | 170 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 1,60 × 1,60 × 1,60 m; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da peça está em x = z = 0. Medidas em largura × fundura × altura.

- **Tampo:** plano em y = 1,60, de ponta a ponta.
- **Etiquetas:** os quatro lados têm um painel plano a 0,745 do centro (5,5 cm para dentro), com 1,12 de largura e y de 0,24 a 1,35. Uma etiqueta de 0,96 × 0,42 em y = 0,88 e z = 0,75 foi testada em imagem. Em outra escala, z = 0,469 × a largura.
- **Fundo:** sem faces, porque fica no chão.

Do código sai tudo, menos as etiquetas.

## Ajustes feitos sem crédito

- O modelo do Tripo veio com o tampo rebaixado e sem painel em dois lados. A caixa foi refeita por script, e a frente e o tampo do Tripo viraram a textura dela.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b7b3-d5c2-71b6-8151-b7ed0c245e67` |
| Modelo | `01a2b7b4-6588-7183-ae82-ef0ce152d967` |
| Exportação | `01a2b7b7-c918-7643-bef7-c3556d497a39` |
