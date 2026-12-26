# Cabideiro com casacos: notas do modelo

Feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `referencia.png` (frente) e `lado.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `casacos.glb` | **o que vai para o jogo** |
| `previa.png` | frente, três quartos, lado e costas |
| `p2-tripo/casacos.glb` | como o Tripo exportou; só para referência |

## `casacos.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 144.300 bytes (141 KB) |
| Malha | 1.487 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 1024 × 1024, só cor |
| Medidas | 2,80 × 0,65 × 1,90 m; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da peça está em x = z = 0. Um nó só, `casacos`.

- **Olhos:** no capuz do quarto casaco, o verde. Centros em (0,18, 1,39, 0,00) e (0,27, 1,39, 0,00), com uns 0,04 de raio. Já vêm pintados.
- **Frente dos casacos:** z entre 0,04 e 0,22.
- **Barra dos casacos:** y entre 0,35 e 0,52. Embaixo ficam dois pares de botas, com uma caída.
- **Costas:** abertas, porque a peça fica na parede. Quem olha de dentro para fora não vê os casacos na frente.

Do código sai tudo, inclusive os olhos.

## Ajustes feitos sem crédito

- A malha caiu de 1.623 para 1.487 triângulos.
- Um fundo escuro, no contorno dos casacos, tapa a parede dentro das golas.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo. `lado.png` é a original.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 1.500 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b431-0942-7c60-9e03-7c442d00c292` |
| Modelo | `01a2b431-770b-7615-847c-ff893b151562` |
| Exportação | `01a2b435-b39f-7a81-b6f5-e6623cad8092` |
