# Turista: notas do modelo

Modelo feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `referencia.png`. O esqueleto do Tripo saiu com as juntas no lugar; os pesos da boia, da blusa e do short foram refeitos fora dele (veja "Correções feitas à mão").

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `turista.glb` | **o que vai para o jogo**: malha P2 com esqueleto e pesos corrigidos |
| `previa.png` | pose de repouso: frente, lado e costas |
| `previa-poses.png` | duas poses de teste, cada uma de frente e em três quartos |
| `p2-tripo/turista.glb` | P2 com esqueleto como o Tripo exportou, com a textura original de 2K e os pesos originais; só para referência |

## `turista.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 487.256 bytes (cerca de 0,5 MB) |
| Triângulos | 5.623 (4.129 vértices, 1 malha, 1 material) |
| Textura | 1 JPEG embutido, 1024 × 1024, só cor (sem mapas PBR) |
| Esqueleto | 1 skin, 78 ossos, com os mesmos nomes do assassino |
| Animações | nenhuma |
| Altura | 1,0 unidade; pés em y = 0, copa do chapéu e ponta da flor em y = 1 |
| Largura e profundidade | 0,65 em Z (aba a aba) e 0,48 em X (aba a aba) |
| Orientação | Y para cima, **frente em +X**; o lado esquerdo do personagem fica em -Z |
| Extensões | **nenhuma**: o `GLTFLoader` abre direto |

`p2-tripo/turista.glb` exige `EXT_meshopt_compression` e `KHR_mesh_quantization`.

### Proporções

Frações da altura total, que inclui o chapéu:

| Ponto | Altura |
| --- | --- |
| Olhos | 0,76 |
| Topo da cabeça sem o chapéu | 0,87 |
| Queixo | 0,65 |
| Osso `Head` | 0,66 |
| Ombros (`Upperarm`) | 0,58 |
| Cotovelos (`Forearm`) | 0,51 |
| Punhos (`Hand`) | 0,44 |
| Joelhos (`Calf`) | 0,24 |

O topo da cabeça é onde termina a malha do rosto, escondida pelo chapéu. Para a pessoa ter 1,60 m sem o chapéu, a escala é 1,60 / 0,87 = 1,85.

## Para carregar no three.js

- Testado com o three 0.188 do projeto, num visualizador à parte. Ainda não foi testado dentro do jogo.
- O material vem com `doubleSided`. Mantenha: a aba do chapéu, as mangas e o short aparecem por dentro.
- Para clonar, use `SkeletonUtils.clone`, porque a malha tem esqueleto. O `Rig` (`web/src/rig.ts`) já faz isso.

## Rotações testadas

Nos eixos do personagem, com a mesma conta de `Rig.turn(osso, x, y, z)` e `Rig.bend(osso, eixo, ângulo)`, em radianos:

| Movimento | Osso e valor testado |
| --- | --- |
| Correria, braços abertos por fora da cabeça | `L_Upperarm`, z = -1,15; `R_Upperarm`, z = 1,15; cotovelo 0,2 |
| Correria, braços no alto | `L_Upperarm`, z = -2,05; `R_Upperarm`, z = 2,05; cotovelo 0,2 |
| Correria como o jogo faz hoje | `L_Upperarm`, z = 2,05; `R_Upperarm`, z = -2,05: os braços atravessam o peito e a boia |
| Queda de cara | `L_Upperarm` e `R_Upperarm`, x = 2,7; `L_Calf` x = -1,3; `R_Calf` x = -0,5; `Head` x = 0,6 |
| Andar | `L_Upperarm`, z = 0,52; `R_Upperarm`, z = -0,52; x = ±0,45 |
| Braços para cima, pela frente | `L_Upperarm` e `R_Upperarm`, x = 2,5 |
| Braços para a frente | `L_Upperarm` e `R_Upperarm`, x = 1,5 |
| Cotovelo dobrado | `L_Forearm` e `R_Forearm`, `bend` com o eixo `elbow`, 1,7 |
| Passada larga | coxa da frente x = 1,3 e canela x = -1,6; coxa de trás x = -0,5 e canela x = -0,9 |
| Tronco inclinado | `Waist` x = -0,5, z = 0,3; `Spine01` x = -0,3, z = 0,2 |
| Cabeça virada e baixa | `Head` x = -0,4, y = 0,9, z = 0,2 |
| Cabeça virada e erguida | `Head` x = 0,6, y = -0,6, z = -0,3 |

Chapéu, flor, folhas, cabelo, brincos, olhos e nariz acompanham só o osso `Head`. A boia, com o flamingo e as asas, é uma peça só entre `Pelvis` e `Waist`. A mão inteira, com o polegar, acompanha `Hand`: girar os ossos dos dedos não tem efeito. Também não movem nenhum vértice `BoneRoot`, `Hip`, `NeckTwist01`, `NeckTwist02`, `FacialBone`, `L_Eye`, `R_Eye`, os `*Twist*` e os `*ShareBone`.

## Correções feitas à mão

Tudo por linha de comando, sem gastar crédito. Nenhum osso foi movido.

Na malha e na textura:

- Um pino dourado saía de uma flor da blusa. Foi removido.
- O material passou a ter dois lados.

Nos pesos:

- A boia virou peça rígida. Antes seguia as coxas: na passada, torcia e o flamingo virava para trás.
- O cós do short e a barra da blusa ficam presos ao quadril. Antes o short abria um buraco atrás.
- Pescoço dividido entre peito e cabeça; botões e fivelas rígidos.
- Cada mão virou um bloco só, e cada braço e perna deixou de sofrer influência do outro lado.

## Pontos fracos

- Andando com os braços abaixados (`L_Upperarm` z = 0,52), o antebraço atravessa a boia. Com z = 0,1 (`R_Upperarm` z = −0,1), passa por fora: vale um ajuste só para a Turista no jogo.
- Com os braços retos para cima (z = 2,05), as mãos somem dentro da aba do chapéu. Abertos para os lados (1,15), ficam livres.
- Na queda de cara, a aba do chapéu encosta nas costas e nos braços.
- Na passada larga, a coxa da frente encosta na boia por baixo.
- Com o tronco muito inclinado, aparece por trás uma fresta entre a boia e o short.

## Tarefas no Tripo

| Etapa | `task_id` | Resultado | Créditos (tabela) |
| --- | --- | --- | --- |
| Quatro vistas | `01a2b111-538a-7cb9-a051-eec6811ba8de` | 4 imagens | 0 |
| Smart Mesh P2 (`Nexus-v2.0-20260801`, triângulos, limite 6.000) com textura 2K | `01a2b113-e286-7dc5-a9ab-0ba9a609e232` | modelo `01a2b114-ad93-70d6-9ff5-5c5f9a0de003` | 100 + 10 |
| Exportação para conferência | `01a2b114-c869-7936-8c6e-926a6fe05fbf` | GLB sem esqueleto | 0 |
| Esqueleto (bípede, padrão Tripo) | `01a2b116-8bde-7dca-ace1-1da3b38fee81` | modelo `01a2b116-b6c7-703b-b8f8-2918d838379d` | 20 |
| Exportação final | `01a2b117-2573-7d7b-867a-9432f6de2a38` | `p2-tripo/turista.glb` | 0 |

**Total estimado: 130 créditos**, dentro do limite de 140, com uma única tentativa de cada etapa paga. É a soma da tabela de referência da skill, não a cobrança real: o MCP do Tripo não tem ferramenta de saldo. Confira em studio.tripo3d.ai.

## Árvore de ossos

Os nomes são os mesmos do assassino: veja a árvore em `../assassino/notas.md`. Aqui, `Armature` é o nó raiz e `turista` é a malha.
