# Alavanca: notas do modelo

**Saiu ruim e não tem GLB para o jogo.** A tentativa paga é de 26/12/2026, no Tripo, com **Smart Mesh P2**, a partir de `referencia.png` (frente) e `lado.png` (lado). O combinado era uma tentativa só, então o trabalho parou aqui, à espera de RB.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `referencia.png` e `lado.png` | as imagens de referência, boas para usar de novo |
| `previa.png` | o modelo com defeito, de frente, em três quartos, de lado e de costas |
| `p2-tripo/alavanca.glb` | o modelo com defeito, como o Tripo exportou |

## O defeito

- Há buracos na frente da placa, ao lado do eixo, no braço e na bola.
- A malha está embolada: 425 das 2.588 arestas são divididas por três faces ou mais, e 126 estão abertas.
- Placa, braço, eixo e bola vieram fundidos em uma peça só. Só os rebites vieram soltos.
- A textura está borrada, com vinho no braço dourado.
- A prévia do próprio Tripo mostra os mesmos buracos: o defeito é do modelo, e não da exportação.

A causa não é conhecida. Os outros três móveis usaram o mesmo método e saíram bons.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa.

| Etapa | ID |
| --- | --- |
| Vistas geradas pelo Tripo, sem custo e não usadas | `01a2b144-f282-744d-bffe-328ce8d8805e` |
| Smart Mesh P2 | `01a2b148-9e23-761b-ae6b-10eff65e7c18` |
| Modelo | `01a2b149-1cb5-711a-b507-b4da88c826ee` |
| Exportação | `01a2b149-88fa-787c-b949-d1f5275da0a2` |
