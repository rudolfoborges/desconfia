# Tomógrafo: notas do modelo

Feito no Tripo com **Smart Mesh P2** em 28/12/2026, a partir de `reference.png` (frente) e `side.png` (lado). Sem ossos de animação.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `ct-scanner.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/ct-scanner.glb` | como o Tripo exportou, com 1.189 triângulos; só para referência |

## `ct-scanner.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 112.420 bytes (110 KB) |
| Malha | 1.199 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 1024 × 1024, só cor |
| Medidas | 2,50 × 1,00 × 2,20 m; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da peça está em x = z = 0. Medidas em largura × fundura × altura.

- **Furo:** atravessa a peça. Centro em **(0, 0,90)** e raio livre de **0,525**.
- **Anel:** raio de fora 0,80. Vai de z -0,50 (atrás) a 0,42 (frente).
- **Corpo:** face da frente em z ≈ 0,32 e a de trás em -0,41.
- **Rodo:** encostado na frente, à esquerda de quem olha, até z = 0,50. Faz parte da mesma malha.
- **Botões:** vermelho e verde, no alto à esquerda.

## Ajustes feitos sem crédito

- O furo voltou a ser um círculo, com o raio pedido.
- Tubo escuro por dentro, ligado aos dois anéis: o Tripo deixou o furo sem parede.
- As beiras do corpo foram puxadas para trás do anel, onde havia frestas.
- O rodo andou para dentro dos 2,50 de largura.
- Redução leve de triângulos, com desvio máximo perto de 1 cm.
- As duas vistas foram para o Tripo **sem esticar**, para o anel sair redondo. A largura foi acertada depois, só fora do anel. As originais estão intactas.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2baa7-ed27-7e02-8caf-21824c522fb3` |
| Modelo | `01a2baa8-81da-7d34-9034-61848f3384f1` |
| Exportação | `01a2baac-2822-7adc-867a-de923bc11a53` |
