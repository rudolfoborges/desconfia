# Cômoda: notas do modelo

Feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `dresser.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/dresser.glb` | como o Tripo exportou; só para referência |

## `dresser.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 46.832 bytes (46 KB) |
| Malha | 444 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 1,30 × 0,55 × 0,80 m no tampo; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro em x = z = 0 é o do tampo. A gaveta aberta, com o puxador, chega a z = 0,41. Um nó só, `dresser`.

- **Tampo:** plano em y = 0,80, com x de -0,65 a 0,65 e z de -0,275 a 0,275.
- **Gaveta aberta:** a do meio, à direita (+x), com uma meia pendurada.

Do código saem o corpo e as gavetas. Fica o espelho da parede.

## Ajustes feitos sem crédito

- O tampo foi nivelado.
- A meia ganhou verso, e um fundo escuro tapa as frestas das gavetas.
- Remendei um buraco na lateral esquerda.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo. `side.png` é a original.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 500 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b435-4452-771d-bfb7-6b5b0acb99d1` |
| Modelo | `01a2b435-d405-710e-85a3-5a02d9f95c49` |
| Exportação | `01a2b435-fe87-72a9-a3b1-19a6cf6a663e` |
