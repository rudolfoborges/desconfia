# Motor do navio: notas do modelo

Feito no Tripo com **Smart Mesh P2** em 27/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `engine.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/engine.glb` | como o Tripo exportou, com 1.857 triângulos; só para referência |

## `engine.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 153.368 bytes (150 KB) |
| Malha | 1.879 triângulos, 2 nós (`engine` 1.631 e `flywheel` 248), 1 material |
| Textura | 1 JPEG embutido, 1024 × 1024, só cor |
| Medidas | 5,20 × 3,40 × 2,40 m; os parafusos da base passam 5 cm; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da base está em x = z = 0. Medidas em largura × fundura × altura.

- **`engine`:** base, corpo, quatro cilindros e canos dos dois lados.
- **`flywheel`:** o volante, com o eixo. Origem em **(2,42, 1,05, 0)**, raio de 0,78. Gira em torno de **x**.
- **Mostradores:** um na frente e um atrás, no mesmo x. Centro em (**-1,47**, **0,76**), planos em **z = ±1,22**, com raio livre de 0,32. O disco de 0,26 do código vai em z = ±1,225, e o de trás leva `rotation.y = π`. No código eles ainda estão em (-1,04, 0,864, ±1,32).
- **Ponta -x:** plana em x = -2,45 até y = 1,1. Acima disso, o corpo recua até x = -1,95.
- **Pano vermelho:** só na frente.

Do código saem a base, o corpo, os cilindros, os canos e o volante. Ficam os dois mostradores.

## Ajustes feitos sem crédito

- O volante foi separado do corpo.
- As bordas da base e a mancha do pano nas costas foram repintadas.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b7b3-cf5a-7b27-ae0f-a97817f95987` |
| Modelo | `01a2b7b4-45a9-7be9-8e83-f22b226423ff` |
| Exportação | `01a2b7b7-c7b2-773a-b8f6-f8956aeabc14` |
