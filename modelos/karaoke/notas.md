# Máquina de karaokê: notas do modelo

Feito no Tripo com **Smart Mesh P2** em 27/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `karaoke.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/karaoke.glb` | como o Tripo exportou, com 861 triângulos; só para referência |

## `karaoke.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 89.768 bytes (88 KB) |
| Malha | 798 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 1,04 × 0,52 × 1,95 m; o microfone passa 3 cm à direita; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da peça está em x = z = 0. Medidas em largura × fundura × altura.

- **Tela:** plana em **z = 0,147**, com x de -0,367 a 0,372 e y de 0,868 a 1,382. São 0,74 × 0,51, um pouco menos do que o vidro do código (0,76 × 0,50). Um vidro de 0,72 × 0,48 em (0, 1,125, 0,149) foi testado em imagem.
- **Letreiro:** **0,84 × 0,23** em (-0,045, 1,66, 0,215). O do código tem 0,92 × 0,25 e bateria na lâmpada pendurada, à direita.
- **Ficha:** plaquinha dourada lisa em z = 0,145. A placa de 0,34 × 0,09 vai em (0, **0,73**, 0,15).
- **Posição:** o centro é o meio da base. No código o corpo fica recuado, então o grupo vai em z = -0,28, e a frente da tela passa a ser z = -0,133.
- **Lâmpadas:** oito, pintadas na textura. Não brilham sozinhas.

Do código saem o corpo, a base, o topo, os alto-falantes e as lâmpadas. Ficam o letreiro, o vidro, as barras e a ficha.

## Ajustes feitos sem crédito

- A lâmpada pendurada saiu do meio do letreiro e foi para a ponta direita, e a sombra dela foi apagada.
- A tela foi aplainada e alargada.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b7b5-ea22-7e43-949d-0634be919e9a` |
| Modelo | `01a2b7b6-6da9-7993-a64e-9e40ebc3aba8` |
| Exportação | `01a2b7b7-ce67-7821-a085-997be3cbdc40` |
