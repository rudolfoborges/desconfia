# Aparador: notas do modelo

Feito por script em 26/12/2026, a partir da mesa (`models/table/table.glb`). **Não gastou crédito**, e por isso não tem referência nem original do Tripo.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `sideboard.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |

## `sideboard.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 42.076 bytes (41 KB) |
| Malha | 360 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 1,20 × 0,50 × 0,90 m no tampo; a meia passa 4,5 cm na frente; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da peça está em x = z = 0. Um nó só, `sideboard`. Medidas em largura × fundura × altura.

- **Tampo:** plano em y = 0,90, livre, com x de -0,588 a 0,589 e z de -0,25 a 0,239.
- **Piada:** a gaveta da direita não fecha, por causa de uma meia listrada. A meia chega a z = 0,295.

Do código sai o móvel. A vela da ponta fica.

## Como foi feito

- As pernas são as da mesa, mais finas.
- O tampo, o corpo e as gavetas são blocos novos, com trechos lisos da textura dela.
- A meia e os puxadores foram feitos por script.
