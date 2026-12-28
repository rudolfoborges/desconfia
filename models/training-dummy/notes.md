# Boneco de treino: notas do modelo

Feito no Tripo com **Smart Mesh P2** em 28/12/2026, a partir de `reference.png` (frente) e `side.png` (lado). Sem ossos de animação.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `training-dummy.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/training-dummy.glb` | como o Tripo exportou, com 1.040 triângulos; só para referência |

## `training-dummy.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 66.256 bytes (65 KB) |
| Malha | 885 triângulos, 3 nós (`training-dummy` 449 e `head` 362 e `nose` 74), 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 2,28 × 0,74 × 0,48 m, deitado; só o corpo, 1,86 × 0,74 × 0,18; as costas do corpo em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O corpo está centrado em x = z = 0, sem contar o pescoço. Medidas em largura × fundura × altura.

Deitado ao longo de x, com a cabeça em -x e o rosto para +y. Os três nós são irmãos: **prenda `nose` em `head`** antes de girar a cabeça (`head.attach(nose)`).

| Nó | Origem |
| --- | --- |
| `training-dummy` | (0, 0, 0) |
| `head` | (-1,13, 0,14, 0), no centro da cabeça, com 0,44 de diâmetro |
| `nose` | (-1,096, 0,377, -0,011) |

- **Frente do corpo:** plana, em **y = 0,180**, de x -0,81 a 0,55 e z ±0,20. O vão entre as pernas começa em x = 0,47. Os braços sobem até 0,19 e as pontas dos pés até 0,22.
- **Cabeça:** desce até y = -0,07, então precisa ficar fora da mesa, como no código de hoje.
- **Olhos e boca:** são covas na malha. Em relação a `head`: olhos em (-0,04, 0,19, ±0,085) e boca em (0,14, 0,19, 0).
- Sem costura, corte ou mancha na textura.

## Ajustes feitos sem crédito

- Cabeça e nariz separados da malha única e fechados por dentro. Embaixo do nariz há pele, para a cova não aparecer.
- Corpo esticado no comprimento e frente aplainada.
- As cópias que foram para o Tripo não foram esticadas. As originais estão intactas.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2baa8-c500-7b6e-bb01-f27344fcdbb4` |
| Modelo | `01a2baa9-3a95-7e91-b220-763c363619da` |
| Exportação | `01a2baac-2a66-77d7-b2e7-509cf93211f3` |
