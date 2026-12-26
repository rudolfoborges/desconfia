# Banheira: notas do modelo

Feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `referencia.png` (frente) e `lado.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `banheira.glb` | **o que vai para o jogo** |
| `previa.png` | frente, três quartos, lado e costas |
| `p2-tripo/banheira.glb` | como o Tripo exportou; só para referência |

## `banheira.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 97.796 bytes (96 KB) |
| Malha | 1.248 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 2,20 × 1,00 × 1,20 m, contando a torneira; base em y = 0, centro em x = z = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

Um nó, `banheira`, com a origem no centro da base.

- **Borda:** y entre 0,56 e 0,65.
- **Fundo por dentro:** y = 0,26.
- **Torneira:** no lado +x, até y = 1,00.
- **Água em y = 0,43:** o retângulo de hoje (1,88 × 0,88) fura a louça nos cantos. Um retângulo de 1,44 × 0,66 cabe, testado em imagem, mas deixa uma folga. Para encostar na louça, use este contorno, em [x, z]:

```
[0.95,0],[0.74,0.31],[0.39,0.39],[0.17,0.40],[0,0.39],[-0.16,0.39],[-0.38,0.38],[-0.81,0.33],
[-0.97,0],[-0.85,-0.35],[-0.40,-0.40],[-0.17,-0.41],[0,-0.41],[0.17,-0.40],[0.40,-0.40],[0.85,-0.35]
```

- **Pato:** cabe na posição de hoje, (-0,40, 0,51, 0,10).

## Ajustes feitos sem crédito

- As patas vieram fora dos cantos. Pus uma em cada canto, cada uma virada para um lado.
- Uma mancha branca no fundo virou o ralo.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo. `lado.png` é a original.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 1.200 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b21a-aae5-71d5-94cd-482076fd29a1` |
| Modelo | `01a2b21b-2f6b-72fa-acc4-ae51d84e683d` |
| Exportação | `01a2b21d-be86-7adc-8e75-affedbffc350` |
