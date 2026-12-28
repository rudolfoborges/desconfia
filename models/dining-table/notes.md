# Mesa de jantar: notas do modelo

Feito por script em 26/12/2026, a partir da mesa (`models/table/table.glb`). **Não gastou crédito**, e por isso não tem referência nem original do Tripo.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `dining-table.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |

## `dining-table.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 52.484 bytes (51 KB) |
| Malha | 536 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 4,60 × 1,60 × 0,80 m; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da peça está em x = z = 0. Um nó só, `dining-table`. Medidas em largura × fundura × altura.

- **Tampo:** plano em y = 0,80, livre, em três tábuas compridas.
- **Vão embaixo:** livre até o saiote, em y = 0,632.
- **Pernas:** quatro nos cantos, com |x| acima de 1,98, e uma no meio, atrás, com x de -0,10 a 0,16.
- **Piada:** no meio da frente, no lugar da perna, há uma pilha de livros, com x de -0,21 a 0,25 e z de 0,41 a 0,78. Não encosta nas cadeiras de x = ±0,6, testado em imagem com caixas de 0,45.

Do código sai a mesa. Passadeira, velas, pratos e cadeiras ficam.

## Como foi feito

- As pernas e o tijolo são os da mesa, um pouco mais grossos.
- O tampo e o saiote são blocos novos, com trechos lisos da textura dela. Nada foi esticado.
- Os livros foram feitos por script.
