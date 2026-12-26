# Fogão a lenha: notas do modelo

Feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `referencia.png` (frente) e `lado.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `fogao.glb` | **o que vai para o jogo** |
| `previa.png` | frente, três quartos, lado e costas |
| `p2-tripo/fogao.glb` | como o Tripo exportou; só para referência |

## `fogao.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 123.400 bytes (121 KB) |
| Malha | 1.195 triângulos, 2 nós, 1 material |
| Textura | 1 JPEG embutido, 1024 × 1024, só cor |
| Medidas | corpo de 1,60 × 0,95 × 0,72 m no tampo; com o caldeirão, a altura é 1,50; base em y = 0, centro em x = z = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro em x = z = 0 é o do tampo. Os puxadores passam dele e chegam a z = 0,40.

| Nó | Origem | O que tem |
| --- | --- | --- |
| `fogao` | (0, 0, 0) | corpo, portas, puxadores e brasas |
| `caldeirao` | (-0,36, 0,920, -0,02), no centro da base dele | caldeirão, tampa, argolas e pés |

- **Tremer:** gire ou desloque `caldeirao` direto; ele se apoia no tampo. Mede 0,60 × 0,59 × 0,56 m.
- **Tampo:** quase plano, com y entre 0,90 e 0,94.
- **Cano:** cabe na posição de hoje, (0,55, -0,20), saindo de y = 0,93. Testado em imagem.
- **Brasas pintadas:** uma por porta, com o centro em (-0,32, 0,47) e (0,31, 0,47), 0,42 × 0,13 m, no plano z = 0,262. A frente das portas fica em z = 0,35. Para fazê-las brilhar, ponha um plano em z = 0,27 (não testado).
- As frestas laranja do código, em x = ±0,40 e z = 0,385, precisam sair: ficariam na frente das portas.

## Ajustes feitos sem crédito

- O forno veio oco e com as paredes tortas. Saiu, e cada fresta ganhou um painel com a brasa pintada na referência.
- O caldeirão veio em peças soltas. Juntei em um nó e aumentei 1,4 vez.
- Os puxadores foram encurtados: avançavam 14 cm além do tampo, e agora são 4.
- A vista de lado foi esticada por script para a proporção pedida, antes de ir para o Tripo. `lado.png` é a original.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 1.300 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b21c-34bd-761a-981d-dc4f02eb313c` |
| Modelo | `01a2b21c-c0a3-79a1-93b1-609591e2f5e3` |
| Exportação | `01a2b21d-c345-74fe-b4af-d022534a56b8` |
