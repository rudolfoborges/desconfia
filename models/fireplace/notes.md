# Lareira: notas do modelo

Feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `fireplace.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/fireplace.glb` | original do Tripo, só para referência |

## `fireplace.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 173.896 bytes (169,8 KiB) |
| Malha | 1.618 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 1024 × 1024, só cor |
| Medidas | 1,60 × 2,00 × 0,58 m. Base em y = 0, centro em x = z = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

A lareira do hall da mansão é uma peça estática. O nó `fireplace` tem a origem no centro da base.

- A **boca** fica livre entre x = −0,53 e 0,50 m. Os dentes descem até y = 1,37 m. No meio, a abertura chega a 1,50 m. O fundo fica em z = −0,262 m.
- A **prateleira** tem o tampo plano em y = 2,00 m. O ponto de apoio permanece livre.
- O jogo desenha a chaminé, a laje, a lenha, as brasas, a vela e a meia em `web/src/furniture.ts`. A camada de fuligem cobre o fundo de tijolos durante a partida.

## Ajustes feitos sem crédito

- As duas vistas foram esticadas por script antes de ir para o Tripo. `side.png` é a original.
- Na primeira versão, 336 faces viradas para dentro deram lugar ao plano das costas. A boca foi alargada para cerca de 1 m e ganhou um forro escuro.
- Em 29/12/2026, a revisão no Blender manteve os 856 triângulos da peça e acrescentou 762 para os olhos, as sobrancelhas, o monóculo com corrente e os adornos da prateleira e das laterais.
- A pedra mais clara, o reflexo das brasas, os veios da madeira, os filetes dourados e a restauração de ouro no dente estão na textura de cor. O jogo usa sombreamento facetado.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 1.200 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b219-c76a-738e-b914-3256e8dbbd86` |
| Modelo | `01a2b21a-8ce9-7f39-b885-e599bc5db97a` |
| Exportação | `01a2b21d-7b8a-713c-bcd1-752b9884137c` |
