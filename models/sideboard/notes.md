# Aparador ladrão de meias

A gaveta de bigode flagrou a vizinha mastigando uma meia listrada. O pé esquerdo já calçou a outra. As duas gavetas são fixas. O mesmo modelo aparece na mansão, no hotel, no navio e no hospital.

## Arquivos

| Arquivo | Uso |
| --- | --- |
| `sideboard.glb` | Modelo do jogo, também em `web/public/models/` |
| `preview.png` | Frente, três quartos, lado e costas |

## Medidas e malha

| Item | Valor |
| --- | --- |
| Tamanho | 153.792 bytes (150,2 KiB) |
| Malha | 1.738 triângulos, um nó `sideboard`, um material |
| Textura | Um JPEG embutido de 512 × 512 pixels, só cor |
| Medidas | 1,20 × 0,90 × 0,50 m no corpo (largura × altura × profundidade) |
| Profundidade total | 0,545 m com a gaveta entreaberta, o puxador e a meia |
| Orientação | Y para cima, frente em +Z, origem no centro da base em y = 0 |
| Atributos | Posição, normal e UV, sem extensões |

O tampo plano em y = 0,90 m mantém a superfície original de x = −0,588 a 0,589 m e z = −0,25 a 0,239 m. A frente chega a z = 0,295 m. O ponto de apoio continua livre.

O jogo desenha a vela separadamente. A planta do hospital reserva 1,60 m de largura e o jogo usa o modelo sem esticar. Nessa ocorrência, o centro da vela já fica 5,1 cm além da borda plana do tampo.

## Origem e acabamento

A versão de 26/12/2026 foi feita por script a partir de `models/table/table.glb`, com as pernas afinadas e o corpo, as gavetas, os puxadores e a meia modelados para a peça. Não há referência nem original do Tripo.

A revisão no Blender manteve o tampo, a inclinação da gaveta direita e as pernas tortas. Os puxadores viraram narizes. Os veios da madeira, o brilho dos filetes dourados, as listras e as costuras do remendo estão na textura de cor. Nenhuma das versões gastou créditos.
