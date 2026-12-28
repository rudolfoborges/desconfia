# Leme: notas do modelo

Feito no Tripo com **Smart Mesh P2** em 27/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `helm.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/helm.glb` | como o Tripo exportou, com 1.028 triângulos; só para referência |

## `helm.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 86.328 bytes (84 KB) |
| Malha | 852 triângulos, 2 nós (`helm` 346 e `wheel` 506), 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 1,11 × 0,59 × 1,71 m com a roda; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro do pedestal está em x = z = 0. Medidas em largura × fundura × altura.

- **`helm`:** o pedestal, com a caixa da bússola em cima, até y = 1,436. Raio da base: 0,30.
- **`wheel`:** a roda, com oito punhos e um vermelho, que começa em cima. Origem no eixo, em **(0, 1,14, 0,215)**. Gira em torno de **z**. O raio até a ponta do punho mais comprido é de 0,57.
- **Folga:** 6 mm entre a roda e o pedestal. Por isso o eixo ficou em z = 0,215, e não em 0,18. As posições de um punho até o seguinte foram conferidas por conta, e a roda só toca no próprio eixo.
- **Quem pilota** fica em +z. Para olhar para +x, como no código, o grupo inteiro leva `rotation.y = π/2`, com o pedestal em x = -0,62.

Do código saem o pedestal e a roda. Ficam a sujeira, a gaivota, as placas e o mar.

## Ajustes feitos sem crédito

- A roda foi separada do pedestal e centrada no eixo.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b7b4-d853-78d3-840c-1670b4533ed7` |
| Modelo | `01a2b7b5-4bb2-70cc-a2ce-9bfd7a33a28f` |
| Exportação | `01a2b7b7-ca66-7294-976c-8264c220692c` |
