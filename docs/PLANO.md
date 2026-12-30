# (Des)Confia: do protótipo ao jogo

26/12/2026 · aprovado por RB, que liberou 3.950 créditos do Tripo

O protótipo de dois cômodos já virou uma mansão de quatro pisos, com quatro enigmas, seis personagens, voz e um crime sorteado para desvendar. Este plano leva dela até o jogo descrito no [PRD](PRD.md). Cada etapa termina com algo que dá para jogar.

O teste com três pessoas em casas diferentes fica para quando a família puder. O risco de seguir sem ele é descobrir tarde que algo não tem graça, então as etapas mais caras em créditos começam com uma peça só.

## Etapas

| # | Etapa | Pronta quando | Créditos do Tripo |
| --- | --- | --- | --- |
| 1 | **Base do 3D:** tela de carregamento, contador do apagão e um jeito único de carregar modelos | Feita | 0 |
| 2 | **Personagens:** seis modelos com esqueleto, corpo mole e escolha na sala de espera | Feita | cerca de 780 |
| 3 | **Servidor arrumado:** as camadas descritas no [AGENTS.md](../AGENTS.md), sem mudar nada no jogo | Feita | 0 |
| 4 | **Mansão completa, ainda em blocos:** mais de um andar, com escada de verdade, porão, sótão, portas trancadas, dois enigmas novos, um esconderijo a menos do que pessoas, com fuga, entrada e rota sorteadas para o assassino, com som avisando de onde ele vem, e até 6 pessoas | Construída. Falta gente de verdade medir se dura de 30 a 45 minutos | 0 |
| 4a | **Progresso dos enigmas:** a tela mostra quantos existem, quantos faltam e o que fazer em cada um, e o mordomo dá dica quando o grupo empaca | Construída. Falta gente de verdade dizer se deu para se situar | 0 |
| 4b | **Voz dentro do jogo**, sem app nenhum: mais baixa com a distância e abafada no armário | Construída e no ar. O primeiro grupo achou o Safari sem voz, isso foi corrigido, e o grupo já conversou por iPhone | 0 |
| 4c | **Caderno de anotações:** guarda o que a pessoa lê e mostra ao lado do cofre, do relógio e da arca | Feita | 0 |
| 4d | **Partida guardada no Postgres:** uma versão nova entra no ar sem perder quem está jogando | Feita | 0 |
| 4e | **Mais risada:** casca de banana, assassino que ouve quem ri no esconderijo e sopa do caldeirão, mais a tela de entrada em forma de convite | Construída. Falta gente de verdade dizer se fez rir e se o limite do microfone está bom | 0 |
| 5 | **Móveis:** primeiro relógio, armário, cofre e alavanca, que são os que se mexem; depois o que cada cômodo pedir | Relógio, armário e cofre estão no jogo. A alavanca saiu com buracos do Tripo e ficou montada em código. Livro, vela, carta, arca e quadro de luz também, e o livro vem até a mão de quem lê. Sofá, lareira, poltrona, piano, fogão, camas, banheira, armadura, penteadeira e cadeiras entraram em 26/12/2026. O resto da casa segue em blocos | cerca de 2.090 gastos; 110 por móvel |
| 6 | **Crime e pistas:** vítima, lugar e método sorteados, pista que só quem pegou lê e a votação final | Construída: robôs ganharam partidas inteiras só com o texto das pistas. Falta gente de verdade dizer se a dedução diverte | 0 |
| 7 | **Sabotador:** com 4 pessoas ou mais, uma recebe um papel secreto e uma mentira para cada pista. Quem acha o sino pode chamar a votação, e a pessoa mais votada anda com ele até o fim | Construído. Falta gente de verdade dizer se dá para mentir por voz e se 45 segundos bastam para a conversa | 0 |
| 8 | **No ar:** Cloudflare e Railway | Publicada em [desconfia.code04.dev](https://desconfia.code04.dev). Falta a família jogar de casas diferentes, sem outro app | 0 |
| 8a | **Pedidos da primeira partida com o sabotador:** o assassino segue o sino, mapa no canto, lista de quem está falando e bilhete que explica a sabotagem | Construído. Falta gente de verdade dizer se dá tempo de virar estátua e se o mapa não tira o medo | 0 |
| 9 | **Enredos da mansão:** 3 ou 4 histórias na mesma casa, cada uma com os seus enigmas e lugares. Quem joga de novo cai na história que o grupo jogou menos | Construídos os quatro: *Crime à meia-noite*, *O jantar do general*, *O testamento da condessa* e *A sessão espírita*. Robôs ganharam partidas inteiras em todos, só com o que uma pessoa vê ou lê. Falta gente de verdade dizer quais fazem rir | 0: os objetos novos são desenhados em código |
| 10 | **Segundo cenário, o hotel na neve:** primeiro a planta em blocos, com o elevador; depois os enigmas, os móveis, a música e as falas | Construído, com elevador, música e quatro enredos só dele, também ganhos por robôs do começo ao fim. Os quinze móveis só do hotel têm modelo do Tripo. Falta RB jogar | uns 1.540 |
| 11 | **Terceiro cenário, o cruzeiro:** a planta em blocos com a onda, depois os quatro enredos, e só então os móveis, a música e as falas | Proposta escrita no [PRD](PRD.md#terceiro-cenário-o-cruzeiro-1). RB liberou em 26/12/2026. A planta em blocos e a onda estão no ar desde 27/12/2026, a pedido de RB, com um enredo provisório. RB jogou, gostou da onda e pediu enigmas que não repitam os da mansão: a lista foi refeita no PRD. Os quatro enredos estão no ar, com 16 enigmas que não se repetem, falas e efeitos, e robôs ganharam partidas inteiras em todos. Os 14 móveis só do navio e a música entraram em 27/12/2026. Falta gente de verdade dizer o que faz rir | uns 1.540 |
| 11a | **Mais competição:** placar durante a partida, lençol de fantasma e coroa para quem venceu | **Pronta** em 27/12/2026, em uma build só. As regras estão no [PRD](PRD.md#placar-lençol-e-coroa) | 0: tudo desenhado em código |
| 12 | **Quarto cenário, o hospital abandonado:** uma sala de amostra para medir sombra e reflexo nos celulares, depois a planta em blocos com a doença que pega, os quatro enredos, e só então os móveis, a música e as falas | Proposta no [PRD](PRD.md#quarto-cenário-o-hospital-abandonado-1). RB liberou os blocos em 27/12/2026, e o hospital inteiro está **no ar desde 28/12/2026**, a pedido de RB: planta de quatro pisos, 35 lugares para se enfiar (9 são armários), seis entradas do assassino, a doença que pega, a luz com sombra e reflexo e os quatro enredos, com falas e efeitos e partidas inteiras jogadas por 2 a 6 robôs. RB aprovou os [desenhos das 20 peças](hospital-furniture.jpg) em 28/12/2026, e os 20 modelos já estão no jogo. A música está pronta: a da sala de espera, que ninguém desligou há trinta anos. Falta ouvir RB e o grupo, e medir em celulares de verdade | uns 2.200, com 20 peças |
| 12a | **Escolher o cenário no saguão**, e voltar para lá no fim de cada partida. Sobe junto com o hospital | Construído em 27/12/2026 e no ar desde 28/12/2026, junto com o hospital, com as regras no [PRD](PRD.md#escolher-o-cenário-no-saguão). Em dez trocas seguidas no computador, a memória voltou sempre ao mesmo lugar. Falta medir em um celular de verdade | 0 |
| 12b | **Impostor que cai:** um áudio engraçado, sorteado entre três, avisa todo mundo que o cúmplice foi embora, e a partida segue sem impostor, mesmo que a pessoa volte ou outra entre no lugar | Construído e no ar em 29/12/2026, junto com a 12c, com as regras no [PRD](PRD.md#a-tarefa) | 0 |
| 12c | **Impostor com tarefa:** ele precisa aprontar em um móvel, com prazo, para ter o direito de abrir uma pista. Falhou, todos ouvem; descoberto no sino, perde o papel. Vale também com 3 pessoas | Construído em 29/12/2026, com 20 artes, cinco em cada lugar. **No ar desde 29/12/2026**, a pedido de RB. Falta gente de verdade dizer se a tarefa diverte | 0 no Tripo; as 15 falas e os 5 efeitos gastaram 610 créditos da ElevenLabs |
| 13 | **Game em inglês:** código, comentários e nomes dos assets do navegador, sem mudar nada do que a pessoa vê ou ouve | Pedido por RB em 28/12/2026. Feito: as mesmas 32 partidas gravadas passaram pela página antiga e pela nova, e o texto, a imagem, o som e as mensagens saíram iguais. Os 16 enredos também foram jogados com servidor de verdade, no tamanho do computador e do celular. No ar desde 28/12/2026 | 0 |
| 14 | **Servidor e banco em inglês:** código, comentários, testes, ids e log, e a tabela `salas`, que vira `rooms` | Pedido por RB em 28/12/2026. **No ar desde 28/12/2026.** As mesmas 102 partidas gravadas no servidor antigo e no novo saíram iguais, 271 mil linhas, e 10.325 salas guardadas foram convertidas sem diferença. Os 16 enredos foram jogados no navegador, na página nova e na que está no ar | 0 |
| 15 | **Luz da mansão:** sombra, piso encerado, luar e brasa, a partir do que foi feito no hospital | Pedido por RB em 29/12/2026. Construído, com as regras no [PRD](PRD.md#a-luz-da-mansão), e **no ar desde 29/12/2026**. Os quatro enredos começaram no navegador, com apagão e assassino, e um deles também em tela de celular deitada. O hospital ficou idêntico, e a memória volta ao mesmo número em dez trocas. O teste no celular do RB está na linha 15c | 0: tudo desenhado em código |
| 15a | **Luz do hotel:** âmbar por dentro, azul de neve pelas janelas e fogo no chão | Pedido por RB em 29/12/2026. Construído, com as regras no [PRD](PRD.md#a-luz-do-hotel), e **no ar desde 29/12/2026**, junto com a mansão e o navio. Os quatro enredos começaram no navegador, com apagão, e um deles em tela de celular deitada. O elevador subiu com a luz nova. Mansão e hospital ficaram idênticos. O teste no celular do RB está na linha 15c | 0: tudo desenhado em código |
| 15b | **Luz do navio:** lua que balança no chão, piscina acesa e mar nas vigias | Pedido por RB em 29/12/2026. Construído, com as regras no [PRD](PRD.md#a-luz-do-navio), e **no ar desde 29/12/2026**. Os quatro enredos começaram no navegador, três deles com apagão, e o do queijo em tela de celular deitada, com onda. Mansão, hotel e hospital ficaram idênticos, e a memória volta ao mesmo número em dez trocas. RB aprovou no mesmo dia e pediu mais testes antes de publicar, na linha 15c. O teste no celular do RB está na linha 15c | 0: tudo desenhado em código |
| 15c | **Testar a luz nova antes de publicar**, na mansão, no hotel e no navio | Pedido por RB em 29/12/2026. Os 16 enredos, resolvidos por robôs, rodaram no navegador do começo ao fim, com enigmas, apagão, assassino, reunião e votação, e cada cômodo foi comparado com a versão de antes: 2.740 pares de fotos. Três defeitos apareceram e foram corrigidos: quem parava na luz de uma janela via tudo azul; depois de o celular tirar o jogo da tela e devolver, as sombras dos móveis sumiam; e, se isso acontecesse com a casa sendo montada, a tela ficava preta até o fim. No Safari de um iPhone simulado, os quatro lugares foram do começo ao fim, entre 44 e 60 quadros por segundo. Publicado por ordem de RB no mesmo dia; no ar, uma sala de teste em cada lugar abriu sem erro, e a tela derrubada voltou. Depois, RB jogou no celular dele, e o jogo rodou liso; ele não disse em quais lugares. Falta ouvir o grupo | 0 |
| 16 | **Aplicativo de Android:** o jogo de hoje dentro de um aplicativo, com o Capacitor, sem largar a página | Pedido por RB em 29/12/2026, depois de descartar a Godot e a Unity. Construído, e testado em um emulador do Pixel 10 Pro: criou sala no servidor que está no ar, jogou com uma pessoa na página, pediu o microfone, convidou, saiu e voltou. No mesmo dia, RB testou no Galaxy S24 Ultra dele e achou muito bom. Falta a voz com outras pessoas, que o emulador não prova: RB vai testar com o grupo. Depois vem o iPhone | 0 |
| 16a | **Google Play:** pacote assinado, privacidade, termos, bloquear e denunciar, textos e imagens da loja | Pedido por RB em 29/12/2026. Construído. O servidor e a página estão **no ar desde 29/12/2026**, a pedido de RB; o aplicativo ainda não foi enviado à loja. No navegador, a voz parou nos dois sentidos ao bloquear e voltou ao desbloquear, e a denúncia chegou ao log. O pacote assinado rodou no emulador, com o servidor que está no ar. No endereço público, uma denúncia de teste chegou ao Sentry sem o apelido, e o alerta disparou. RB aprovou as telas no mesmo dia. O contato é `contato@code04.com`, escolhido por RB. Faltam a conta no Google e um celular de verdade com o pacote assinado. O passo a passo está em [LOJA.md](LOJA.md) | 0 |
| 17 | **Móveis da mansão refeitos no Blender:** as peças paradas, uma por uma, com o ChatGPT | Pedido por RB em 29/12/2026. As três primeiras foram a armadura, a cama e a poltrona. Outras 23 entraram em 30/12/2026, 13 delas usadas também em outros cenários, e estão **no ar desde 30/12/2026**, por ordem de RB. Cada peça foi fotografada antes e depois no mesmo ponto da mansão, os 11 esconderijos dela abriram e fecharam, e o que os enredos põem em cima dos móveis continua apoiado. A maioria dos cômodos da mansão ganhou de 10% a 25% de triângulos, e o jogo ficou 2,6 MB maior. Falta ver em um celular de verdade. A próxima leva pode ser a dos lustres, molduras e janelas | 0 |

**Tirar os nomes antigos do servidor.** O servidor e a página em inglês foram ao ar em 28/12/2026. A partir de 30/12/2026, quando não houver mais sala guardada nem página aberta de antes, dá para apagar o pacote `legacy`, a rota `/api/voz`, o `?sala=` do WebSocket, os nomes antigos em `voice.ts` e, com uma V3, a view `salas`. Voltar ao servidor antigo depende dessa view.

**Publicar o saguão.** O servidor vai primeiro, e a página, logo depois. A página antiga joga normalmente com o servidor novo, em salas criadas por ela. Se cair em uma sala que muda de cenário, recarrega sozinha.

**O que foi testado antes de publicar o hospital.** RB pediu bastante teste, e mandou publicar em 28/12/2026. O próximo cenário passa pela mesma lista:

- [x] A suíte inteira do servidor passa, e robôs ganham e perdem os quatro enredos do começo ao fim, com 2, 4 e 6 pessoas.
- [x] Cada esconderijo foi visto por dentro, e nenhum modelo tampa a vista nem o caminho.
- [x] Cada enigma foi jogado na tela, com teclado e mouse e com toque, em tela de celular deitada. Os seis que faltavam (maca, receita, arquivo, correio de tubo, sonâmbulo e múmia) foram até o fim só com o dedo, com robôs no resto do grupo.
- [x] As quatro doenças foram pegas e curadas, e ninguém fica preso nelas.
- [x] Em dez trocas de cenário, a memória volta ao mesmo número. O quadro do hospital custa mais que o da mansão, mas cabe em 60 por segundo no Mac do RB. Os quadros por segundo em um celular de verdade entram no último item.
- [x] Mansão, hotel e navio continuam iguais, também em salas guardadas pela versão que está no ar: 252 delas, de todos os enredos, abriram e foram até o fim.
- [ ] RB jogou no computador e em um celular de verdade.

Tudo o que está marcado foi testado em 28/12/2026. Depois de publicar, os quatro lugares abriram e começaram no endereço público, com duas pessoas, uma delas em tela de celular.

**Por que a casa cresce antes dos móveis.** RB achou a casa pequena, com um pavimento só. Fechar a planta em blocos primeiro sai de graça, mostra o tamanho certo e diz quais móveis cada cômodo pede. Só então vale gastar no Tripo.

**Quanto dá para gastar.** Os créditos são estimativa pela tabela do Tripo, no Smart Mesh P2: cerca de 130 por personagem com esqueleto e 110 por móvel. Dos 3.950, os seis personagens levam uns 780. Os quatro primeiros móveis levaram uns 440, os cinco objetos seguintes, uns 550, e os dez móveis dos cômodos, uns 1.100. RB comprou mais, e o saldo foi a 2.080. Os quinze móveis do hotel levaram uns 1.540. Os últimos 540 foram para cinco peças que as duas casas usam (caldeira, cristaleira, mesa, bancada e barris), e delas saíram, sem gastar, a mesa de jantar, o aparador e a despensa. RB colocou mais 2.000 para o navio, e os 14 móveis dele levaram uns 1.540. Para o hospital, RB completou o que faltava, e as 20 peças levaram uns 2.200. As estantes de livros da mansão continuam em formas simples.

**ElevenLabs.** Em 29/12/2026, restavam cerca de 84.100 créditos. As 122 falas e os 69 efeitos dos enredos do hospital custaram uns 6.100. A música do navio e a do hospital, de 80 segundos cada, custaram 1.120 cada uma. Os dois enredos novos da mansão e o hotel inteiro, com quatro enredos, música, efeitos e quase 200 falas, custaram uns 7.500.

**Enredo aposentado.** O *Ensaio geral*, provisório do navio, saiu do sorteio, mas continua no código (`retired`, em `cruise.go`), para as salas guardadas com ele chegarem ao fim. O banco esquece uma sala depois de um dia parada: na primeira publicação depois de 29/12/2026, dá para apagar `cruise_rehearsal.go`, `cruise-rehearsal.ts` e as falas que só ele usa.

RB liberou a publicação em 26/12/2026. Antes da 7, vale fazer o teste sem código descrito no PRD, porque ele mostra de graça se a desconfiança funciona.

## Os seis personagens

As imagens dos seis estão em [characters.jpg](../models/characters.jpg), aprovadas por RB em 26/12/2026. Cada um tem uma silhueta que se reconhece no escuro e um jeito que aparece na pose e nos gestos.

| Personagem | Silhueta | Cor | Jeito |
| --- | --- | --- | --- |
| A turista | Boia de flamingo na cintura e chapéu de praia | Rosa | Chegou achando que era hotel com piscina |
| A atriz | Turbante enorme e echarpe de plumas | Mostarda | Faz pose até para se esconder |
| A detetive | Capa comprida, boina e uma lupa gigante | Azul | Desconfia de todo mundo, até dos móveis |
| O chef | Chapéu de cozinheiro altíssimo e barrigão | Laranja | Cheira tudo antes de tocar |
| O mágico | Cartola com orelhas de coelho saindo | Verde-água | Nenhum truque deu certo até hoje |
| O fortão | Ombros imensos, perninhas finas e pijama | Verde | Tem medo do escuro |

O caminho de cada um: imagem de referência, modelo, esqueleto e animação. RB liberou os seis sem restrição. Todos já estão no jogo.

## O que depende de RB

- Jogar os enredos novos e o hotel, e dizer o que travou e o que fez rir.
- Testar a voz entre aparelhos diferentes, em `desconfia.code04.dev`.
- Jogar uma partida em um celular de verdade e dizer se as falas atrasam, depois da mudança na memória dos sons.
- Dizer se `desconfia` é um bom nome para o endereço.
- Decidir se vale contratar um servidor de apoio para a voz (TURN). Sem ele, algumas redes não conseguem falar. Os endereços entram na variável `ICE` da API.
