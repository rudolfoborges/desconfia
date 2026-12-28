# Holofote: notas do modelo

Feito no Tripo com **Smart Mesh P2** em 27/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `searchlight.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/searchlight.glb` | como o Tripo exportou, com 736 triângulos; só para referência |

## `searchlight.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 68.728 bytes (67 KB) |
| Malha | 686 triângulos, 2 nós (`searchlight` 370 e `head` 316), 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 0,70 × 0,66 × 1,70 m; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro do poste está em x = z = 0. Medidas em largura × fundura × altura.

- **`searchlight`:** base, poste e garfo.
- **`head`:** o canhão de latão, com duas alças atrás. Origem no pino, em **(0, 1,38, 0)**.
- **Lente:** plano em **z = 0,273**, centro em (0, 1,4075) e raio de **0,19**. Dentro do nó `head`, o centro é (0, 0,0275, 0,273). Um disco em z = 0,28 foi testado em imagem.
- **Como girar:** o canhão fica entre os braços do garfo, então ele só inclina, em torno de **x**. De -0,7 a 0,5 rad, nada encosta. Para virar de lado, gire o **grupo inteiro**. Se só `head` virar, ele atravessa o garfo.
- **Frente:** a lente olha para +z. No código ela olha para -z, então o grupo leva mais meia volta (`rotation.y` + π).

Do código saem a base, o poste e o canhão. Ficam o disco da lente, com raio 0,19, e o facho.

## Ajustes feitos sem crédito

- O Tripo fez uma alça só. As duas foram refeitas por script, com a cor dela.
- A lente foi posta toda no mesmo plano.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b7b4-e082-7c5e-b397-4413ecceb279` |
| Modelo | `01a2b7b5-576d-762a-9ec3-8ef3c8a1aa13` |
| Exportação | `01a2b7b7-cbb6-7437-929b-e20ed69cd8d0` |
