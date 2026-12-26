# Assassino: notas do modelo

Modelo final feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `referencia.png`. O esqueleto saiu do Tripo com defeito nos braços e foi corrigido fora dele (veja "Correções feitas à mão").

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `assassino.glb` | **o que vai para o jogo**: malha P2 com esqueleto corrigido |
| `previa.png` | imagem do P2 gerada pelo Tripo |
| `p2-tripo/assassino.glb` | P2 como o Tripo exportou, com os ossos dos braços e da mão esquerda errados; só para referência |
| `p1/` | primeira versão, em Smart Mesh P1, com esqueleto bom e notas próprias; fica de reserva |

## `assassino.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 846.328 bytes (cerca de 0,85 MB) |
| Triângulos | 9.217 (6.173 vértices, 1 malha, 1 material) |
| Textura | 1 JPEG embutido, 2048 × 2048, só cor (sem mapas PBR) |
| Esqueleto | 1 skin, 78 ossos |
| Animações | nenhuma |
| Altura | 1,0 unidade; pés em y = 0, topo do chapéu em y = 1 |
| Largura e profundidade | 0,62 em Z (mão a mão) e 0,26 em X |
| Orientação | Y para cima, **frente em +X**; o lado esquerdo do personagem fica em -Z |
| Extensões | **nenhuma**: não usa `EXT_meshopt_compression`, o `GLTFLoader` abre direto |

Os arquivos em `p1/` e `p2-tripo/` exigem `EXT_meshopt_compression` e `KHR_mesh_quantization`.

## Para carregar no three.js

- Testado com o three 0.188 do projeto.
- Para a frente ficar em +Z, gire o modelo com `rotation.y = -Math.PI / 2`.
- A altura é 1, então a escala é a própria altura desejada (por exemplo, `scale.setScalar(2.1)` para 2,1 unidades).
- O material vem com `doubleSided`. Mantenha: sem isso, dá para ver através da gola.
- `material.flatShading = true` marca mais as facetas. Testei só no P1.
- Para clonar, use `SkeletonUtils.clone`, porque a malha tem esqueleto.

## Rotações testadas

Valores somados à rotação de repouso do osso (`osso.rotation`), em radianos:

| Movimento | Osso e eixo |
| --- | --- |
| Coxa para a frente / para trás | `L_Thigh` e `R_Thigh`, `z` negativo / positivo |
| Dobrar o joelho | `L_Calf` e `R_Calf`, `z` positivo |
| Braço para a frente / para trás | `L_Upperarm` e `R_Upperarm`, `z` negativo / positivo |
| Dobrar o cotovelo para a frente | `L_Forearm` e `R_Forearm`, `z` negativo |
| Abrir o braço para o lado e para cima | `L_Upperarm`, `x` positivo; `R_Upperarm`, `y` positivo |
| Tronco para a frente / para trás | `Waist` ou `Spine01`, `z` negativo / positivo |
| Tronco para a direita / para a esquerda do personagem | `Waist` ou `Spine01`, `x` positivo / negativo |
| Fechar a mão | `Index`, `Mid`, `Ring` e `Pinky` (1 a 3), dos dois lados, `z` negativo |

Os lados não são espelhados em todos os eixos. O chapéu acompanha o osso `Head`. Estes ossos existem, mas não movem nenhum vértice: `BoneRoot` e `Hip` (só carregam os filhos), os `*Twist*`, os `*ShareBone`, `FacialBone`, `L_Eye` e `R_Eye`.

## Correções feitas à mão

Na malha, antes de gerar o esqueleto no Tripo:

- O pescoço terminava no ar, acima da gola; foi prolongado para dentro do casaco.
- Oito frestas finas foram fechadas.
- O material passou a ter dois lados.

No esqueleto, depois de exportar:

- Ombros e cotovelos estavam fora das mangas, e a dobra do braço caía perto do punho. Clavículas, braços, antebraços e punhos foram recolocados no centro das mangas, e os pesos dos braços vieram do P1.
- Os ossos da mão esquerda estavam um dedo fora do lugar. Ela virou o espelho da direita, e o polegar foi refeito nas duas.

Cabeça, coluna e pernas são as do Tripo.

## Atenção na hora de animar

O modelo P2 com esqueleto que está no Tripo **continua com os braços errados**, e as animações feitas a partir dele sairiam tortas. As opções são:

1. Animar por código, com as rotações acima.
2. Gerar os movimentos sobre o P1 com esqueleto (`01a2b0d9-8683-7310-94c7-e6f2f9ea5e59`), que tem os mesmos nomes de ossos, e adaptar para o P2. Não testado.
3. Pedir outro esqueleto no Tripo para a malha P2 corrigida (`01a2b0df-a331-7036-a45d-6a05f0f0fb68`). São cerca de 20 créditos e passaria do limite de 140, por isso depende do OK de RB. Pode sair errado de novo.

## Pontos fracos

- Há uma fresta mínima entre a máscara e o capuz, visível só de perfil e de perto.
- A cabeça concentra muitos triângulos; o resto do corpo é leve.
- A barra do casaco não tem ossos próprios: ela segue o quadril e as coxas, sem balanço.
- Com a cabeça baixa ou a câmera alta, a aba do chapéu cobre os olhos.

## Tarefas no Tripo

| Etapa | `task_id` | Resultado | Créditos (tabela) |
| --- | --- | --- | --- |
| Quatro vistas (usadas no P1 e no P2) | `01a2b0d3-87ce-7d13-ad24-c58d35c5e83f` | 4 imagens | 0 |
| P1 com textura e esqueleto | veja `p1/notas.md` | reserva | 65 |
| Smart Mesh P2 (`Nexus-v2.0-20260801`, triângulos, limite 9.000) com textura 2K | `01a2b0dc-7e61-7348-90af-c0085e5348f0` | modelo `01a2b0dd-4710-7c1a-98e0-6fdf012f5c78` | 100 + 10 |
| Exportação para conferência | `01a2b0dd-fa27-7071-82b5-087379f93083` | GLB sem esqueleto | 0 |
| Importação da malha corrigida | `01a2b0df-8edf-784c-871e-af137c266329` | modelo `01a2b0df-a331-7036-a45d-6a05f0f0fb68` | 0 |
| Esqueleto (bípede, padrão Tripo) | `01a2b0e0-16f1-7dfd-8a47-e2ed5f41f205` | modelo `01a2b0e1-ed79-71ab-a238-3e40a67a5511` | 20 |
| Exportação final | `01a2b0e2-9a8a-741a-891e-d5c4c95ac415` | `p2-tripo/assassino.glb` | 0 |

**Total estimado: 195 créditos**, sendo 130 do P2 (limite de 140) e 65 do P1. É a soma da tabela de referência da skill, não a cobrança real. O MCP do Tripo não tem ferramenta de plano nem de saldo; confira os dois em studio.tripo3d.ai.

## Movimentos que combinam com um vilão desastrado

Nenhum foi gerado nem assistido: a escolha é pelo nome do preset. Aplique com `tripo_retarget_model`, `motion_source: preset`, sobre um modelo com esqueleto que esteja no Tripo (veja "Atenção na hora de animar"). A tabela da skill estima 10 créditos por movimento.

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
