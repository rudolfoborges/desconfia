# Criado-mudo do hotel: notas do modelo

Feito por script em 26/12/2026, a partir da cômoda (`models/dresser/dresser.glb`), para os dois formarem par. **Não gastou crédito**, e por isso não tem referência nem original do Tripo.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `hotel-nightstand.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |

## `hotel-nightstand.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 26.472 bytes (26 KB) |
| Malha | 160 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 0,55 × 0,55 × 0,60 m no tampo; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro em x = z = 0 é o do tampo. Os puxadores passam dele e chegam a z = 0,32. Um nó só, `hotel-nightstand`.

- **Tampo:** plano em y = 0,60, com x e z de -0,255 a 0,255, livre.
- **Gavetas:** duas. A de baixo está torta e 2 cm aberta.

Do código sai tudo.

## Como foi feito

- Os puxadores e a frente das gavetas são os da cômoda.
- O corpo, o tampo e os pés são blocos novos, com trechos lisos da textura dela. Estreitar o corpo da cômoda amassava a malha.
- A textura é a da cômoda, no mesmo tamanho.
