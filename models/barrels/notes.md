# Barris do sommelier clandestino

O ratinho de smoking e gravata-borboleta aproveitou a rachadura para provar a safra de canudinho. As tampas dos dois barris menores têm medalhões com uvas. A madeira ganhou veios, os aros são de ferro azulado e os filetes e rebites têm brilho dourado pintado na textura.

O conjunto é estático e aparece na mansão, no hotel, no navio e no hospital.

## Arquivos

| Arquivo | Uso |
| --- | --- |
| `barrels.glb` | Modelo do jogo, também em `web/public/models/` |
| `preview.png` | Frente, três quartos, lado e costas |
| `reference.png` e `side.png` | Referências de frente e de lado |
| `p2-tripo/barrels.glb` | Exportação original do Tripo |

## Medidas e malha

| Item | Valor |
| --- | --- |
| Tamanho | 145.408 bytes (142 KiB) |
| Malha | 1.772 triângulos, um nó `barrels`, um material |
| Textura | Um JPEG embutido de 512 × 512 pixels, só cor |
| Medidas externas | 1,451 × 0,990 × 1,195 m (largura × altura × profundidade) |
| Orientação | Y para cima, frente em +Z, origem no centro da base da planta em y = 0 |
| Atributos | Posição, normal e UV, sem extensões |

A caixa da planta mede 1,40 × 1,10 × 1,10 m. A malha mantém os limites originais, inclusive o remendo que chega a z = 0,645 m. A revisão no Blender preservou os 900 triângulos da versão anterior e acrescentou os detalhes externos sem gastar créditos.

O barril grande fica aberto, com centro em (0,03, 0,12), raio de 0,48 m, boca com raio livre de 0,30 m e fundo escuro em y = 0,38 m. A câmera do esconderijo fica em y = 1,08 m, 9 cm acima da borda mais alta. Os dois barris menores ficam fechados e têm raio de 0,24 m. Os centros estão em (−0,46, −0,31) e (0,50, −0,26).

## Origem

O Tripo gerou a malha sem esqueleto em 26/12/2026 a partir das duas vistas ajustadas à proporção do pedido. A primeira revisão fechou as bordas abertas, girou o barril da direita em 50° e aplicou a pintura por script.

## Créditos e tarefas do Tripo

Estimativa de **100 créditos** (P2, sem textura), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 900 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b485-c316-71fd-8b9c-fe0724aaf164` |
| Modelo | `01a2b486-a2f0-7f0b-b284-7905937fb9c7` |
| Exportação | `01a2b486-e20f-7301-8ca1-077ed9ab8f73` |
