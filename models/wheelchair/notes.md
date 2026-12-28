# Cadeira de rodas: notas do modelo

Feito no Tripo com **Smart Mesh P2** em 28/12/2026, a partir de `reference.png` (frente) e `side.png` (lado). Sem ossos de animação.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `wheelchair.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/wheelchair.glb` | como o Tripo exportou, com 1.109 triângulos; só para referência |

## `wheelchair.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 78.336 bytes (77 KB) |
| Malha | 900 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 0,68 × 0,75 × 0,98 m; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da peça está em x = z = 0. Medidas em largura × fundura × altura.

- **Frente:** apoios dos pés em +z e punhos em -z.
- **Assento:** y ≈ 0,45 no meio e 0,50 nas beiras.
- **Rodas grandes:** 0,57 de diâmetro, com o eixo em y 0,29 e z -0,07. São parte da mesma malha.
- **Sineta:** no braço do lado +x.

## Ajustes feitos sem crédito

- O Tripo fez a cadeira 25% mais funda que o desenho. Foi trazida para 0,75.
- As duas rodas grandes foram refeitas: os raios vieram quebrados. São redondas, com seis raios, como no desenho.
- Redução leve de triângulos, com desvio máximo perto de 1 cm.
- As cópias que foram para o Tripo não foram esticadas. As originais estão intactas.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2baa9-c0b2-7b1e-87e2-a77a90f2e749` |
| Modelo | `01a2baaa-4b45-71f9-b1b6-17e10de370eb` |
| Exportação | `01a2baac-3064-7db6-a5e7-0ac459a5e489` |
