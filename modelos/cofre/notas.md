# Cofre: notas do modelo

Móvel feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `referencia.png` (frente) e `lado.png` (lado das dobradiças). Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `cofre.glb` | **o que vai para o jogo** |
| `previa.png` | fechado, de frente e em três quartos; aberto, dos dois lados |
| `p2-tripo/cofre.glb` | como o Tripo exportou, com textura de 2K; só para referência |

## `cofre.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 234.608 bytes (229 KB) |
| Malha | 2.994 triângulos, 2 nós, 1 material |
| Textura | 1 JPEG embutido, 1024 × 1024, só cor |
| Medidas do corpo | 0,80 × 1,10 × 0,70 m; base em y = 0, centro em x = z = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

| Nó | Origem | O que tem |
| --- | --- | --- |
| `corpo` | (0, 0, 0) | caixa, pés, rebites, abas das dobradiças e interior escuro e vazio |
| `porta` | (-0,247, 0,575, 0,321), no eixo das dobradiças, à esquerda de quem olha | chapa com costas, disco, maçaneta e pinos das dobradiças |

- **Abrir:** `porta.rotation.y = -1.9`, o valor que o jogo já usa. Testado em imagem.
- **Interior livre:** x de -0,28 a 0,28, y de 0,20 a 0,95, z de -0,29 a 0,26.
- **O que passa da frente do corpo (z = 0,35):** o disco chega a z = 0,43 e a maçaneta a z = 0,51.
- O disco e a maçaneta não giram separados: fazem parte da porta.

`p2-tripo/cofre.glb` exige `EXT_meshopt_compression` e `KHR_mesh_quantization`, e a frente dele está em +X.

## Ajustes feitos sem crédito

- O Tripo já entregou a porta solta do corpo, com o cofre oco. A separação em nós foi feita por script, e não no Blender: não houve corte.
- O interior e as costas da porta estavam abertos e foram fechados.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa.

| Etapa | ID |
| --- | --- |
| Vistas geradas pelo Tripo, sem custo e não usadas | `01a2b144-5188-710c-81ab-85bb90076fb2` |
| Smart Mesh P2 | `01a2b147-a94d-7569-8b8c-393f32663e5e` |
| Modelo | `01a2b148-3f81-75b1-9626-6a1a6a03c078` |
| Exportação | `01a2b148-b223-707b-8372-0264725939f6` |
