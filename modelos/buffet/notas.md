# Bufê: notas do modelo

Feito no Tripo com **Smart Mesh P2** em 27/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `buffet.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/buffet.glb` | como o Tripo exportou, com 1.779 triângulos; só para referência |

## `buffet.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 152.264 bytes (149 KB) |
| Malha | 1.468 triângulos, 2 nós (`buffet` 999 e `ice` 469), 1 material |
| Textura | 1 JPEG embutido, 1024 × 1024, só cor |
| Medidas | 4,60 × 1,20 × 0,90 m até o tampo; o gelo chega a y = 2,05; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da peça está em x = z = 0. Medidas em largura × fundura × altura.

- **`buffet`:** mesa com toalha e quatro pratos.
- **`ice`:** a ave de gelo, em nó separado, para o código poder dar outro material a ela. Origem em **(-0,08, 0,90, 0,03)**. O bloco de gelo vai de x = -0,80 a 0,63.
- **Tampo:** plano em y = 0,90, com x de -2,28 a 2,28. Os pratos vão até x = 1,395, e dali para a direita está livre: a fruteira cabe em (1,70, 0,90, -0,20).
- **Plaquinha:** em z = 0,42, ela fica na frente do gelo.

Do código saem a mesa, a toalha, o gelo e os pratos. Fica a plaquinha.

## Ajustes feitos sem crédito

- O gelo foi separado da mesa.
- Os enfeites dos quatro cantos do tampo saíram, e as marcas deles também.
- Os pés subiram 5 cm, para não sobrar vão entre eles e a toalha.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b7b2-9909-7274-8d41-473b756200ae` |
| Modelo | `01a2b7b3-11ed-75c3-953f-62f2620605bf` |
| Exportação | `01a2b7b6-efb2-7271-aa35-d0839aab6ae3` |
