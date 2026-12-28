# Gerador de risada: notas do modelo

Feito no Tripo com **Smart Mesh P2** em 28/12/2026, a partir de `reference.png` (frente) e `side.png` (lado). Sem ossos de animação.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `laugh-generator.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/laugh-generator.glb` | como o Tripo exportou, com 1.930 triângulos; só para referência |

## `laugh-generator.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 151.052 bytes (148 KB) |
| Malha | 1.926 triângulos, 4 nós (`laugh-generator` 1.152 e `horn-big` 258 e `horn-small` 256 e `valve` 260), 1 material |
| Textura | 1 JPEG embutido, 1024 × 1024, só cor |
| Medidas | 4,40 × 2,30 (só a chapa da base) × 2,80 m; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da peça está em x = z = 0. Medidas em largura × fundura × altura.

Os quatro nós são irmãos. Origens:

| Nó | Origem | Movimento |
| --- | --- | --- |
| `laugh-generator` | (0, 0, 0) | parado |
| `horn-big` | (-1,008, 1,423, -0,227), na base do bocal | balança e estica |
| `horn-small` | (-0,123, 1,384, -0,150), na base do bocal | balança e estica |
| `valve` | (2,136, 0,880, 0), no centro da roda | gira em x |

- **Corpo:** 1,90 de fundura (z ±0,95). A chapa da base tem 2,30 e vai de x -2,20 a 1,85.
- **Painel liso da frente:** de x -1,29 a -0,36 e de y 0,48 a 1,19. O fundo dele está em z = 0,80, e a moldura em 0,91.
- **Painel do medidor (1,5 × 1,1), que o código põe:** é maior que esse painel. Precisa ficar em z ≥ 0,96 para passar das almofadas escuras.
- **Conferido com os nós girados:** cornetas até ±0,15 em x e z, sem abrir fresta.

## Ajustes feitos sem crédito

- O lado foi para o Tripo **sem esticar**, para barril, cornetas e roda saírem redondos. Depois, só o corpo foi levado a 1,90 de fundura e a chapa a 2,30. O barril ganhou 15% na fundura; cornetas, cano e roda ficaram na proporção do desenho.
- A roda veio virada 35° para a frente. Foi endireitada, com o cubo, para o eixo ficar exatamente em x.
- Haste nova, reta, entre o barril e a roda.
- As vistas originais estão intactas.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2baa7-e74e-7459-9053-bc2da1a6b052` |
| Modelo | `01a2baa8-6e9c-7c0d-84b9-7fb01cb1cc06` |
| Exportação | `01a2baab-f499-7e46-8ac9-040092f0cbb8` |
