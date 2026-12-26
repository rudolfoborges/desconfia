# Relógio: notas do modelo

Móvel feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `referencia.png` (frente) e `lado.png` (lado). Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `relogio.glb` | **o que vai para o jogo** |
| `previa.png` | frente, três quartos, lado e costas |
| `p2-tripo/relogio.glb` | como o Tripo exportou, com textura de 2K; só para referência |

## `relogio.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 211.164 bytes (206 KB) |
| Malha | 2.283 triângulos, 1 nó (`relogio`), 1 material |
| Textura | 1 JPEG embutido, 1024 × 1024, só cor |
| Medidas | 1,00 × 2,70 × 0,55 m; base em y = 0, centro em x = z = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

`p2-tripo/relogio.glb` exige `EXT_meshopt_compression` e `KHR_mesh_quantization`, e a frente dele está em +X.

## Onde encaixar o que se mexe

| Peça | Medida, em metros |
| --- | --- |
| Centro do mostrador | x = -0,011, y = 2,026, z = 0,168 |
| Raio livre do mostrador, por dentro do aro | 0,236 |
| Frente do aro dourado | z = 0,205 |
| Vão do pêndulo | x de -0,21 a 0,18, y de 0,46 a 1,55 |
| Fundo do vão | z = -0,149 |
| Frente da moldura do vão | z = 0,192 |
| Pinha dourada do meio | y de 2,48 a 2,70 |

O que muda em relação aos números de hoje em `gadgets.ts`:

- **Ponteiros e marcas:** o mostrador é menor que o de blocos (raio 0,236 em vez de 0,33) e fica mais baixo (y = 2,026 em vez de 2,18). O grupo `face` inteiro cabe com escala 0,7, na posição (-0,011, 2,026, 0,172). Testado com caixas nas medidas do jogo.
- **Pêndulo:** hoje fica em z = 0,25, à frente da moldura. Dentro do vão, o eixo fica em (-0,01, 1,5, 0,02). Com o balanço atual de 0,2 rad, o disco atravessa a madeira; com 0,12 ele encosta na borda. Escala 0,8 com balanço de 0,12 deixa folga.
- **Cuco:** hoje nasce em y = 2,64, dentro da pinha do meio. Precisa descer. Não testado.

## Ajustes feitos sem crédito

- O Tripo inventou um ponteiro, dois pesos, correntes e um pêndulo. Eram peças soltas e saíram.
- O mostrador ganhou um disco novo e liso, porque o ponteiro também estava pintado na textura. O fundo do vão ficou de uma cor escura só.
- O relógio saiu com 0,82 m de largura. A caixa foi alargada para 1,00 m; mostrador e pinhas não, para continuarem redondos.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa.

| Etapa | ID |
| --- | --- |
| Vistas geradas pelo Tripo, sem custo e não usadas | `01a2b144-4284-75af-8f69-3c81464e24b6` |
| Smart Mesh P2 | `01a2b147-a142-7f36-a01d-7a8b6ba9bb6b` |
| Modelo | `01a2b148-2628-7541-a1cb-16a7432619e7` |
| Exportação | `01a2b148-a2c4-79dd-a405-7c62c7cea1ee` |
