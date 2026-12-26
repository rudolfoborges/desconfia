# Despensa: notas do modelo

Feito por script em 26/12/2026, a partir do armário (`modelos/armario/armario.glb`). **Não gastou crédito**, e por isso não tem referência nem original do Tripo.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `despensa.glb` | **o que vai para o jogo** |
| `previa.png` | frente, três quartos, lado e costas |

## `despensa.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 37.580 bytes (37 KB) |
| Malha | 502 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 1,45 × 1,25 × 2,30 m; um pão passa 6 cm na frente; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da peça está em x = z = 0. Um nó só, `despensa`. Medidas em largura × fundura × altura.

- **Frente:** as portas são fixas e ficam perto de z = 0,59. O pão chega a z = 0,682.
- **Topo:** plano em y = 2,30, livre.
- **Janelas:** uma em cada porta, com barras em pé e fundo escuro, de y = 1,32 a 1,975.
- **Para não confundir com o armário:** é verde e creme, com cornija reta e uma gaveta embaixo. O armário não tem nada disso.
- **Piada:** a gaveta está torta porque morde um pão.

Do código sai tudo. As três garrafas de cima são opcionais: cabem no topo.

## Como foi feito

- Do armário veio só o desenho da madeira, repintado de verde, creme e cor de pão em uma textura nova de 512. As portas dele não foram aproveitadas.
- O corpo, as portas, a gaveta e o pão são blocos novos.
