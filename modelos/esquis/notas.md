# Suporte de esquis: notas do modelo

Feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `referencia.png` (frente) e `lado.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `esquis.glb` | **o que vai para o jogo** |
| `previa.png` | frente, três quartos, lado e costas |
| `p2-tripo/esquis.glb` | como o Tripo exportou; só para referência |

## `esquis.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 121.308 bytes (118 KB) |
| Malha | 1.500 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 2,60 × 0,45 × 2,00 m; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da peça está em x = z = 0. Um nó só, `esquis`.

- **Esquis:** cinco pares, de x = -1,05 a 1,04, na frente das travessas.
- **Quebrado:** o par do meio, amarelo, com a ponta amarrada por uma faixa.

Do código sai tudo, inclusive o bastão: ele ficaria dentro do poste da direita.

## Ajustes feitos sem crédito

- As costas do esqui quebrado tinham buracos. Foram fechados.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo. `lado.png` é a original.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 1.400 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b434-4f2e-7a56-93bf-19b6f6ec0cce` |
| Modelo | `01a2b435-2bc3-7c85-86f6-5d3c0ed98ec6` |
| Exportação | `01a2b435-bc3c-7992-8a51-61476a3c4b6b` |
