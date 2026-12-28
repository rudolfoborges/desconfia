# Bomba do porão: notas do modelo

Feito no Tripo com **Smart Mesh P2** em 27/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `bilge-pump.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/bilge-pump.glb` | como o Tripo exportou, com 839 triângulos; só para referência |

## `bilge-pump.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 73.632 bytes (72 KB) |
| Malha | 793 triângulos, 2 nós (`bilge-pump` 575 e `beam` 218), 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 0,90 × 0,70 m na base; cano até 1,95 m; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da base está em x = z = 0. Medidas em largura × fundura × altura.

- **`bilge-pump`:** base, tambor, forquilha e cano. O cano sobe atrás, à esquerda, em x = -0,36 e z = -0,26, e termina em uma boca de latão em y = 1,95.
- **`beam`:** a gangorra de 1,50 m, com um punho em cada ponta. Origem no eixo, em **(0, 1,28, 0)**. Gira em torno de **z**. Testada até 0,42 rad para os dois lados (o código usa 0,4): só o miolo passa por dentro da forquilha, como deve.
- **Lugar da placa:** o tambor é plano em **z = 0,29**, com x de -0,25 a 0,25. A placa precisa encolher de 0,62 para **0,50 × 0,16**, em (0, 0,50, 0,295). Testada em imagem.

Do código saem a base, o tambor, o cano em pé e a gangorra. Fica a placa. O cano deitado que sai de y = 1,95 é opcional.

## Ajustes feitos sem crédito

- A gangorra foi separada da forquilha, e os cortes foram fechados.
- A frente do tambor foi aplainada para receber a placa.
- As pontas do pano ganharam o verso.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b7b4-e756-7878-82d7-b0de27aa1b72` |
| Modelo | `01a2b7b5-6333-7b2c-97fe-d0295055b49d` |
| Exportação | `01a2b7b7-cd0b-7d58-9278-c529c03af855` |
