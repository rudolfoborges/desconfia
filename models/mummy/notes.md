# Múmia: notas do modelo

Feito no Tripo com **Smart Mesh P2** em 28/12/2026, a partir de `reference.png` (frente) e `side.png` (lado). Sem ossos de animação.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `mummy.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/mummy.glb` | como o Tripo exportou, com 1.676 triângulos; só para referência |

## `mummy.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 109.396 bytes (107 KB) |
| Malha | 1.442 triângulos, 4 nós (`mummy` 520 e `head` 502 e `arm-left` 220 e `arm-right` 200), 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 2,20 × 0,80 × 0,58 m, deitada; só o corpo, 0,60 de largura e 0,44 de altura; as costas em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da peça está em x = z = 0. Medidas em largura × fundura × altura.

Deitada ao longo de x, com a cabeça em -x e o rosto para +y. Os quatro nós são irmãos.

| Nó | Origem | Movimento conferido |
| --- | --- | --- |
| `mummy` | (0, 0, 0) | escala em y e z a partir das costas |
| `head` | (-0,51, 0,22, 0), no pescoço | `rotation.x` 0,25 |
| `arm-left` | (-0,354, 0,21, -0,255), no ombro | `rotation.z` até 1,3 |
| `arm-right` | (-0,354, 0,21, 0,255), no ombro | `rotation.z` até 0,7 |

- **Braços:** descansam ao lado do corpo. `rotation.z` positivo levanta. O esquerdo é o da própria múmia, em -z, com a pulseira azul.
- **Olhos:** já estão no modelo, meio fechados.
- **Termômetro:** faz parte de `head` e sobe até y = 0,58. A ponta é vermelha, como no desenho aprovado.

## Ajustes feitos sem crédito

- Cabeça separada no pescoço, com os dois lados fechados.
- Braços fechados em 24°, porque no desenho eles ficam abertos.
- Redução de triângulos, com desvio máximo de 2,3 cm no corpo.
- As cópias que foram para o Tripo não foram esticadas. As originais estão intactas.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2baa9-ba3f-70d7-8473-c9a85fce01a2` |
| Modelo | `01a2baaa-5290-7bef-8206-50ee9b40e0b5` |
| Exportação | `01a2baac-2f2d-7b36-82b0-146f5b060fa9` |
