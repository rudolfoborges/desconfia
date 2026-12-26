# Assassino: notas do modelo

Gerado no Tripo em 26/12/2026 a partir de `referencia.png`.

## Arquivo

| Item | Valor |
| --- | --- |
| Arquivo | `assassino.glb`, 623.924 bytes (cerca de 0,6 MB) |
| Triângulos | 8.698 (5.910 vértices, 1 malha, 1 material) |
| Textura | 1 JPEG embutido, 2048 × 2048, só cor (sem mapas PBR) |
| Esqueleto | 1 skin, 78 ossos |
| Animações | nenhuma |
| Altura | 1,0 unidade; pés em y = 0, topo do chapéu em y = 1 |
| Largura e profundidade | 0,62 em Z (mão a mão) e 0,27 em X |
| Orientação | Y para cima, **frente em +X**; o lado esquerdo do personagem fica em -Z |

## Para carregar no three.js

- O arquivo **exige** `EXT_meshopt_compression` e `KHR_mesh_quantization`. Chame `loader.setMeshoptDecoder(MeshoptDecoder)` (de `three/addons/libs/meshopt_decoder.module.js`) antes de carregar. Testado com o three 0.188 do projeto.
- Para a frente ficar em +Z, gire o modelo com `rotation.y = -Math.PI / 2`.
- A altura é 1, então a escala é a própria altura desejada (por exemplo, `scale.setScalar(2.1)` para 2,1 unidades).
- `material.flatShading = true` deixa as facetas mais marcadas, mais perto da referência. Testado; as normais do arquivo são um pouco suavizadas.
- Para clonar, use `SkeletonUtils.clone`, porque a malha tem esqueleto.

## Rotações testadas

Valores somados à rotação de repouso do osso, em radianos:

| Movimento | Osso e eixo |
| --- | --- |
| Coxa para a frente / para trás | `L_Thigh` e `R_Thigh`, `z` negativo / positivo |
| Dobrar o joelho | `L_Calf` e `R_Calf`, `z` positivo |
| Dobrar o cotovelo para a frente | `L_Forearm` e `R_Forearm`, `z` negativo |
| Abrir o braço para o lado | `L_Upperarm`, `x` positivo; em `R_Upperarm` o mesmo sinal faz o contrário |

O chapéu acompanha o osso `Head`. Estes ossos existem, mas não movem nenhum vértice: `BoneRoot` e `Hip` (só carregam os filhos), os `*Twist*`, os `*ShareBone`, `FacialBone`, `L_Eye` e `R_Eye`. Para virar a cabeça, use `Head`.

## Correção feita à mão

O Tripo entregou a aba do chapéu com uma ponta comprida para a frente, que tapava os olhos. Era um único vértice fora do lugar. Ele foi trazido para o contorno da aba, as normais em volta foram recalculadas e a malha corrigida voltou ao Tripo antes do esqueleto. O modelo com esqueleto que está lá já tem o chapéu certo, então as animações podem sair direto dele.

## Pontos fracos

- Com o tronco muito inclinado, os botões se afastam um pouco do casaco.
- Há um degrau pequeno na frente dos joelhos, visível de perfil e de perto.
- A nuca, coberta pelo capuz preto, é irregular e concentra muitos triângulos. O chapéu e a gola escondem a maior parte.
- A barra do casaco não tem ossos próprios: ela segue o quadril e as coxas, sem balanço.

## Tarefas no Tripo

| Etapa | `task_id` | Resultado | Créditos (tabela) |
| --- | --- | --- | --- |
| Quatro vistas | `01a2b0d3-87ce-7d13-ad24-c58d35c5e83f` | 4 imagens, todas usadas | 0 |
| Smart Mesh P1 (`Nexus-v1.0-20260214`, limite 9.000) com textura 2K | `01a2b0d5-7ff4-7e14-9d5d-f5e245962cb3` | modelo `01a2b0d5-f3c0-7b48-82e5-4ea7cf18fcfe` | 35 + 10 |
| Exportação para conferência | `01a2b0d6-c5a4-79d2-b4b4-9945acc7de24` | GLB sem esqueleto | 0 |
| Importação da malha corrigida | `01a2b0d8-ca5d-79ad-889e-b790e95c9f42` | modelo `01a2b0d9-1724-77bb-bc31-e7cc5c2e7d0c` | 0 |
| Esqueleto (bípede, padrão Tripo) | `01a2b0d9-5e2f-7b09-8f58-52d3a075e4d7` | **modelo final `01a2b0d9-8683-7310-94c7-e6f2f9ea5e59`** | 20 |
| Exportação final | `01a2b0da-2728-733f-83c6-fbb5b5438fc7` | `assassino.glb` | 0 |

**Total estimado: 65 créditos.** É a soma da tabela de referência da skill, não a cobrança real. O MCP do Tripo não tem ferramenta de plano nem de saldo; confira os dois em studio.tripo3d.ai.

## Movimentos que combinam com um vilão desastrado

Nenhum foi gerado nem assistido: a escolha é pelo nome do preset. Aplique com `tripo_retarget_model`, `motion_source: preset`, sobre o modelo final. A tabela da skill estima 10 créditos por movimento.

| Uso no jogo | `motion_id` | Alternativas |
| --- | --- | --- |
| Andar | `preset:biped:walk` | `preset:biped:swagger` (andar pomposo) |
| Procurar | `preset:biped:look_around` | `preset:biped:turn` |
| Parado | `preset:biped:idle` | `preset:biped:wait`, `preset:biped:standing_relax`, `preset:biped:scratch` |
| Cair | `preset:biped:fall` | `preset:biped:dive` |
| Tropeçar | não há preset de tropeço | `preset:biped:hit_to_stomach`, `preset:biped:hit_to_body_01`, ou um trecho de `preset:biped:fall` |
| Bater a cabeça | `preset:biped:hit_to_head` | `preset:biped:hurt` |
| Correr atrás | `preset:biped:run` | `preset:biped:freaky` |
| Levar susto | `preset:biped:frightened` | `preset:biped:scared_01`, `preset:biped:scared_02` |
| Frustração | `preset:biped:frustrated_01` | `preset:biped:complain_01`, `preset:biped:angry_01`, `preset:biped:defeat_02` |
| Risada de vilão | `preset:biped:laugh_01` | `preset:biped:laugh_02` |

Um tropeço sob medida pode ser pedido em texto com `tripo_text_to_motion` (20 créditos na tabela, mais o retarget).

## Árvore de ossos

`Armature` é o nó raiz e `vilao` é a malha; os demais são ossos.

```text
Armature
  vilao (malha)
  BoneRoot
    Hip
      Pelvis
        L_Thigh
          L_Calf
            L_Foot
              L_ToeBase
            L_CalfTwist01
              L_CalfTwist02
            L_KneeShareBone
          L_ThighTwist01
            L_ThighTwist02
        R_Thigh
          R_Calf
            R_KneeShareBone
            R_Foot
              R_ToeBase
            R_CalfTwist01
              R_CalfTwist02
          R_ThighTwist01
            R_ThighTwist02
      Waist
        Spine01
          Spine02
            NeckTwist01
              NeckTwist02
                Head
                  FacialBone
                    R_Eye
                    L_Eye
            L_Clavicle
              L_Upperarm
                L_Forearm
                  L_ForearmTwist01
                    L_ForearmTwist02
                  L_ElbowShareBone
                  L_Hand
                    L_Pinky1
                      L_Pinky2
                        L_Pinky3
                    L_Ring1
                      L_Ring2
                        L_Ring3
                    L_Mid1
                      L_Mid2
                        L_Mid3
                    L_Index1
                      L_Index2
                        L_Index3
                    L_Thumb1
                      L_Thumb2
                        L_Thumb3
                L_UpperarmTwist01
                  L_UpperarmTwist02
            R_Clavicle
              R_Upperarm
                R_Forearm
                  R_ElbowShareBone
                  R_ForearmTwist01
                    R_ForearmTwist02
                  R_Hand
                    R_Ring1
                      R_Ring2
                        R_Ring3
                    R_Mid1
                      R_Mid2
                        R_Mid3
                    R_Thumb1
                      R_Thumb2
                        R_Thumb3
                    R_Index1
                      R_Index2
                        R_Index3
                    R_Pinky1
                      R_Pinky2
                        R_Pinky3
                R_UpperarmTwist01
                  R_UpperarmTwist02
```
