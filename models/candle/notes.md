# Vela com medo de fogo

A vela olha para o próprio pavio com os dentes cerrados. A gota comprida de cera virou nariz. O castiçal torto ganhou esmalte azul-petróleo, filetes dourados e rubis pintados na textura.

A peça é estática e aparece na mansão, no hotel, no navio e no hospital. O modelo inclui o pavio. O jogo desenha a chama separadamente.

## Arquivos

| Arquivo | Uso |
| --- | --- |
| `candle.glb` | Modelo do jogo, também em `web/public/models/` |
| `preview.png` | Frente, três quartos, lado e costas |
| `reference.png` | Referência de frente |
| `p2-tripo/candle.glb` | Exportação original do Tripo com textura de 2K |

## Medidas e malha

| Item | Valor |
| --- | --- |
| Tamanho | 65.640 bytes (64,1 KiB) |
| Malha | 650 triângulos, um nó `candle`, um material |
| Textura | Um JPEG embutido de 512 × 512 pixels, só cor |
| Medidas | 0,160 × 0,340 × 0,152 m (largura × altura × profundidade) |
| Orientação | Y para cima, frente em +Z, origem no centro da base em y = 0 |
| Atributos | Posição, normal e UV, sem extensões |

A borda da cera chega a y = 0,324 m. O pavio sai da cera perto de y = 0,30 m e chega a y = 0,34 m. A chama de `furniture.ts` é um cone de raio 0,03 m e altura 0,10 m, com centro em (0,010, 0,375, 0) m. A base do cone envolve a ponta do pavio. A altura total com a chama é 0,425 m.

## Origem e acabamento

O Tripo gerou o modelo sem esqueleto em 26/12/2026. A frente da exportação original está em +X e o arquivo exige `EXT_meshopt_compression` e `KHR_mesh_quantization`. A primeira revisão reduziu a largura e a profundidade em 13% em relação à altura e removeu uma peça solta sem área.

A revisão no Blender refez as UVs e a pintura, mantendo a posição dos 650 triângulos, inclusive o pé do castiçal e o pavio. Os dois ajustes foram feitos sem gastar créditos.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 700 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b1f6-5c14-7972-b419-27267c292031` |
| Modelo | `01a2b1f6-c24f-755d-a727-94c2d094dfc2` |
| Exportação | `01a2b1f7-0886-758b-aa25-ed6d65cc45af` |
