# Arca: notas do modelo

Feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `referencia.png` (frente) e `lado.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `arca.glb` | **o que vai para o jogo** |
| `previa.png` | fechada e aberta |
| `p2-tripo/arca.glb` | como o Tripo exportou, com textura de 2K; só para referência |

## `arca.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 162.504 bytes (159 KB) |
| Malha | 2.172 triângulos, 2 nós, 1 material |
| Textura | 1 JPEG embutido, 1024 × 1024, só cor |
| Medidas | 1,80 × 0,80 × 1,00 m, contando argolas e rebites; base em y = 0, centro em x = z = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

| Nó | Origem | O que tem |
| --- | --- | --- |
| `corpo` | (0, 0, 0) | caixa oca, pés, cintas, rebites e argolas |
| `tampa` | (0, 0,545, -0,468), no eixo da dobradiça | tampa oca, cintas e rebites |

- **Abrir:** `tampa.rotation.x = -1.7`. Testado em imagem. Aberta, ela chega a uns 0,30 m atrás do corpo.
- **Faixa livre para os discos:** plana em z = 0,444, com x de -0,615 a 0,615 e y de 0,165 a 0,475. Os seis discos do código (raio 0,085, passo 0,2) cabem com o centro em y = 0,32, testado em imagem.
- **Vão interno:** x de -0,80 a 0,80, z de -0,37 a 0,37, fundo em y = 0,17.

`p2-tripo/arca.glb` exige `EXT_meshopt_compression` e `KHR_mesh_quantization`, e a frente dele está em +X.

## Ajustes feitos sem crédito

- O Tripo já entregou a tampa solta e as duas partes ocas. Só escureci o interior.
- A faixa do meio foi alargada para caberem os discos. Rebites e argolas mantêm a proporção.
- Na parte de trás, uma mancha dourada perto das quinas virou madeira.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 2200 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b1f6-5fbf-70da-8a21-8ef9447f8e48` |
| Modelo | `01a2b1f6-f88f-7467-843b-7a2e5fafb9b4` |
| Exportação | `01a2b1f7-5e0c-7e30-96a0-cdfd7107e92d` |
