# Cama do hotel: notas do modelo

Feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `referencia.png` (frente) e `lado.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `cama-hotel.glb` | **o que vai para o jogo** |
| `previa.png` | frente, três quartos, lado e costas |
| `p2-tripo/cama-hotel.glb` | como o Tripo exportou; só para referência |

## `cama-hotel.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 80.528 bytes (79 KB) |
| Malha | 880 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 1,65 × 2,30 × 1,10 m, com a cabeceira; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da peça está em x = z = 0. Um nó só, `cama-hotel`.

- **Colchão:** plano em y = 0,63, com x de -0,75 a 0,75 e z de -0,93 a 1,05. A colcha do código assenta nele na posição de hoje (testada em imagem).
- **Cobertor do pé:** pintado no colchão, sem relevo. O que a colcha não cobre aparece em verde.
- **Travesseiros:** até y = 0,765, com z de -0,95 a -0,34.
- **Cabeceira:** em -z, com a frente em z = -0,93.
- **Vão embaixo:** 0,28 a 0,29 m. A câmera do esconderijo está em y = 0,25, a 3 cm do estrado: baixe para uns 0,20 (não testado).
- **Pé trocado:** o da frente, à direita (+x, +z), é uma bota de neve.

Do código sai tudo, menos a colcha.

## Ajustes feitos sem crédito

- O colchão veio ondulado. Foi nivelado.
- O cobertor veio borrado no lençol. Repintei os dois, com borda e uma listra.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo. `lado.png` é a original.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 900 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b433-917c-7ad6-a574-4327bb9125fe` |
| Modelo | `01a2b434-2856-7ae6-8f3b-4b1206fdae0b` |
| Exportação | `01a2b435-b884-76cd-817f-1f8152db9b97` |
