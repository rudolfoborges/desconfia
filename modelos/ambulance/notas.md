# Ambulância: notas do modelo

Feito no Tripo com **Smart Mesh P2** em 28/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem ossos de animação.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `ambulance.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado da porta e costas |
| `p2-tripo/ambulance.glb` | como o Tripo exportou, com 1.948 triângulos; só para referência |

## `ambulance.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 154.912 bytes (151 KB) |
| Malha | 1.798 triângulos, 2 nós (`ambulance` 1.676 e `siren` 122), 1 material |
| Textura | 1 JPEG embutido, 1024 × 1024, só cor |
| Medidas | 2,19 × 4,40 × 2,50 m, com a sirene (2,24 sem ela); base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da peça está em x = z = 0. Medidas em largura × fundura × altura.

- **Frente:** focinho em +z, porta de correr meio aberta em -x. O lado +x é simples, porque fica contra a parede.
- **Vão da porta (esconderijo):** z de +0,07 a +0,50 e y de 0,46 a 1,83. É um rebaixo quase preto: a face do carro fica em x ≈ -0,95 e o fundo em **x = -0,49**.
- **Letreiro:** o focinho é plano em **z = 2,050**, de x -0,62 a +0,62 e de y 1,05 a 1,24. Cabe uma placa de **1,24 × 0,22 com o centro em (0, 1,17, 2,056)**. A de hoje, de 1,76 × 0,26, é larga demais.
- **`siren`:** origem na base, em (-0,014, 2,041, 0,986). A peça é inclinada e vai até y = 2,504. O centro dela fica em (-0,01, 2,27, 0,99), bom lugar para a luz. Os pés da sirene são do corpo.
- **Para acender:** o material é um só para o carro todo. Clone o material de `siren` antes de mexer no brilho.

Do código sai tudo o que `ambulance` desenha em `web/src/hospital-furniture.ts`, menos o letreiro e a luz da sirene.

## Ajustes feitos sem crédito

- O vão da porta era raso. O fundo foi levado para dentro e ganhou paredes escuras.
- O focinho foi aplainado entre o para-brisa e o para-choque, e o farol esquerdo desceu para a altura do direito.
- A barra vermelha de trás virou duas lanternas. A emenda das duas portas e os dois vidros traseiros **não estão no desenho aprovado**: foram pintados por script, porque a traseira é o que se vê ao entrar na garagem.
- O trilho e a maçaneta do lado +x saíram para poupar triângulos. A sombra deles continua na pintura.
- As cópias das duas vistas que foram para o Tripo foram esticadas por script para a proporção pedida. As originais estão intactas.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2ba95-448a-754e-980a-38dfdb01e636` |
| Modelo | `01a2ba95-d2ae-7e46-b709-0915aec89e72` |
| Exportação | `01a2ba96-e79c-7b40-aa99-5ca527bf9115` |
