# (Des)Confia

Escape room 3D no navegador para 2 a 6 pessoas. O [PRD](docs/PRD.md) é a fonte da verdade do jogo: leia antes de mexer em regra e atualize quando uma decisão mudar. Lá, "proposta" é ajustável e "decidido" só muda com o RB. O [plano](docs/PLANO.md) diz em que ordem construir o que falta.

## Idioma

- **Em português do Brasil:** tudo o que a pessoa lê ou ouve no jogo, os documentos e as mensagens de commit.
- **Em inglês, todo o resto:** código, comentários, testes, ids, mensagens de log, nomes de arquivos e assets (imagens, sons, modelos) e os nomes que damos em ferramentas de fora, como os projetos do Sentry.
- **Comentário só quando explica um porquê** que o código não mostra. O que repete o código sai.
- **Os primeiros ids eram em português**, e uma sala guardada ou uma página aberta antes da troca ainda pode trazer um deles. `server/internal/legacy` os traduz na chegada, pela lista de `words.json`, e some quando não houver mais nenhuma. Id novo fica fora da lista. Cor ou desenho nunca sai das letras de um id, porque muda quando o nome muda.

## Como escolher

Entre mais bonito, mais difícil e mais engraçado, vence o mais engraçado.

## Limites que o código precisa manter

- **O servidor guarda os segredos.** Código do cofre, hora certa, texto dos livros, pistas, papéis e tokens só saem do servidor para quem tem direito de ver. `TestSecretsStayOnTheServer` cobre isso; amplie o teste a cada segredo novo.
- **A planta da casa vem do servidor.** O navegador desenha o que recebe. Depois de mover parede ou móvel, rode os testes: em cada cenário, eles conferem se tudo é alcançável, se a ronda do assassino está livre e se há esconderijo para todos.
- **O que é de um cenário fica nos arquivos dele.** No servidor (`server/internal/game`), `mansion_house.go` tem planta, escadas, portas, esconderijos e rotas, e `mansion.go` junta a casa aos enredos dela. No navegador, `web/src/mansion.ts` tem papel de parede, enfeites, luzes, a vista de dentro de cada esconderijo e o aviso de cada rota. Um cenário novo entra em `Scenarios` (`scenario.go`), em `sceneries` (`scenarios.ts`) e em `venues` (`venues.ts`), com o mesmo id, e precisa da foto `cover-<id>.webp`.
- **A sala nasce sem cenário** (`venue.go`). Quem criou a sala escolhe no saguão, e a planta só chega na mensagem `start`. Antes disso, `g.house` está vazia: regra que roda fora da partida não pode contar com ela.
- **Cada pessoa sai do ranking na sua hora.** Para o servidor, a partida segue em `Over` até todos voltarem; para quem já voltou, é saguão (`phaseOf`, e o começo de `onState`, no `main.ts`).
- **Só uma casa na memória.** Ao trocar de lugar, `clearStage()`, no `main.ts`, desmonta a antiga. O que um cenário põe direto em `scene`, ou guarda em variável do módulo, precisa sair ali: em `HouseView.strike()` ou no `strike` do cenário. Para conferir, troque de cenário dez vezes e veja se `renderer.info.memory` volta ao mesmo número no saguão.
- **O que é de um enredo fica nos arquivos dele.** Enredo é a história que se joga em uma casa: os enigmas, os objetos deles, o crime e as falas. No servidor são dois arquivos, como `mansion_dinner.go` (enigmas, objetos e crime) e `mansion_dinner_mystery.go` (sorteio e textos); no navegador, um, como `mansion-dinner.ts` (`props` são os objetos, `clues` são as pistas). Um enredo novo entra em `Plots` do cenário e em `plots` da mansão com o mesmo id. A regra de cada tipo de enigma fica à parte (`seats.go`, `band.go`), para outro enredo poder usar. Enredo que sai do ar passa de `Plots` para `retired`, no servidor, e continua em `plots`, no navegador: há salas guardadas com ele. O servidor escolhe o que o grupo jogou menos, pela conta que cada aparelho manda em `plays`.
- **Enredo que precisa do lugar de um móvel** lista a caixa dele em `cleared` (`plot.go`), como a ilha faz com a piscina. A caixa ganha um id na planta e conta como porta aberta: o servidor, o navegador e o mapa deixam de ver o móvel só nesse enredo.
- **A onda só existe em cenário com `sails`** (`wave.go`; no navegador, `wave.ts` empurra e inclina a vista). Fora dele, nada pode mudar, nem o sorteio: um número a mais tirado de `g.rng` já muda a partida dos outros cenários.
- **A doença só existe em cenário com `catches`** (`outbreak.go`; no navegador, `catching`, com `outbreak.ts` para quem está doente e `germ.ts` para o germe). Vale a mesma regra da onda: fora dele, nem o sorteio muda. Doença nova precisa do efeito em quem joga, no boneco (`guest.ts`), no assassino e da fala `hint-ill-<id>`.
- **Toda posição leva o andar** (`f`: −1 porão, 0 térreo, 1 andar de cima, 2 sótão). A escada é uma rampa, e na metade dela a pessoa troca de andar. As regras de parede, escada e visão existem dos dois lados, em `house.go` e `web/src/plan.ts`: mexeu em uma, mexa na outra.
- **Computador, celular e tablet são iguais.** Toda ação nova precisa funcionar com teclado e mouse e com toque, na tela deitada de um celular.
- **O dedo erra o alvo e chega atrasado.** O botão de ação responde em uma área maior do que o desenho (`.act::after`), e `Offer` (`offer.ts`) guarda por 300 ms o objeto que acabou de sair do alcance. Botão novo que se aperta andando precisa dos dois cuidados. Ação de segurar entra em `firm`, no `main.ts`, e em `buttonUp()`, no servidor; se o servidor puder encerrá-la antes, `loosen()` precisa saber.
- **Painel de enigma abre com `g.open()`** (`audience.go`): a primeira pessoa mexe e as outras assistem. O que muda no painel sai por `g.show()`, que alcança quem mexe e a plateia. Painel novo entra em `panels`, com `secret` se ele mostra a resposta que alguém executa em outro lugar, e em `seated`, no `main.ts`. Se o servidor tira a vez de alguém no meio (`leavePanel()`), o navegador fecha o painel dessa pessoa pelo evento: a mensagem `audience` vazia só fecha o de quem assiste. A resposta só vale de quem está com a vez: confira com `g.handling()`. No navegador, a escolha ainda não confirmada vai com `draft()` e chega à plateia por `mirror()`. `TestAudienceSurvivesChaos` aperta tudo ao acaso em todos os enredos e compara a tela de cada pessoa com o servidor.
- **A pista do crime é de quem pegou.** O texto só vai para essa pessoa (`notebook`, em `crime.go`), até a carta da arca ou a saída dela abrirem para todos. Pista nova precisa de um objeto na planta, do texto e do desenho, e `TestCluesLeaveOneAnswer` confere se ainda sobra uma resposta só.
- **O que a pessoa lê vira anotação dela** (`jot()`, em `progress.go`; `memos`, na mensagem do caderno). Achado novo com texto precisa passar por ali, porque quem joga no celular não tem onde anotar.
- **Campo novo da partida entra em `save.go`.** É o que vai para o banco. `TestSaveKeepsEverything` acusa o que ficou de fora. Se o formato antigo deixar de servir, aumente `savedVersion`: as salas guardadas antes são descartadas.
- **O impostor não pode ser descoberto pela tela dos outros** (no código, `saboteur`). O papel (`Role`, em `saboteur.go`) e a tarefa (`Task`, em `errand.go`) só vão para a própria pessoa. O que é comum a todos fica igual para inocente e impostor: a mesma fala, um bilhete do mesmo tamanho e o mesmo tempo. O bilhete monta os dois textos, um em cima do outro (`.either`, em `meeting.ts`), para o tamanho nunca depender do papel. Regra que muda por causa do impostor só pode usar o que todos já sabem, como `leftOver()`, em `crime.go`.
- **A arte do impostor existe dos dois lados.** O servidor tem o lugar (`pranks` do cenário), e o navegador, o desenho, o cômodo e o barulho (`pranks`, em `mansion.ts` e nos outros), com o mesmo id. As formas ficam em `mischief.ts`; `pranks.ts` é a casca de banana. Mudou um móvel de lugar? Confira a arte que fica nele.
- **Todo enigma precisa abrir com 3 pessoas e uma parada**, porque o impostor pode só assistir. `TestTwoHelpAndOneWatches` confere: enigma novo precisa de um robô em `solvers` que dê trabalho só a `helpers(g)`.
- **Bloquear é só do aparelho; denunciar vai ao servidor.** Quem bloqueia (`blocked.ts`) deixa de ouvir e de ser ouvido, e o apelido vira `Pessoa N` em `hideNicknames()`, antes de o jogo ler a mensagem: mensagem nova que leva apelido entra ali. A denúncia (`report.go`) vira um erro no Sentry, com `incident`, para cada uma mandar o seu e-mail. Os motivos têm os mesmos ids em `report.go` e em `group.ts`.
- **O placar só mostra o que todos podem ver.** Ponto novo entra em `open()` (`ranking.go`), que vai para a tela na hora, ou em `kept()`, que espera o fim. O tempo da revelação está em `tellTime()`, no servidor, e em `ranking.ts`: mexeu em um, mexa no outro. Se ele diz quem é o impostor, quem leu uma pista ou quem votou certo, é `kept()`.
- **O lençol e a coroa são de regra, não de cenário** (`sheet.go`, `crown.go`). Quem está com o lençol dobrado só é contado para a própria pessoa (`Linen`). Assassino que ganhar outro jeito de achar alguém precisa perguntar por `covered()`.

## Servidor

O servidor segue Clean Architecture, a pedido do RB: cada camada só conhece a de dentro.

| Camada | Pasta em `server/internal` | O que fica nela |
| --- | --- | --- |
| Regras | `game` | Partida, assassino, enigmas, esconderijos, pontos e cenários. Go puro: sem JSON, rede, banco nem relógio |
| Casos de uso | `rooms` | Criar sala, entrar, agir, avançar o tempo. Fala com o mundo por interfaces declaradas aqui |
| Bordas | `transport` | Rotas HTTP, WebSocket e o formato das mensagens |
| Bordas | `storage` | As salas no Postgres. Cumpre a interface `Store`, de `rooms/keeper.go` |
| Bordas | `legacy` | Os ids antigos, em português, trocados pelos de hoje. É provisório: só `storage` e `transport` o usam |
| Bordas | `monitor` | O log e o Sentry. Todo `slog.Error` vai para lá, e as outras camadas não sabem disso |

- `main.go` só lê a configuração e monta as peças. `TestLayersOnlyLookInward` barra import na direção errada.
- Cada arquivo trata de um assunto, com nome que diz qual é. Regra nova ganha o seu arquivo e o seu teste.
- **Cada sala tem um dono**, o servidor que está com ela na memória, e só ele grava. Ao sair, o servidor grava tudo e solta as salas para o próximo.
- **`slog.Error` é para o que alguém precisa consertar**, porque gasta a cota do Sentry e manda e-mail. Os campos dele vão junto: escreva o código da sala em `room`, e nunca nome, papel ou segredo da partida.
- **Mudou o banco?** Crie a próxima `server/migrations/V<n>__<what_it_does>.sql`, em inglês. Migration que já rodou fica como está, porque o Flyway confere o conteúdo. Durante a troca de versão, o servidor antigo ainda usa o banco já migrado: a mudança precisa servir aos dois.

## Navegador

- **Móvel com modelo do Tripo** entra por `piece()`, em `assets.ts`, com o GLB já em metros, frente para +z e base no chão. O que se mexe precisa ser um nó separado, com a origem no eixo: `hinged()`, em `gadgets.ts`, monta a peça para girar. Objeto que fica em cima de um móvel precisa de lugar livre no modelo: confira na tela, porque o servidor só conhece a caixa.
- **Móvel parado** vai em `furniture.ts`, e o que só o hotel tem, em `hotel-furniture.ts` (`whole('nome')`, quando é só o modelo); **o que se mexe** (relógio, cofre, porta, armário, caldeirão) vai em `gadgets.ts`, em um grupo com `userData.moves = true`. O resto da casa é fundido por andar em `bake.ts`, para o celular desenhar pouco. Dentro do grupo também se funde: peça que acende, some ou troca de cor sozinha precisa de um grupo só dela, com `alone()`, um para cada estado.
- **O que a pessoa carrega** (bandeja, ingrediente, banana) é desenhado em `carried.ts`, para ela e para os outros. O que um enigma põe na mão sem passar por `item`, como a senha e o coração, sai por `gripOf()`, no `main.ts`.
- **Livro e carta vêm até a mão** de quem lê (`take()`, em `house.ts`). O que fica preso na parede leva `userData.fixed`.
- **Erro que o código segura** (`catch`) e que alguém precisa consertar passa por `report()`, em `report.ts`, que leva ao Sentry. O que vai junto está em `describe()`, no `main.ts`: nunca nome, papel ou segredo da partida.
- **Um nome de arquivo, um conteúdo só.** O navegador guarda por um ano tudo o que está em `/assets`. Quem mexer no arquivo depois do build precisa mudar o nome também, como o `-s1` que o `tools/source-maps.mjs` pede.
- **Ferramenta de quem programa**, como o contador de FPS (`meter.ts`), fica atrás de `import.meta.env.MODE !== 'published'`, com o estilo dentro do próprio arquivo. Assim, a página publicada é montada sem ela.
- **Luz custa caro no celular.** Só 3 luzes de verdade existem, e elas andam para os lustres mais próximos. Lustre novo entra com `lamp()`.
- **Sombra e reflexo só existem em cenário com `gloomy`** (`gloom.ts`), hoje todos os quatro. Cada um traz ali as suas cores, a força da lanterna e o brilho do piso de cada andar: `wet` faz poça, `waxed` é cera. Madeira com reflexo mais forte ou mais nítido que o de `waxed` parece molhada, e RB não gostou: metal claro perto do chão, como a grade do elevador, pede menos cera (`wax`). Carpete não brilha: `only` diz que partes do andar refletem. Muitas luzes pequenas, como estrelas e varal, pedem `sparks`, senão cada uma vira um punhado de pontos no piso. Luar e brasa são só desenho, em `glow.ts`: não gastam luz de verdade e continuam no apagão. Os efeitos têm níveis, e o jogo desce um quando os quadros caem: efeito novo de luz precisa do seu nível. Só malha gera sombra: ligar `castShadow` em um `PointLight` desenha a casa mais seis vezes. Nesses cenários cada malha é desenhada várias vezes por quadro, por isso `bake()` junta também todas as cores lisas de `paint()` em uma malha só (`coat`, em `models.ts`): peça que muda de cor precisa de um material próprio, criado com `new`.
- **O celular tira a tela 3D do jogo quando quer,** até no meio de um quadro, e devolve depois. Por isso, a cena só é desenhada por `draw()`, em `stage.ts`, que não deixa o quadro interrompido estragar os próximos. O que se desenha uma vez só, como a sombra dos lustres no celular, precisa ser refeito em `webglcontextrestored`. Para testar: `WEBGL_lose_context`, com a casa pronta e com ela sendo montada.
- **Aplicativo de Android** (`web/android`, montado pelo Capacitor) é a mesma página, com os arquivos dentro dele. O que só vale ali pergunta por `inApp`, em `app.ts`, e os pacotes do Capacitor só entram por `import()`, para a página do site não os baixar. Ele responde por `desconfia.code04.dev` (`capacitor.config.ts`): por isso a API o aceita e o convite sai com o link certo. Lá, `requestFullscreen` e `navigator.share` não funcionam: a tela cheia é do Android, e o convite sai por `share()`. A página muda na hora, mas o aplicativo só muda quando a pessoa atualiza: mensagem nova do servidor precisa servir também à versão anterior.
- **Dado novo muda a política de privacidade.** `web/privacy.html` e `web/terms.html` dizem o que o jogo guarda, para quem manda e por quanto tempo. Passou a guardar ou enviar algo? Mude o texto, a data e as respostas da loja, em `docs/LOJA.md`. As duas páginas entram em `input`, no `vite.config.ts`, e o aplicativo as leva dentro dele, por isso o link termina em `.html`.
- **iPhone pelo ícone:** `manifest.json` abre o jogo sem a barra. Quando a pessoa abre em pé e vira, o iPhone desconta da altura uma barra que não existe mais, e só `lvh` vem certo. Por isso, a tela toda usa `100lvh` nesse modo, e a cena 3D se mede pelo tamanho do `canvas`, não por `innerHeight`.
- **Fala e música ficam compactadas** e só abrem na hora de tocar (`openAudio`, em `assets.ts`), porque todas abertas ocupam meio gigabyte e o celular engasga. Efeito fica sempre aberto (`audio`), para sair no instante do toque: som novo que não é fala nem música precisa ser curto.
- **Voz:** cada navegador liga direto para os outros (`voice.ts`), e o servidor só repassa os sinais. Os servidores STUN e TURN entram na variável `ICE` da API. No Safari, `talkMode(true)` vem antes de pedir o microfone, senão ele nega; e `replaceTrack` nunca responde se a ligação fechar no meio, então ninguém espera por ele.

## Assets

| O quê | Ferramenta |
| --- | --- |
| Imagens: capa, quadros, texturas | API da OpenAI |
| Música, vozes e efeitos | API da ElevenLabs |
| Modelos 3D | Smart Mesh P2 no MCP do Tripo Studio, com a skill `tripo-studio-mcp` |

A música é sombria; a graça vem das falas, dos efeitos e dos personagens. Se ela tem batida marcada, a volta precisa cair em um compasso inteiro: meça o compasso e ponha `turn` e `gain` em `music`, no `tools/assets.mjs`. Deixe em torno de −17 LUFS, para o apito e os passos ficarem por cima. Outra música dentro do jogo, como a do karaokê, passa por `makeRoom()`, em `audio.ts`.

As chaves (`OPENAI_APIKEY`, `ELEVENLABS_APIKEY` e a `SENTRY_AUTH_TOKEN`, dos mapas do código) ficam só em `~/.claude.env`. Carregue na hora de rodar e mantenha os valores fora do projeto, do terminal e do navegador:

```bash
node --env-file="$HOME/.claude.env" tools/assets.mjs
```

O script gera só o que falta em `web/public` e `models`. Para refazer um asset, apague o arquivo dele. Cada geração gasta crédito do RB: ajuste o texto do pedido antes de repetir.

A imagem que aparece quando alguém manda o link (`web/public/img/invitation.jpg`) é uma foto de `art/invitation.html`, e as marcações ficam em `web/index.html`. O WhatsApp guarda a imagem pelo endereço: ao trocar a arte, troque também o nome do arquivo. O banner do Google Play (`store/feature.jpg`) sai do mesmo jeito, de `art/feature.html`. O favicon sai de `art/favicon.svg`, e o ícone do iPhone, de `art/group.svg`.

### Modelos 3D

- **Versão:** todo modelo sai no Smart Mesh P2. Outra versão, só se o RB pedir.
- **Personagem leva esqueleto** de bípede, para ser animado depois.
- **Referência primeiro:** `tools/assets.mjs` cria a imagem a partir da capa. Para o esqueleto sair certo, o personagem fica de frente, de corpo inteiro, com os braços abertos em A, as mãos vazias e um vão entre as pernas.
- **Pasta:** `models/<nome>/` guarda a referência, o GLB original e `notes.md`, com ossos, créditos gastos e IDs das tarefas.
- **No jogo:** copie o GLB para `web/public/models` e carregue com `Rig` (`web/src/rig.ts`). As rotações usam os eixos do personagem, então a mesma animação serve para qualquer modelo do Tripo.
- **Confira os braços antes de animar:** no P2 do assassino, o Tripo pôs ombros e cotovelos fora das mangas e trocou os ossos da mão esquerda. A correção foi feita no GLB, e está em `models/killer/notes.md`.
- **Ajuste no Blender:** corrija malha, ossos e pesos por lá antes de gastar crédito refazendo. Para o RB acompanhar, use o MCP do Blender na janela aberta, numa coleção separada da cena dele. Sem abrir janela: `/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python script.py -- entrada.glb saida.glb`.
- **Personagem de quem joga:** o id fica em `server/internal/game/characters.go` e em `web/src/characters.ts`, o modelo em `web/public/models/<id>.glb` e o rosto da sala de espera em `faces`, no `tools/assets.mjs`. O corpo mole é o `Guest` (`web/src/guest.ts`), igual para todos. Sem o modelo, entra o boneco de blocos.
- **Custo:** um personagem gasta cerca de 130 créditos do Tripo. Confira o modelo antes de pagar pelo esqueleto e pergunte ao RB antes de refazer.

### Falas

Falas de personagem ficam em `web/src/lines.json`, que alimenta a legenda e a voz. O campo `by` diz quem fala; sem ele, é o assassino. Voz nova entra em `voices`, no `tools/assets.mjs`, e quem não é gente passa por um filtro em `filters`. As dicas do mordomo começam com `hint-`: no navegador, use `hint()`; no servidor, `g.note()`. `TestEveryLineHasText` confere se toda dica que o servidor manda tem fala.

As falas `place-*` dizem o cômodo de cada esconderijo e tocam em sequência no apagão (`narrateAll`, em `audio.ts`). O nome vem de `rooms`, em `mansion.ts`: cômodo novo com esconderijo precisa dos dois. `tools/assets.mjs` corta o silêncio delas (`trim`), para a lista caber nos 10 segundos.

A tela de carregamento não espera as falas `hint-*`, `ghost-*`, `parrot-*` e `pilot-*` (`late`, em `assets.ts`): elas são a maior parte dos sons e chegam por trás. Fala do mordomo que precisa tocar na hora, como a do apagão, entra na exceção de `late`.

## Git

O repositório no GitHub é **público**: confira cada commit antes de mandar, porque chave, token e dado pessoal ficam fora dele. RB deixou o Git por conta de quem programa, sem precisar aprovar PR.

## Publicar

Os comandos estão no [README](README.md#publicar). O jogo no ar tem gente de verdade: publique quando o RB pedir.
