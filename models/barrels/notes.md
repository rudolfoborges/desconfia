# Barris: notas do modelo

Feito no Tripo com **Smart Mesh P2**, só a malha, em 26/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `barrels.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/barrels.glb` | como o Tripo exportou; só para referência |

## `barrels.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 75.548 bytes (74 KB) |
| Malha | 900 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 1,45 × 1,20 × 0,99 m; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

A origem é o centro do item na planta, não o do barril grande. O remendo da frente chega a z = 0,645, uns 10 cm além da medida pedida. Um nó só, `barrels`. Medidas em largura × fundura × altura.

- **Barril grande:** aberto, com centro em (0,03, 0,12), raio 0,48 e altura 0,99. A boca tem raio livre de 0,30. Por dentro é escuro, com o fundo em y = 0,38.
- **Barris pequenos:** fechados, com raio 0,24. Um em (-0,46, -0,31), com altura 0,66, e outro em (0,50, -0,26), com altura 0,77.

Do código sai tudo.

## Ajustes feitos sem crédito

- O Tripo entregou só a malha. A pintura inteira foi feita por script.
- As bordas abertas foram fechadas, e o barril da direita girou 50° para esconder um lado que veio aberto.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo.

## Créditos e tarefas do Tripo

Estimativa de **100 créditos** (P2, sem textura), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 900 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b485-c316-71fd-8b9c-fe0724aaf164` |
| Modelo | `01a2b486-a2f0-7f0b-b284-7905937fb9c7` |
| Exportação | `01a2b486-e20f-7301-8ca1-077ed9ab8f73` |
