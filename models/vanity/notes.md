# Penteadeira

A penteadeira conserva os pés tortos, o espelho oval e a gaveta entreaberta. Um leque de metal dourado e esmalte verde arremata a moldura. O mesmo desenho aparece na marchetaria da frente. A textura de cor traz os veios da madeira, o forro vinho, os filetes dourados e os reflexos pintados do vidro lilás.

## Arquivos

| Arquivo | Uso |
| --- | --- |
| `vanity.glb` | Modelo estático da mansão e do navio, também em `web/public/models/` |
| `preview.png` | Frente, três quartos, lado e costas |
| `reference.png`, `side.png` | Referências originais de frente e de lado |
| `p2-tripo/vanity.glb` | Exportação original do Tripo |

## Medidas e malha

| Item | Valor |
| --- | --- |
| Tamanho | 184.548 bytes (180,2 KiB) |
| Malha | 1.721 triângulos, um nó `vanity`, um material |
| Textura | Um JPEG embutido de 1024 × 1024 pixels, só cor |
| Medidas externas | 1,80 × 1,95 × 0,65 m (largura × altura × profundidade) |
| Orientação | Y para cima, frente em +Z, centro em x = z = 0, base em y = 0 |
| Atributos | Posição, normal e UV, sem extensões |

## Encaixes

O tampo mantém o perfil original, com uma leve depressão no centro. A gaveta é fixa e o puxador chega a z = 0,325 m. O ponto de apoio permanece livre.

O jogo desenha os três frascos e as rachaduras em `web/src/furniture.ts`. Os apoios dos frascos terminam em y = 0,79 m, em x = −0,60, −0,45 e 0,55 m, todos em z = 0. O vidro fica em z = −0,2483 m. O friso acompanha a abertura irregular da moldura e preserva a parte visível das rachaduras em z = −0,24 m.

## Origem e ajustes

O modelo original veio do Smart Mesh P2 do Tripo em 26/12/2026. As duas vistas foram ajustadas à proporção da peça antes do envio. A primeira versão recebeu o vidro lilás e o fundo escuro do espelho, e duas peças soltas foram removidas.

A revisão no Blender partiu do modelo em uso, removeu uma face duplicada dentro da gaveta, refez o mapeamento UV e a textura e acrescentou os relevos da moldura e os apoios dos frascos. Sem novos créditos.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 900 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b21d-769e-767e-994b-07a2277b2e93` |
| Modelo | `01a2b21d-f22d-7c77-93ae-06768309c3f8` |
| Exportação | `01a2b21e-1755-7b77-8016-bcb7e3d24b4a` |
