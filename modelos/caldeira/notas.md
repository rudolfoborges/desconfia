# Caldeira: notas do modelo

Feito no Tripo com **Smart Mesh P2** em 26/12/2026, a partir de `referencia.png` (frente) e `lado.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `caldeira.glb` | **o que vai para o jogo** |
| `previa.png` | frente, três quartos, lado e costas |
| `p2-tripo/caldeira.glb` | como o Tripo exportou; só para referência |

## `caldeira.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 112.888 bytes (110 KB) |
| Malha | 1.246 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 1024 × 1024, só cor |
| Medidas | 1,98 × 1,50 × 2,40 m; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da peça está em x = z = 0. Um nó só, `caldeira`. Medidas em largura × fundura × altura.

- **Lugar do ponteiro:** placa lisa entre os olhos e a boca, com x de -0,30 a 0,30 e y de 1,03 a 1,53, plana em **z = 0,75**. Um disco de raio 0,27 em (0, 1,30, 0,78) foi testado em imagem e cabe.
- **Tocos de cano:** um de cada lado, em x = ±0,88 e z = -0,10, com o topo perto de y = 1,64. O cano do código sobe daí até o teto, com raio 0,10, a partir de y = 1,56. Testado em imagem.
- **Boca:** abertura com y de 0,53 a 0,85 e x de -0,42 a 0,36. As brasas são pintadas na textura e não brilham sozinhas. O fundo fica em z entre 0,54 e 0,62.

Do código sai tudo, menos os dois canos verticais e o ponteiro do enredo. O cotovelo horizontal dos canos também sai.

## Ajustes feitos sem crédito

- A placa do ponteiro foi feita por script, com a cor do corpo.
- Os tocos foram levados para o lugar dos canos do código.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 1.300 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b483-7baf-7be4-9a6c-a293461aa166` |
| Modelo | `01a2b484-1ca7-7cac-80ac-9513f3aab7b1` |
| Exportação | `01a2b485-558c-724c-9324-eccad1405a08` |
