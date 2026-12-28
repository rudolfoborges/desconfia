# Bancada da cozinha: notas do modelo

Feito no Tripo com **Smart Mesh P2** em 26/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `worktop.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/worktop.glb` | como o Tripo exportou; só para referência |

## `worktop.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 58.204 bytes (57 KB) |
| Malha | 524 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 2,60 × 1,00 × 0,90 m no tampo; um puxador passa 3 cm na frente; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da peça está em x = z = 0. Um nó só, `worktop`. Medidas em largura × fundura × altura.

- **Tampo:** pedra plana em y = 0,90, livre de ponta a ponta.
- **Gavetas:** seis de cada lado. Uma da frente está torta, com uma linguiça pendurada.
- **Frente:** o puxador da gaveta torta chega a z = 0,531.

Do código sai o móvel. A fruteira e a folha ficam.

## Ajustes feitos sem crédito

- O corpo, o tampo e as gavetas foram refeitos em blocos por script, com a madeira e a pedra da textura do Tripo. A linguiça é a do Tripo.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 600 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b485-32c9-7c7a-9a3b-eb7f7823d2b8` |
| Modelo | `01a2b485-a090-77b1-aad3-6ef142f6f869` |
| Exportação | `01a2b486-1b96-7dc2-b5fe-6baedc3388d4` |
