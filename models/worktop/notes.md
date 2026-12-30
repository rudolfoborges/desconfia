# Bancada da cozinha e o ladrão de linguiça

O gatinho de lenço xadrez agarrou a última linguiça e perdeu o chão. A gaveta continua torta. Nas laterais, só sobrou a espinha do peixe.

A bancada é estática na mansão, no hotel e no navio. O gato e as linguiças fazem parte da malha. O tampo de pedra rosada tem veios, a madeira tem filetes dourados e os puxadores têm molduras em losango.

## Arquivos

| Arquivo | Uso |
| --- | --- |
| `worktop.glb` | Modelo do jogo, também em `web/public/models/` |
| `preview.png` | Frente, três quartos, lado e costas |
| `reference.png` e `side.png` | Referências de frente e de lado |
| `p2-tripo/worktop.glb` | Exportação original do Tripo |

## Medidas e malha

| Item | Valor |
| --- | --- |
| Tamanho | 175.184 bytes (171,1 KiB) |
| Malha | 1.600 triângulos, um nó `worktop`, um material |
| Textura | Um JPEG embutido de 512 × 512 pixels, só cor |
| Medidas externas | 2,60 × 0,90 × 1,037 m com os puxadores (largura × altura × profundidade) |
| Orientação | Y para cima, frente em +Z, tampo centrado em x = z = 0, base em y = 0 |
| Atributos | Posição, normal e UV, sem extensões |

O tampo de 2,60 × 1,00 m fica plano e livre em y = 0,90 m. O ponto de apoio foi preservado. Os puxadores vão de z = −0,506 m a z = 0,531 m. Os detalhes novos ficam abaixo da pedra e dentro desses limites.

O jogo ajusta largura e profundidade. Na mansão, os tampos medem 2,40 × 0,70 m e 2,80 × 1,00 m. No hotel e no navio, medem 2,60 × 1,00 m.

## Origem e acabamento

O Tripo gerou o modelo sem esqueleto com Smart Mesh P2 em 26/12/2026. As duas referências foram ajustadas à proporção pedida antes da geração. A primeira revisão reconstruiu o corpo, o tampo e as gavetas em blocos e manteve a linguiça do Tripo.

A revisão no Blender preservou os 524 triângulos da versão anterior e acrescentou o gato e os acabamentos. O jogo usa apenas a textura de cor e o sombreado facetado. A revisão local não gastou créditos.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 600 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b485-32c9-7c7a-9a3b-eb7f7823d2b8` |
| Modelo | `01a2b485-a090-77b1-aad3-6ef142f6f869` |
| Exportação | `01a2b486-1b96-7dc2-b5fe-6baedc3388d4` |
