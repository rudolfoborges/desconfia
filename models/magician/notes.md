# Mágico: notas do modelo

Modelo feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `reference.png`. O esqueleto do Tripo saiu com as juntas no lugar; o bigode foi refeito e os pesos foram ajustados fora dele (veja "Correções feitas à mão").

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `magician.glb` | **o que vai para o jogo**: malha P2 com esqueleto e pesos corrigidos |
| `preview.png` | pose de repouso: frente, lado e costas |
| `preview-poses.png` | duas poses de teste, cada uma de frente e em três quartos |
| `p2-tripo/magician.glb` | P2 com esqueleto como o Tripo exportou, com a textura original de 2K e os pesos originais; só para referência |

## `magician.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 470.232 bytes (cerca de 0,5 MB) |
| Triângulos | 5.152 (4.327 vértices, 1 malha, 1 material) |
| Textura | 1 JPEG embutido, 1024 × 1024, só cor (sem mapas PBR) |
| Esqueleto | 1 skin, 78 ossos, com os mesmos nomes do assassino |
| Animações | nenhuma |
| Altura | 1,0 unidade; pés em y = 0, tampo da cartola em y = 1 |
| Largura e profundidade | 0,62 em Z (mão a mão) e 0,30 em X (aba da cartola) |
| Orientação | Y para cima, **frente em +X**; o lado esquerdo do personagem fica em -Z |
| Extensões | **nenhuma**: o `GLTFLoader` abre direto |

`p2-tripo/magician.glb` exige `EXT_meshopt_compression` e `KHR_mesh_quantization`.

### Proporções

Frações da altura total, que inclui a cartola:

| Ponto | Altura |
| --- | --- |
| Olhos | 0,69 |
| Topo da cabeça sem a cartola | 0,78 |
| Queixo | 0,60 |
| Osso `Head` | 0,63 |
| Ombros (`Upperarm`) | 0,55 |
| Cotovelos (`Forearm`) | 0,48 |
| Punhos (`Hand`) | 0,40 |
| Joelhos (`Calf`) | 0,21 |

O topo da cabeça é onde termina a malha do rosto, escondida pela cartola. Para a pessoa ter 1,60 m sem a cartola, a escala é 1,60 / 0,78 = 2,05.

## Para carregar no three.js

- Testado com o three 0.188 do projeto, num visualizador à parte. Ainda não foi testado dentro do jogo.
- O material vem com `doubleSided`. Mantenha: o forro do fraque, os punhos e as cartas aparecem por dentro.
- Para clonar, use `SkeletonUtils.clone`, porque a malha tem esqueleto. O `Rig` (`web/src/rig.ts`) já faz isso.

## Rotações testadas

Nos eixos do personagem, com a mesma conta de `Rig.turn(bone, x, y, z)` e `Rig.bend(bone, axis, angle)`, em radianos:

| Movimento | Osso e valor testado |
| --- | --- |
| Correria, braços abertos por fora da cabeça | `L_Upperarm`, z = -1,15; `R_Upperarm`, z = 1,15; cotovelo 0,2 |
| Correria, braços no alto | `L_Upperarm`, z = -2,05; `R_Upperarm`, z = 2,05; cotovelo 0,2 |
| Correria como o jogo faz hoje | `L_Upperarm`, z = 2,05; `R_Upperarm`, z = -2,05: os braços atravessam o peito e as mãos saem do outro lado |
| Queda de cara | `L_Upperarm` e `R_Upperarm`, x = 2,7; `L_Calf` x = -1,3; `R_Calf` x = -0,5; `Head` x = 0,6 |
| Andar | `L_Upperarm`, z = 0,52; `R_Upperarm`, z = -0,52; x = ±0,45 |
| Braços para cima, pela frente | `L_Upperarm` e `R_Upperarm`, x = 2,5 |
| Braços para a frente | `L_Upperarm` e `R_Upperarm`, x = 1,5 |
| Cotovelo dobrado | `L_Forearm` e `R_Forearm`, `bend` com o eixo `elbow`, 1,7 |
| Passada larga | coxa da frente x = 1,3 e canela x = -1,6; coxa de trás x = -0,5 e canela x = -0,9 |
| Tronco inclinado | `Waist` x = -0,5, z = 0,3; `Spine01` x = -0,3, z = 0,2 |
| Cabeça virada e baixa | `Head` x = -0,4, y = 0,9, z = 0,2 |
| Cabeça virada e erguida | `Head` x = 0,6, y = -0,6, z = -0,3 |

Cartola, orelhas de coelho, cabelo, olhos, sobrancelhas e bigode acompanham só o osso `Head`. A gravata acompanha só `Spine02`. Punhos e cartas acompanham o antebraço. A mão inteira, com o polegar, acompanha `Hand`: girar os ossos dos dedos não tem efeito. Também não movem nenhum vértice `BoneRoot`, `Hip`, `NeckTwist01`, `NeckTwist02`, `FacialBone`, `L_Eye`, `R_Eye`, os `*Twist*` e os `*ShareBone`.

## Correções feitas à mão

Tudo por linha de comando, sem gastar crédito. Nenhum osso foi movido.

Na malha e na textura:

- O bigode saiu meio pintado e meio em caroços, diferente de cada lado. A pintura foi apagada com a cor da pele e entraram dois zigue-zagues em 3D, com a ponta em brasa da referência.
- O material passou a ter dois lados.

Nos pesos:

- Gravata, punhos, cartas, botões, fivelas e costuras dos remendos viraram peças rígidas. Antes a ponta da gravata esticava com a cabeça.
- A saia do fraque ganhou peso pela posição. Antes o forro furava o pano de trás na passada.
- A camisa deixou de seguir os braços.
- Cada mão virou um bloco só, e cada braço e perna deixou de sofrer influência do outro lado.

## Pontos fracos

- As cartas são rígidas: balançam com o braço, mas não têm osso próprio.
- Com os braços retos para cima (z = 2,05), as mãos encostam na aba da cartola. Abertos para os lados (1,15), ficam livres.
- Na passada larga, a coxa da frente atravessa a ponta do fraque.
- Com o tronco muito inclinado, os botões descolam um pouco do pano.
- De frente, sobra uma fresta verde entre a camisa e a lapela, visível só de perto.

## Tarefas no Tripo

| Etapa | `task_id` | Resultado | Créditos (tabela) |
| --- | --- | --- | --- |
| Quatro vistas | `01a2b111-4ed6-7d76-a328-244daa12b692` | 4 imagens | 0 |
| Smart Mesh P2 (`Nexus-v2.0-20260801`, triângulos, limite 6.000) com textura 2K | `01a2b113-dde4-7abf-9ef3-7a3d381de914` | modelo `01a2b114-8241-7f0a-9a79-7f9ece84511a` | 100 + 10 |
| Exportação para conferência | `01a2b114-c741-7952-a606-de340cbb9024` | GLB sem esqueleto | 0 |
| Esqueleto (bípede, padrão Tripo) | `01a2b116-89a8-7170-9943-66c158c3e81c` | modelo `01a2b117-0237-70c1-9b21-c89027338371` | 20 |
| Exportação final | `01a2b117-8026-7575-a456-c7f2a175c012` | `p2-tripo/magician.glb` | 0 |

**Total estimado: 130 créditos**, dentro do limite de 140, com uma única tentativa de cada etapa paga. É a soma da tabela de referência da skill, não a cobrança real: o MCP do Tripo não tem ferramenta de saldo. Confira em studio.tripo3d.ai.

## Árvore de ossos

Os nomes são os mesmos do assassino: veja a árvore em `../killer/notes.md`. Aqui, `Armature` é o nó raiz e `magician` é a malha.
