# Caldeira

As pálpebras pesadas e o corpo inclinado preservam a expressão sonolenta. As cintas de cobre, os rebites de latão e as brasas se destacam contra o ferro azulado. A textura de cor traz as grelhas traseiras, o desgaste e os reflexos do metal. O fogo é pintado, sem emissão de luz.

## Arquivos

| Arquivo | Uso |
| --- | --- |
| `boiler.glb` | Modelo estático da mansão e do hotel, também em `web/public/models/` |
| `preview.png` | Frente, três quartos, lado e costas |
| `reference.png`, `side.png` | Referências originais de frente e de lado |
| `p2-tripo/boiler.glb` | Exportação original do Tripo |

## Medidas e malha

| Item | Valor |
| --- | --- |
| Tamanho | 148.524 bytes (145,0 KiB) |
| Malha | 1.390 triângulos, um nó `boiler`, um material |
| Textura | Um JPEG embutido de 1024 × 1024 pixels, só cor |
| Medidas externas | 1,976 × 2,40 × 1,50 m (largura × altura × profundidade) |
| Orientação | Y para cima, frente em +Z, centro em x = z = 0, base em y = 0 |
| Atributos | Posição, normal e UV, sem extensões |

A placa entre os olhos e a boca continua lisa e de cor uniforme. A face plana está em z = 0,75 m, de x = −0,2955 a 0,3158 m e de y = 1,0353 a 1,5336 m. O ponto de apoio permanece livre.

Os canos verticais de `web/src/furniture.ts` têm raio de 0,10 m e sobem de y = 1,56 m até 3,20 m, em x = ±0,88 m e z = −0,10 m. Os encaixes originais permanecem acima das duas abraçadeiras novas.

## Origem e ajustes

O modelo original veio do Smart Mesh P2 do Tripo em 26/12/2026. A primeira versão usou referências ajustadas à proporção da peça, com correções posteriores na placa e nos canos. A revisão no Blender manteve as posições dos 1.246 triângulos do modelo em uso, refez o mapeamento UV e a textura e acrescentou 144 triângulos nas abraçadeiras. Sem novos créditos.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 1.300 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b483-7baf-7be4-9a6c-a293461aa166` |
| Modelo | `01a2b484-1ca7-7cac-80ac-9513f3aab7b1` |
| Exportação | `01a2b485-558c-724c-9324-eccad1405a08` |
