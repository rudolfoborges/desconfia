# Banheira: notas do modelo

Feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `bathtub.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/bathtub.glb` | original do Tripo, só para referência |

## `bathtub.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 194.504 bytes (189,9 KiB) |
| Malha | 1.793 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 2,20 × 1,00 × 1,20 m, contando a torneira. Base em y = 0, centro em x = z = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

A banheira do banheiro da mansão é uma peça estática. O nó `bathtub` tem a origem no centro da base.

- A **louça** mantém o contorno irregular da borda. O fundo interno fica em y = 0,255 m. A torneira do lado +X chega a y = 1,00 m.
- A **planta** usa 0,65 m de altura. Em `web/src/furniture.ts`, o jogo desenha a água em y = 0,43 m com um contorno de 12 pontos e acrescenta o pato. O interior fica livre.
- A **câmera do esconderijo** fica a 0,78 m do chão, conforme `nooks` em `web/src/mansion.ts`. Os adornos ficam fora da linha de visão.

## Ajustes feitos sem crédito

- As duas vistas foram esticadas por script antes de ir para o Tripo. `side.png` é a original.
- A primeira versão reposicionou as quatro patas e transformou uma mancha no fundo em ralo.
- Em 29/12/2026, a revisão no Blender recolheu as pontas das patas que atravessavam o fundo. A louça e a torneira mantêm a geometria original. Os cílios, as pálpebras, as sobrancelhas, a boca de soprano e as bolhas acrescentam 545 triângulos.
- A textura de cor traz o esmalte pérola e turquesa, as lascas, os filetes dourados e os reflexos das bolhas. O jogo usa sombreamento facetado.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 1.200 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b21a-aae5-71d5-94cd-482076fd29a1` |
| Modelo | `01a2b21b-2f6b-72fa-acc4-ae51d84e683d` |
| Exportação | `01a2b21d-be86-7adc-8e75-affedbffc350` |
