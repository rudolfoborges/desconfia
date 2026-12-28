# Balcão da farmácia: notas do modelo

Feito no Tripo com **Smart Mesh P2** em 28/12/2026, a partir de `reference.png` (frente) e `side.png` (lado). Sem ossos de animação.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `pharmacy-counter.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/pharmacy-counter.glb` | como o Tripo exportou, com 658 triângulos; só para referência |

## `pharmacy-counter.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 58.256 bytes (57 KB) |
| Malha | 599 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 3,40 × 0,60 × 1,05 m; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da peça está em x = z = 0. Medidas em largura × fundura × altura.

- **Tampo:** plano, em **y = 1,05**. O vidro e as hastes continuam no código, por cima dele.
- **Frente:** painéis em z ≈ 0,144, com ripas até 0,17. A beira do tampo chega a 0,30, e o cano, embaixo, a uns 0,23.
- **Costas:** chapa lisa, em z = -0,30.

## Ajustes feitos sem crédito

- O Tripo entregou a peça sem as costas. Foram fechadas pelo contorno do próprio buraco, com o tampo e o corpo cada um na sua cor.
- Tampo aplainado.
- Redução leve de triângulos, com desvio máximo perto de 1 cm.
- As cópias das duas vistas que foram para o Tripo foram esticadas por script para a proporção pedida. As originais estão intactas.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2baa9-b448-7dc8-b14e-4b29d9c9b764` |
| Modelo | `01a2baaa-30ef-7473-89a8-a275633b232d` |
| Exportação | `01a2baac-2dfe-72df-a694-7eeb4a446aff` |
