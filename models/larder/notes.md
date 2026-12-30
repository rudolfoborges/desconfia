# Despensa e a grande fuga das torradas

Uma torrada sua manteiga. A outra, de máscara e boina, já abriu caminho pelas grades. A gaveta torta morde uma baguete e deixa escapar algumas migalhas.

A despensa é um esconderijo na mansão, no hotel e no navio. As portas, as grades e as torradas são fixas. A madeira verde tem veios e frisos dourados. As espigas de trigo nos painéis creme e o brasão de cozinha nas laterais distinguem a despensa do armário.

## Arquivos

| Arquivo | Uso |
| --- | --- |
| `larder.glb` | Modelo do jogo, também em `web/public/models/` |
| `preview.png` | Frente, três quartos, lado e costas |

## Medidas e malha

| Item | Valor |
| --- | --- |
| Tamanho | 185.424 bytes (181,1 KiB) |
| Malha | 1.757 triângulos, um nó `larder`, um material |
| Textura | Um JPEG embutido de 512 × 512 pixels, só cor |
| Medidas externas | 1,45 × 2,30 × 1,307 m com a baguete (largura × altura × profundidade) |
| Orientação | Y para cima, frente em +Z, corpo centrado em x = z = 0, base em y = 0 |
| Atributos | Posição, normal e UV, sem extensões |

O corpo tem 1,25 m de profundidade. A baguete chega a z = 0,682 m. O topo continua plano em y = 2,30 m, com o ponto de apoio livre.

O jogo ajusta a largura e a profundidade de 1,45 × 1,25 m na mansão para 1,25 × 1,15 m no hotel e no navio. Nos três cenários, a câmera do esconderijo fica a 1,45 m do chão e avança 0,10 m na direção do olhar. A vista permanece livre.

## Origem e acabamento

A primeira versão foi feita por script em 26/12/2026. Usou apenas o desenho da madeira do armário (`models/wardrobe/wardrobe.glb`). A despensa não tem referência nem exportação própria do Tripo.

A revisão no Blender preservou o corpo, o topo, as portas, a gaveta e o volume da baguete. O acabamento usa a textura de cor e o sombreado facetado do jogo. Nenhuma das duas versões gastou créditos.
