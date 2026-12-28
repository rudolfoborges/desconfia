# Máquina de café: notas do modelo

Feito no Tripo com **Smart Mesh P2** em 28/12/2026, a partir de `reference.png` (frente) e `side.png` (lado). Sem ossos de animação.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `coffee-machine.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/coffee-machine.glb` | como o Tripo exportou, com 704 triângulos; só para referência |

## `coffee-machine.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 60.132 bytes (59 KB) |
| Malha | 700 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 0,70 × 0,62 × 1,80 m; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da peça está em x = z = 0. Medidas em largura × fundura × altura.

- **Painel amarelo:** plano e liso, com centro em **(0,01, 1,46, 0,223)** e 0,42 × 0,28 de área útil. Com os cantos cortados, chega a 0,47 × 0,31. A moldura sai até z = 0,25: letreiro em **z = 0,255**, ou em 0,23 se ele couber dentro dela.
- **Frente de baixo:** é amassada, com z entre 0,20 e 0,236 de y 0,20 a 0,50. O letreiro de 0,40 × 0,17 cabe com o centro em y = 0,36 e **z = 0,245**.

## Ajustes feitos sem crédito

- Costas com cor lisa, para tirar um risco claro da textura.
- Redução leve de triângulos, com desvio máximo perto de 1 cm.
- As cópias que foram para o Tripo não foram esticadas. As originais estão intactas.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2baab-d33f-7e4e-ad3d-c6d3552a26dc` |
| Modelo | `01a2baac-4e2b-731d-9653-09c14cb8a702` |
| Exportação | `01a2baac-77b6-7935-a96e-84976b9ecc61` |
