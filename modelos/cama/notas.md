# Cama: notas do modelo

Feito no Tripo com **Smart Mesh P2**, em 26/12/2026, a partir de `referencia.png` (frente) e `lado.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `cama.glb` | **o que vai para o jogo** |
| `previa.png` | frente, três quartos, lado e costas |
| `p2-tripo/cama.glb` | como o Tripo exportou; só para referência |

## `cama.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 143.748 bytes (140 KB) |
| Malha | 1.449 triângulos, 1 nó, 1 material |
| Textura | 1 JPEG embutido, 1024 × 1024, só cor |
| Medidas | 2,20 × 1,75 × 2,30 m; base em y = 0, centro em x = z = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

Um nó, `cama`, com a origem no centro da base.

- **Colchão:** topo plano em y = 0,72, com x de -0,70 a 0,70 e z de 0 a 0,60. A carta foi testada em imagem em (0,10, 0,722, 0,50).
- **Travesseiros:** até y = 0,93, com z de -0,95 a -0,50.
- **Pé da cama:** travessa em y = 0,62 e bolas até 0,79.
- **Vão embaixo:** 0,31 m. A câmera de quem se esconde está em y = 0,30, a 1 cm do estrado: baixe para uns 0,20 (não testado).

## Ajustes feitos sem crédito

- A colcha veio lisa. Pintei os retalhos por script.
- A cabeceira veio sem o painel da frente. Fiz um, com tábuas pintadas.
- O pé da cama foi alargado para acompanhar a cabeceira, e o fundo do colchão ficou escuro.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo. `lado.png` é a original.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa, com limite pedido de 1.400 faces.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b219-cb6e-7648-a175-88fbda0df887` |
| Modelo | `01a2b21a-a383-7d5b-93dc-245b3c0cdefb` |
| Exportação | `01a2b21d-bd55-7341-a060-233ddd0be8fc` |
