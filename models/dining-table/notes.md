# Mesa de jantar com marchetaria

As três tábuas de nogueira têm veios compridos e folhas douradas nos cantos. Um tijolo calça uma das pernas tortas. Sete livros fazem o papel de outra perna, com lombadas em relevo, folhas amareladas e uma fita vermelha entre as páginas.

## Arquivos

| Arquivo | Uso |
| --- | --- |
| `dining-table.glb` | Modelo da mansão e do hotel, também em `web/public/models/` |
| `preview.png` | Frente, três quartos, lado e costas |

## Medidas e malha

| Item | Valor |
| --- | --- |
| Tamanho | 132.924 bytes (129,8 KiB) |
| Malha | 1.298 triângulos, um nó `dining-table`, um material |
| Textura | Um JPEG embutido de 512 × 512 pixels, só cor |
| Medidas externas | 4,60 × 0,80 × 1,60 m (largura × altura × profundidade) |
| Orientação | Y para cima, frente em +Z, centro em x = z = 0, base em y = 0 |
| Atributos | Posição, normal e UV, sem extensões |

O tampo plano em y = 0,80 m conserva o ponto de apoio. O jogo acrescenta a passadeira, as velas, os pratos e as oito cadeiras. A mesa é estática.

A borda inferior do saiote está em y = 0,632 m. A câmera do esconderijo fica em y = 0,50 m na mansão e no hotel. A pilha de livros da frente e a perna central traseira deixam espaço para as cadeiras dos dois lados.

## Origem

A primeira versão foi feita por script em 26/12/2026 a partir de `models/table/table.glb`. O acabamento foi feito no Blender sobre a mesa de jantar existente. A geometria do tampo plano, das pernas, do saiote e do tijolo foi preservada. Os veios, os reflexos e a douração fazem parte da textura de cor. Sem geração paga, referência ou original do Tripo.
