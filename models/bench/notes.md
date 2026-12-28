# Banco do vestiário: notas do modelo

Feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `bench.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/bench.glb` | como o Tripo exportou; só para referência |

## `bench.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 52.756 bytes (52 KB) |
| Malha | 498 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 1,80 × 0,55 × 0,45 m no assento; com a luva, a altura é 0,76; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da peça está em x = z = 0. Um nó só, `bench`.

- **Assento:** plano em y = 0,45, com x de -0,50 a 0,90 livre. As três ripas ficam separadas por duas linhas com 1 cm de fundura, em z = -0,08 e 0,10. Um objeto apoiado em (0,2, 0,45, 0) foi testado em imagem.
- **Luva:** em pé na ponta esquerda, dando tchau, com x de -0,87 a -0,56.

Do código sai tudo.

## Ajustes feitos sem crédito

- O assento foi nivelado em y = 0,45.
- Repintei a sombra entre as ripas.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo. `side.png` é a original.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 500 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b45c-9d62-7465-bf6d-de5354db4cfb` |
| Modelo | `01a2b45d-0776-7c96-af1b-c2eeb04d72a3` |
| Exportação | `01a2b45d-9bcb-7e6c-bfce-cf4385c31522` |
