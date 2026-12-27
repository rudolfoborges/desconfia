# Bar do convés: notas do modelo

Feito no Tripo com **Smart Mesh P2** em 27/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `deck-bar.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/deck-bar.glb` | como o Tripo exportou, com 1.441 triângulos; só para referência |

## `deck-bar.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 144.168 bytes (141 KB) |
| Malha | 1.489 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 1024 × 1024, só cor |
| Medidas | 2,65 × 1,26 × 2,80 m com o telhado; balcão de 2,37 × 1,16 m; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da peça está em x = z = 0. Medidas em largura × fundura × altura.

- **Balcão:** plano em y = 1,15, com x de -1,17 a 1,20 e z de -0,58 a 0,58.
- **Letreiro:** faixa azul lisa na frente, em z = 0,489, com y de 0,46 a 0,78 e x de -1,10 a 1,10. O letreiro de 1,70 × 0,30 vai em (0, 0,62, 0,50).
- **Em cima do balcão:** um coco, com x de -1,03 a -0,76, e garrafas, com x de 0,61 a 1,08. O meio está livre: a fruteira cabe em (-0,40, 1,15, 0,20).

Do código sai tudo, menos o letreiro.

## Ajustes feitos sem crédito

- O telhado ganhou palha atrás e forro por baixo.
- O balcão foi nivelado em y = 1,15.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b7b2-a571-7ec4-9188-c993fbb514ad` |
| Modelo | `01a2b7b3-3850-70e2-9aa3-189f1f2b1ab3` |
| Exportação | `01a2b7b7-c504-70c1-8aee-0f8066b7e936` |
