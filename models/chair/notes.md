# Cadeira de jantar

As três travessas tortas, os rebites e o assento vinho vêm da primeira cadeira. A folha dourada no alto do encosto acompanha a marchetaria da mesa. Os veios da madeira, os reflexos do metal, os botões e a costura do veludo ficam na textura de cor.

## Arquivos

| Arquivo | Uso |
| --- | --- |
| `chair.glb` | Modelo estático da mansão e do hotel, também em `web/public/models/` |
| `preview.png` | Frente, três quartos, lado e costas |
| `reference.png`, `side.png` | Referências originais de frente e de lado |
| `p2-tripo/chair.glb` | Exportação original do Tripo |

## Medidas e malha

| Item | Valor |
| --- | --- |
| Tamanho | 51.016 bytes (49,8 KiB) |
| Malha | 248 triângulos, um nó `chair`, um material |
| Textura | Um JPEG embutido de 512 × 512 pixels, só cor |
| Medidas externas | 0,46 × 1,09 × 0,46 m (largura × altura × profundidade) |
| Orientação | Y para cima, frente em +Z, centro em x = z = 0, base em y = 0 |
| Atributos | Posição, normal e UV, sem extensões |

O jogo usa oito cópias ao redor da mesa de jantar, com a mesma geometria e o mesmo material. Juntas somam 1.984 triângulos. O centro de cada cadeira fica 0,18 m para dentro da borda da mesa.

O encosto recua na altura do tampo para deixar pelo menos 3 mm de folga nas oito posições de `web/src/furniture.ts`. A almofada conserva a geometria original, com o topo em y = 0,465 m. O ponto de apoio e a vista do esconderijo a 0,50 m de altura permanecem livres.

## Origem e ajustes

O modelo original veio do Smart Mesh P2 do Tripo em 26/12/2026. As duas vistas foram ajustadas por script antes do envio. A primeira versão do jogo passou de 438 para 250 triângulos. A revisão no Blender partiu dessa versão e refez o perfil do encosto, o mapeamento UV e a textura, sem gastar novos créditos.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 500 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b21a-ea60-768b-8fe3-486c74965ca0` |
| Modelo | `01a2b21b-7110-7121-83cf-b3427c6802e9` |
| Exportação | `01a2b21d-bfc0-7624-ae1b-8089caa4aa68` |
