# Esqueleto sentado: notas do modelo

Feito no Tripo com **Smart Mesh P2** em 28/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem ossos de animação.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `skeleton.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/skeleton.glb` | como o Tripo exportou, com 1.750 triângulos; só para referência |

## `skeleton.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 132.408 bytes (129 KB) |
| Malha | 1.498 triângulos, 4 nós (`skeleton` 872 e `skull` 186 e `arm-left` 220 e `arm-right` 220), 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 0,56 × 0,64 × 1,32 m; assento em y = 0, pés em y = -0,42 e alto do crânio em y = 0,90 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro do corpo está em x = 0 e a coluna, perto de z = -0,08. Medidas em largura × fundura × altura.

- **Origem:** y = 0 é o assento, embaixo das coxas, e não o chão. Os pés vão para +z, até z = 0,43.
- **`skull`:** origem no pescoço, em (0, 0,639, -0,083). Inclina para a frente até `rotation.x` = **+0,4** sem encostar no corpo; com 0,5 o queixo entra na costela. Para trás, foi até -0,7; para os lados (`rotation.z`), até 0,5.
- **`arm-left`** (-x) e **`arm-right`** (+x): origem no ombro, em (∓0,169, 0,499, -0,010). O braço é uma peça só, com o cotovelo dobrado.
- **Braço levantado:** `rotation.x` entre **-2,4 e -2,7**. O alto da mão chega a y = 1,04, com o meio dela em (±0,19, 0,99, 0,09) em -2,4 e em (±0,19, 1,00, -0,06) em -2,7. Não encosta no crânio nem nas costelas.
- **Em repouso,** as mãos ficam sobre os joelhos, com o alto em y ≈ 0,13, entre z 0,08 e 0,29.
- **Olhos:** centros em (±0,058, 0,746), raio 0,043. Óculos cabem em z ≈ 0,125. O crânio vai de x -0,168 a +0,159 e tem a nuca em z = -0,207.

Do código saem os ossos que `skeleton(pose)` desenha em `web/src/hospital-furniture.ts`. O crânio é maior e mais alto do que o de hoje: papel, placa, óculos e coque precisam de posição nova, também em `web/src/hospital-ticket.ts`. O que vai na cabeça deve ser filho de `skull`, para inclinar junto.

## Ajustes feitos sem crédito

- O modelo veio em uma malha só. Crânio, mandíbula e dentes viraram `skull`, e cada braço ganhou o seu nó.
- O pescoço foi esticado para dentro do crânio, e os tornozelos, para dentro dos pés, para não abrir fresta.
- O rosto ficou com a malha do Tripo. A simplificação ficou na nuca, nas costelas e nos ossos longos.
- As duas vistas foram para o Tripo sem esticar, só com o fundo cinza.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2ba96-d117-76a7-904f-5e74ac828ee5` |
| Modelo | `01a2ba97-62be-7402-951d-ea9722195912` |
| Exportação | `01a2ba97-cbcc-72c3-9fcb-01ea109c5cdb` |
