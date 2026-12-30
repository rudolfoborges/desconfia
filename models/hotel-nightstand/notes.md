# Criado-mudo de plantão

O mordomo pede silêncio com uma luva branca. O puxador de cima faz as vezes de nariz e o de baixo prende a gravata-borboleta da gaveta torta. Uma estrela de gorro dorme nas laterais e nas costas.

## Arquivos

| Arquivo | Uso |
| --- | --- |
| `hotel-nightstand.glb` | Modelo do jogo, também em `web/public/models/` |
| `preview.png` | Frente, três quartos, lado e costas |

## Medidas e malha

| Item | Valor |
| --- | --- |
| Tamanho | 130.556 bytes (127,5 KiB) |
| Malha | 1.068 triângulos, um nó `hotel-nightstand`, um material |
| Textura | Um JPEG embutido de 512 × 512 pixels, só cor |
| Medidas externas | 0,55 × 0,60 × 0,598 m com os puxadores (largura × altura × profundidade) |
| Orientação | Y para cima, frente em +Z, tampo centrado em x = z = 0, base em y = 0 |
| Atributos | Posição, normal e UV, sem extensões |

O tampo mede 0,55 × 0,55 m no hotel e no navio. Na mansão, o jogo o amplia para 0,60 × 0,60 m. O ponto de apoio permanece livre na superfície plana em y = 0,60 m.

O móvel é estático. A gaveta inferior fica torta e aberta 2 cm. O puxador chega a z = 0,323 m antes do ajuste de escala. A luva e todos os outros relevos ficam dentro dos limites originais.

## Origem e acabamento

A primeira versão foi feita por script em 26/12/2026, a partir da cômoda (`models/dresser/dresser.glb`). Dela vieram os puxadores, a frente das gavetas e a textura. O corpo, o tampo e os pés foram construídos para as proporções do criado-mudo. A peça não tem referência nem exportação própria do Tripo.

A revisão no Blender preservou os 160 triângulos originais e acrescentou os relevos. Os veios e os filetes dourados usam a textura de cor com o sombreado facetado do jogo. Nenhuma das versões gastou créditos.
