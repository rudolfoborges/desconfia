# Bote salva-vidas: notas do modelo

Feito no Tripo com **Smart Mesh P2** em 27/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `lifeboat.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/lifeboat.glb` | como o Tripo exportou, com 1.018 triângulos; só para referência |

## `lifeboat.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 108.576 bytes (106 KB) |
| Malha | 1.153 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 1024 × 1024, só cor |
| Medidas | 3,60 × 1,32 × 1,62 m; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da peça está em x = z = 0. Medidas em largura × fundura × altura.

- **Lugar da placa** (0,80 × 0,30): centro em (0, 0,55, 0,51), com `rotation.x` de **+0,26**. O casco abre para cima, então a placa inclina para o lado contrário do que o código faz hoje.
- **Lona:** aberta na ponta +x, com o interior escuro. O laço da corda começa em y = 0,76.
- **Base:** dois calços de madeira.

Do código saem o casco, a lona e os calços. Ficam a placa e, se fizerem falta, os dois braços brancos que seguram o bote por trás.

## Ajustes feitos sem crédito

- As três cordas e o laço foram refeitos por script. As do Tripo cruzavam a frente do casco.
- A sombra da corda antiga foi apagada da pintura.
- O avesso da lona ganhou faces escuras, para a abertura não ficar furada.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b7b2-9faa-7dfb-8b6f-17409f459dc6` |
| Modelo | `01a2b7b3-1b49-71ef-9e13-a0fd2945f3c2` |
| Exportação | `01a2b7b7-c3ca-7cbe-a90f-770b6b9941ec` |
