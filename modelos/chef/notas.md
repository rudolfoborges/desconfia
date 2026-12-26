# Chef: notas do modelo

Modelo feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `referencia.png`. O esqueleto do Tripo saiu com as juntas no lugar; os pesos e um trecho da textura foram ajustados fora dele (veja "Correções feitas à mão").

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `chef.glb` | **o que vai para o jogo**: malha P2 com esqueleto e pesos corrigidos |
| `previa.png` | pose de repouso: frente, lado e costas |
| `previa-poses.png` | duas poses de teste, cada uma de frente e em três quartos |
| `p2-tripo/chef.glb` | P2 com esqueleto como o Tripo exportou, com a textura original de 2K e os pesos originais; só para referência |

## `chef.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 472.692 bytes (cerca de 0,5 MB) |
| Triângulos | 6.006 (4.191 vértices, 1 malha, 1 material) |
| Textura | 1 JPEG embutido, 1024 × 1024, só cor (sem mapas PBR) |
| Esqueleto | 1 skin, 78 ossos, com os mesmos nomes do assassino |
| Animações | nenhuma |
| Altura | 1,0 unidade; pés em y = 0, alto do chapéu em y = 1 |
| Largura e profundidade | 0,59 em Z (mão a mão) e 0,29 em X (costas à ponta da barriga) |
| Orientação | Y para cima, **frente em +X**; o lado esquerdo do personagem fica em -Z |
| Extensões | **nenhuma**: o `GLTFLoader` abre direto |

`p2-tripo/chef.glb` exige `EXT_meshopt_compression` e `KHR_mesh_quantization`.

### Proporções

Frações da altura total, que inclui o chapéu comprido, um terço do total:

| Ponto | Altura |
| --- | --- |
| Olhos | 0,58 |
| Topo da cabeça sem o chapéu | 0,65 |
| Queixo | 0,47 |
| Osso `Head` | 0,48 |
| Ombros (`Upperarm`) | 0,43 |
| Cotovelos (`Forearm`) | 0,38 |
| Punhos (`Hand`) | 0,29 |
| Joelhos (`Calf`) | 0,15 |

O topo da cabeça é onde termina a malha do rosto, escondida pela faixa do chapéu. O chapéu é tão alto que a escala pela cabeça deixa o Chef com 2,45 m até a ponta; se ficar alto demais nas portas, diminua a escala. Para a pessoa ter 1,60 m sem o chapéu, a escala é 1,60 / 0,65 = 2,45.

## Para carregar no three.js

- Testado com o three 0.188 do projeto, num visualizador à parte. Ainda não foi testado dentro do jogo.
- O material vem com `doubleSided`. Mantenha: o interior da gola e das mangas aparece em algumas poses.
- Para clonar, use `SkeletonUtils.clone`, porque a malha tem esqueleto. O `Rig` (`web/src/rig.ts`) já faz isso.

## Rotações testadas

Nos eixos do personagem, com a mesma conta de `Rig.turn(osso, x, y, z)` e `Rig.bend(osso, eixo, ângulo)`, em radianos:

| Movimento | Osso e valor testado |
| --- | --- |
| Correria, braços abertos por fora da cabeça | `L_Upperarm`, z = -1,15; `R_Upperarm`, z = 1,15; cotovelo 0,2 |
| Correria, braços no alto | `L_Upperarm`, z = -2,05; `R_Upperarm`, z = 2,05; cotovelo 0,2 |
| Correria como o jogo faz hoje | `L_Upperarm`, z = 2,05; `R_Upperarm`, z = -2,05: os braços entram na barriga e só as mãos aparecem |
| Queda de cara | `L_Upperarm` e `R_Upperarm`, x = 2,7; `L_Calf` x = -1,3; `R_Calf` x = -0,5; `Head` x = 0,6 |
| Andar | `L_Upperarm`, z = 0,52; `R_Upperarm`, z = -0,52; x = ±0,45 |
| Braços para cima, pela frente | `L_Upperarm` e `R_Upperarm`, x = 2,5 |
| Braços para a frente | `L_Upperarm` e `R_Upperarm`, x = 1,5 |
| Cotovelo dobrado | `L_Forearm` e `R_Forearm`, `bend` com o eixo `elbow`, 1,7 |
| Passada larga | coxa da frente x = 1,3 e canela x = -1,6; coxa de trás x = -0,5 e canela x = -0,9 |
| Tronco inclinado | `Waist` x = -0,5, z = 0,3; `Spine01` x = -0,3, z = 0,2 |
| Cabeça virada e baixa | `Head` x = -0,4, y = 0,9, z = 0,2 |
| Cabeça virada e erguida | `Head` x = 0,6, y = -0,6, z = -0,3 |

Chapéu, cabelo, bigode, olhos e rosto acompanham só o osso `Head`. O lenço acompanha só `Spine02`. A mão inteira, com o polegar, acompanha `Hand`: girar os ossos dos dedos não tem efeito. Também não movem nenhum vértice `BoneRoot`, `Hip`, `NeckTwist01`, `NeckTwist02`, `FacialBone`, `L_Eye`, `R_Eye`, os `*Twist*` e os `*ShareBone`.

## Correções feitas à mão

Tudo por linha de comando, sem gastar crédito. Nenhum osso foi movido.

Na malha e na textura:

- A sombra da manga e do punho estava pintada na lateral do dólmã e aparecia como uma mancha bege quando o braço subia. Foi coberta com o laranja do próprio pano.
- O material passou a ter dois lados.

Nos pesos:

- A lateral do dólmã não sobe mais com o braço: antes a barriga alargava na correria.
- Lenço e nó ficam no peito. Antes metade do peso ia para a cabeça e as clavículas, e a gola abria atrás.
- Mangas, punhos e botões viraram peças rígidas.
- A barriga dobra aos poucos entre quatro ossos, e a barra acompanha um pouco a coxa.
- Cada mão virou um bloco só, e cada perna deixou de sofrer influência da outra.

## Pontos fracos

- As mangas são tubos encaixados no dólmã: com o braço no alto, dá para ver que o ombro não é costurado no pano.
- Com o tronco muito inclinado, os botões da fileira de baixo se aproximam.
- As pernas são curtas: na passada larga, a coxa da frente fica quase toda dentro do dólmã.
- Com a cabeça muito erguida, aparece o fundo laranja por dentro do lenço.

## Tarefas no Tripo

| Etapa | `task_id` | Resultado | Créditos (tabela) |
| --- | --- | --- | --- |
| Quatro vistas | `01a2b110-b3d8-75a6-98e6-e00b0cc23146` | 4 imagens | 0 |
| Smart Mesh P2 (`Nexus-v2.0-20260801`, triângulos, limite 6.000) com textura 2K | `01a2b112-cf69-7475-879d-c6edf5ffb769` | modelo `01a2b113-a528-731b-b5ee-9848ff3d355c` | 100 + 10 |
| Exportação para conferência | `01a2b114-4b31-7add-8075-0e4956959827` | GLB sem esqueleto | 0 |
| Esqueleto (bípede, padrão Tripo) | `01a2b115-a48f-7e39-9768-c1907e2a4b99` | modelo `01a2b115-c48a-758e-8372-a83373e3a3c0` | 20 |
| Exportação final | `01a2b116-8ddf-76b7-a387-70810b322201` | `p2-tripo/chef.glb` | 0 |

**Total estimado: 130 créditos**, dentro do limite de 140, com uma única tentativa de cada etapa paga. É a soma da tabela de referência da skill, não a cobrança real: o MCP do Tripo não tem ferramenta de saldo. Confira em studio.tripo3d.ai.

## Árvore de ossos

Os nomes são os mesmos do assassino: veja a árvore em `../assassino/notas.md`. Aqui, `Armature` é o nó raiz e `chef` é a malha.
