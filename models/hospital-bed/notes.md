# Cama de hospital: notas do modelo

Feito no Tripo com **Smart Mesh P2** em 28/12/2026, a partir de `front.png` (frente) e `side.png` (`reference.png` é o desenho de três quartos). Sem ossos de animação.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `hospital-bed.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas |
| `p2-tripo/hospital-bed.glb` | como o Tripo exportou, com 927 triângulos; só para referência |

## `hospital-bed.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 90.536 bytes (88 KB) |
| Malha | 899 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 0,95 × 2,00 × 1,30 m; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da peça está em x = z = 0. Medidas em largura × fundura × altura.

- **Frente:** cabeceira em -z, pé da cama em +z, com a prancheta para fora.
- **Topo:** o cobertor é plano, em **y = 0,68**. O colchão descoberto, perto da cabeceira, fica entre 0,64 e 0,68. O travesseiro chega a 0,85.
- **Vão livre embaixo:** de y = 0 até **0,39**, em toda a área entre as rodas. Não há travessa nem eixo no caminho.
- **Rodas:** raio 0,095, perto de x = ±0,41 e z = ±0,90.

Do código sai tudo o que `'hospital-bed'` desenha em `web/src/hospital-furniture.ts`.

## Ajustes feitos sem crédito

- As quatro rodas e os garfos foram refeitos por script. Os do Tripo saíram em diagonal.
- Colchão, cobertor, travesseiro e prancheta foram simplificados, cada um à parte.
- A borda de baixo do colchão entrou no estrado, para não abrir fresta.
- As cópias das duas vistas que foram para o Tripo foram esticadas por script para a proporção pedida. As originais estão intactas.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2ba94-f42b-70d2-9aa9-967340adaaba` |
| Modelo | `01a2ba95-7021-767c-90ac-c4775d6e13ee` |
| Exportação | `01a2ba96-d712-732a-9833-c1cfd633b142` |
