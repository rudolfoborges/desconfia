# Raio X de malas: notas do modelo

Feito no Tripo com **Smart Mesh P2** em 27/12/2026, a partir de `reference.png` (frente) e `side.png`. Sem esqueleto.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `x-ray.glb` | **o que vai para o jogo** |
| `preview.png` | frente, três quartos, lado e costas; embaixo, o túnel |
| `p2-tripo/x-ray.glb` | como o Tripo exportou, com 693 triângulos; só para referência |

## `x-ray.glb`

| Item | Valor |
| --- | --- |
| Tamanho | 78.936 bytes (77 KB) |
| Malha | 697 triângulos, 2 nós (`x-ray` 617 e `tunnel` 80), 1 material |
| Textura | 1 JPEG embutido, 512 × 512, só cor |
| Medidas | 0,96 × 0,39 × 1,60 m até o topo do monitor; a prancheta passa 11 cm na frente, e a luz vermelha chega a y = 1,80; base em y = 0 |
| Orientação | Y para cima, frente em +Z |
| Extensões | nenhuma |

O centro da peça está em x = z = 0. Medidas em largura × fundura × altura.

- **`x-ray`:** armário, monitor bege, três botões, prancheta, xícara e antena.
- **Tela:** plana em **z = 0,188**, com x de -0,366 a 0,246 e y de 1,049 a 1,506. O vidro do código, de 0,60 × 0,42 em (-0,05, 1,27, 0,19), foi testado em imagem e cabe.
- **Lugar da placa:** entre o tampo e a porta. A placa precisa encolher de 0,78 × 0,20 para **0,46 × 0,13**, em (0,03, 0,73, 0,235). Testada em imagem.
- **`tunnel`:** o túnel da esteira, com 0,50 em x, 0,76 em z e 0,75 de altura, aberto dos dois lados em x. A origem é o centro da base: ponha em y = 1,15, em cima da esteira. Ele está guardado no mesmo lugar do armário, então **precisa ser separado ao carregar**.
- **Tiras de borracha:** cinco em cada boca, a partir de y = 0,17. Não se mexem.
- **Placas do túnel:** os lados são planos em z = ±0,38 até y = 0,66. As de 0,42 × 0,13 do código, em y = 0,57 e z = ±0,385, foram testadas em imagem.

Do código saem o armário, o monitor, os botões, a antena e as paredes, tampas e tiras dos dois túneis. Ficam o vidro, o desenho das malas, as placas e a lâmpada.

## Ajustes feitos sem crédito

- O monitor foi alargado para a tela chegar ao tamanho pedido.
- O túnel foi feito por script, com as cores da textura do armário. Não gastou crédito.
- As duas vistas foram esticadas por script para a proporção pedida, antes de ir para o Tripo.

## Créditos e tarefas do Tripo

Estimativa de **110 créditos** (P2, 100; textura, 10), pela tabela da skill. O Tripo não mostra o saldo por MCP. Uma tentativa.

| Etapa | ID |
| --- | --- |
| Smart Mesh P2 | `01a2b7b5-ee75-7b25-8b36-77f36c6b8a33` |
| Modelo | `01a2b7b6-6aa8-771d-b427-dc8ec8c88fc5` |
| Exportação | `01a2b7b7-cfb4-7ecf-acc4-f642d74851aa` |
