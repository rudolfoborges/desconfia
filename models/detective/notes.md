# Detetive: notas do modelo

Modelo feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `reference.png`. O esqueleto do Tripo saiu com as juntas no lugar; malha e pesos foram ajustados fora dele (veja "Correções feitas à mão").

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `detective.glb` | **o que vai para o jogo**: malha P2 com esqueleto e pesos corrigidos |
| `preview.png` | pose de repouso: frente, lado e costas |
| `preview-poses.png` | duas poses de teste, cada uma de frente e em três quartos |
| `p2-tripo/detective.glb` | P2 com esqueleto como o Tripo exportou, com a textura original de 2K e os pesos originais; só para referência |

## `detective.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 478.464 bytes (cerca de 0,5 MB) |
| Triângulos | 5.786 (4.859 vértices, 1 malha, 1 material) |
| Textura | 1 JPEG embutido, 1024 × 1024, só cor (sem mapas PBR) |
| Esqueleto | 1 skin, 78 ossos, com os mesmos nomes do assassino |
| Animações | nenhuma |
| Altura | 1,0 unidade; pés em y = 0, ponta do laço em y = 1 |
| Largura e profundidade | 0,57 em Z (mão a mão) e 0,45 em X (aba a aba) |
| Orientação | Y para cima, **frente em +X**; o lado esquerdo do personagem fica em -Z |
| Extensões | **nenhuma**: o `GLTFLoader` abre direto |

`p2-tripo/detective.glb` exige `EXT_meshopt_compression` e `KHR_mesh_quantization`.

### Proporções

Frações da altura total, que inclui o chapéu e o laço:

| Ponto | Altura |
| --- | --- |
| Olhos (centro da lupa e pupilas) | 0,69 |
| Topo da cabeça sem o chapéu | 0,82 |
| Topo do chapéu sem o laço | 0,94 |
| Queixo | 0,55 |
| Osso `Head` | 0,60 |
| Ombros (`Upperarm`) | 0,53 |
| Cotovelos (`Forearm`) | 0,46 |
| Punhos (`Hand`) | 0,38 |
| Joelhos (`Calf`) | 0,23 |

O topo da cabeça é onde termina a malha do rosto, escondida pelo chapéu. Para a pessoa ter 1,60 m sem o chapéu, a escala é 1,60 / 0,82 = 1,95.

## Para carregar no three.js

- Testado com o three 0.188 do projeto, num visualizador à parte. Ainda não foi testado dentro do jogo.
- O material vem com `doubleSided`. Mantenha: sem isso, dá para ver através da gola e dos gomos do chapéu.
- Para clonar, use `SkeletonUtils.clone`, porque a malha tem esqueleto. O `Rig` (`web/src/rig.ts`) já faz isso.

## Rotações testadas

Nos eixos do personagem, com a mesma conta de `Rig.turn(bone, x, y, z)` e `Rig.bend(bone, axis, angle)`, em radianos:

| Movimento | Osso e valor testado |
| --- | --- |
| Braços para cima, pela frente | `L_Upperarm` e `R_Upperarm`, x = 2,5 |
| Braços para cima, pelo lado | `L_Upperarm`, z = -1,7; `R_Upperarm`, z = 1,7 |
| Braços para a frente | `L_Upperarm` e `R_Upperarm`, x = 1,5 |
| Cotovelo dobrado | `L_Forearm` e `R_Forearm`, `bend` com o eixo `elbow`, 1,7 |
| Passada larga | coxa da frente x = 1,3 e canela x = -1,6; coxa de trás x = -0,5 e canela x = -0,9 |
| Tronco inclinado | `Waist` x = -0,5, z = 0,3; `Spine01` x = -0,3, z = 0,2 |
| Cabeça virada e baixa | `Head` x = -0,4, y = 0,9, z = 0,2 |
| Cabeça virada e erguida | `Head` x = 0,6, y = -0,6, z = -0,3 |

Boné, laço, cabelo, lupa, correia e rosto acompanham só o osso `Head`. A mão inteira, com o polegar, acompanha `Hand`: girar os ossos dos dedos não tem efeito. Também não movem nenhum vértice `BoneRoot`, `Hip`, `NeckTwist01`, `NeckTwist02`, `FacialBone`, `L_Eye`, `R_Eye`, os `*Twist*` e os `*ShareBone`.

## Correções feitas à mão

Tudo por linha de comando, sem gastar crédito. Nenhum osso foi movido.

Na malha:

- O casaco era oco entre a manga e a lapela, e dava para ver através do peito. Ganhou um forro azul por dentro.
- A cabeça só encostava na gola. Ganhou um pescoço, que aparece quando ela inclina.
- O vão entre as pontas do colarinho foi fechado.
- O botão de cima flutuava e foi encostado no casaco.
- Cada ombro ganhou uma bola azul por dentro, que tapa o vão quando o braço sobe.
- O material passou a ter dois lados.

Nos pesos:

- Gola e lapelas ficam no peito. Antes subiam junto com o braço.
- Mangas, axilas e cotovelos foram refeitos pela distância ao eixo do braço.
- A barra do casaco fica presa ao cinto e só se solta mais embaixo. Antes abria um buraco nas costas durante a passada.
- Botões, fivela, bolsos e punhos viraram peças rígidas.
- Cada mão virou um bloco só, e cada perna deixou de sofrer influência da outra.

## Pontos fracos

- A cabeça é tão grande que os braços erguidos pelo lado passam por dentro do cabelo e das abas do chapéu. Pela frente, as mãos aparecem melhor.
- Na passada larga, a coxa da frente atravessa a barra do casaco, que não tem ossos próprios.
- Com o braço à frente, sobra uma dobra pequena atrás do ombro, visível de perto.
- De perfil e de perto, dá para ver o avesso da camisa por baixo da lapela.
- Com a cabeça baixa ou a câmera alta, a aba cobre os olhos.

## Tarefas no Tripo

| Etapa | `task_id` | Resultado | Créditos (tabela) |
| --- | --- | --- | --- |
| Quatro vistas | `01a2b101-f8ad-7c1f-a7ca-595857d9a2d0` | 4 imagens | 0 |
| Smart Mesh P2 (`Nexus-v2.0-20260801`, triângulos, limite 6.000) com textura 2K | `01a2b104-45a2-7e3f-bd4f-a8d9505be0e4` | modelo `01a2b104-c36f-7ccb-b829-fec8970cf8a3` | 100 + 10 |
| Exportação para conferência | `01a2b104-d7a8-75c0-bd9e-7be0decef5c5` | GLB sem esqueleto | 0 |
| Importação da malha corrigida | `01a2b107-5b42-7306-8b33-b0a5270866bf` | modelo `01a2b107-9a3e-77bc-b3f9-a37fbde5528f` | 0 |
| Esqueleto (bípede, padrão Tripo) | `01a2b107-dcb9-7ac4-8458-279afbe34642` | modelo `01a2b108-44dc-785b-97ff-ac35e2cce936` | 20 |
| Exportação final | `01a2b108-763f-7c6e-b1a2-11e1aacbd86d` | `p2-tripo/detective.glb` | 0 |

**Total estimado: 130 créditos**, dentro do limite de 140, com uma única tentativa de cada etapa paga. É a soma da tabela de referência da skill, não a cobrança real: o MCP do Tripo não tem ferramenta de saldo. Confira em studio.tripo3d.ai.

## Árvore de ossos

Os nomes são os mesmos do assassino: veja a árvore em `../killer/notes.md`. Aqui, `Armature` é o nó raiz e `detective` é a malha.
