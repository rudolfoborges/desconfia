# (Des)Confia

Escape room 3D no navegador. Um grupo preso em uma mansão tenta impedir um crime antes da meia-noite, enquanto um assassino desastrado ronda a casa. O jogo completo está descrito no [PRD](docs/PRD.md).

São quatro cenários no ar, a mansão, o hotel na neve, o cruzeiro e o hospital abandonado, com quatro enredos em cada, seis personagens, voz, um crime sorteado para desvendar e um impostor em segredo, para 2 a 6 pessoas. O que falta está no [plano](docs/PLANO.md).

## Rodar

Precisa de Node 22 ou mais novo e Go 1.26 ou mais novo.

```bash
cd web && npm install && npm run build && cd ../server && go run .
```

Abra <http://localhost:8080>, crie uma sala e mande o link.

Assim as partidas ficam só na memória. Para guardar no Postgres, suba o banco com o Docker, que já roda as migrations:

```bash
docker compose up -d
```

E ligue o servidor com o endereço dele:

```bash
DATABASE_URL=postgres://desconfia:desconfia@127.0.0.1:5433/desconfia go run .
```

**No celular ou tablet**, na mesma rede Wi-Fi: abra `http://IP-DO-COMPUTADOR:8080`. No Mac, este comando mostra o IP:

```bash
ipconfig getifaddr en0
```

Assim o jogo abre sem voz, porque o navegador só libera o microfone em `localhost` ou em https.

**Sozinho no computador**, abra o link da sala em várias abas, com `?me=2` e `?me=3` no final. Sem isso, o jogo entende que é a mesma pessoa voltando.

## Controles

| Ação | Computador | Celular e tablet |
| --- | --- | --- |
| Andar | W A S D ou setas | Polegar esquerdo |
| Correr | Shift | Polegar esquerdo até o fim |
| Olhar | Mouse | Polegar direito |
| Agir | E, espaço ou clique | Botão grande |
| Segurar a alavanca | Segurar E | Segurar o botão grande |
| Apontar para o grupo | Q | Botão "Apontar" |
| Ver o que fazer em cada enigma | 1 a 4 | Tocar no nome do enigma |
| Abrir o caderno de pistas e votar | C | Botão "Caderno" |
| Ver o mapa da casa inteira | M | Tocar no mapa do canto |
| Bloquear ou denunciar alguém | G | Abrir o mapa e tocar em "Bloquear ou denunciar" |
| Ligar e desligar o microfone | V | Botão no alto da tela |
| Ligar e desligar só a música | N | Botão da nota, no alto da tela |
| Fechar um painel ou soltar o mouse | Esc | Botão do painel |
| Voltar à tela cheia | F | Botão no canto da tela |

## Ajustes para testar

Vão depois de `go run .`, dentro de `server`:

| Opção | O que muda | Padrão |
| --- | --- | --- |
| `-minutes 3` | Duração da partida | 35 |
| `-first 20` | Segundos até o primeiro apagão | 120 |
| `-addr :9000` | Porta | 8080 |
| `-ice stun:endereco:3478` | Servidores de apoio da voz, separados por vírgula | nenhum |
| `-origins jogo.exemplo.com` | Endereços de página que podem usar esta API, separados por vírgula | só o próprio |

## Ver o FPS

Abra o jogo local com `?fps` no endereço, como em <http://localhost:8080/?fps>. Em um link de sala vale o mesmo: `/s/CODIGO?fps`, ou `/s/CODIGO?me=2&fps`. O contador fica no canto de baixo e se renova a cada segundo:

| Número | O que diz |
| --- | --- |
| fps | Quadros por segundo. O máximo é o da tela, em geral 60 |
| pior quadro | O quadro mais demorado do segundo. Acima de 50 ms, dá para sentir o engasgo |
| cálculo | Quanto o código do jogo gasta por quadro, sem contar a placa de vídeo. Em 60 fps, cabem 16 ms |
| desenhos e triângulos | O que a placa de vídeo desenha por quadro |
| formas na memória | Se só cresce de uma partida para outra, algo não foi descartado |

O site publicado é montado sem ele.

## Desenvolver

Com o servidor rodando, `npm run dev` dentro de `web` atualiza a tela a cada mudança.

```bash
cd server && go test ./...
```

```bash
cd web && npm run typecheck
```

O teste que usa o banco de verdade só roda com `TEST_DATABASE_URL`, que pode ser o banco do Docker.

## Aplicativo para Android

É a mesma página dentro de um aplicativo, montado com o [Capacitor](https://capacitorjs.com/docs). Ele usa a API que está no ar, então quem está no aplicativo e quem está no navegador jogam na mesma sala.

Precisa de Node 24 ou mais novo e do Android Studio, com o SDK 37. A partir de `web`:

```bash
npm run android
```

O aplicativo sai em `web/android/app/build/outputs/apk/debug/app-debug.apk`. Com o celular no cabo e a depuração USB ligada, este comando instala, também a partir de `web`:

```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

**Para a loja**, o pacote sai assinado com a chave de `~/.desconfia`, que fica fora do projeto. Na primeira vez, `node tools/android-key.mjs`, na raiz, cria a chave. Depois, a partir de `web`:

```bash
npm run android:store
```

O passo a passo do Google Play, com os textos e as respostas dos formulários, está em [docs/LOJA.md](docs/LOJA.md).

O link do convite ainda abre no navegador. Para abrir no aplicativo, no celular: Configurações, Apps, (Des)Confia, Abrir por padrão, Adicionar link.

## Publicar

O jogo está em <https://desconfia.code04.dev>: a página no Cloudflare e a API no Railway, no projeto `desconfia`. Quem estiver jogando continua de onde parou.

**API**, a partir da raiz. O Railway roda o Flyway, espera o `/healthz` responder e só então troca a versão:

```bash
railway up server --path-as-root --service servidor
```

**Página**, a partir da raiz:

```bash
npm --prefix web run deploy
```

Se a mudança mexer nas mensagens entre os dois, publique a API primeiro.

**Erros no Sentry.** O que quebra no servidor e no aparelho de quem joga vai para o Sentry, na organização `desconfia`, no plano grátis: o projeto `backend` é a API, e o `game`, a página. Os dois endereços abaixo só dão direito a mandar erro, não a ler:

| Onde | Variável | Sem ela |
| --- | --- | --- |
| API | `SENTRY_DSN`, no Railway | O erro fica só no log |
| Página | `VITE_SENTRY`, em `web/.env.published` | A página é montada sem o Sentry |

Cada erro leva o código da sala, o cenário, o enredo, a fase, o tamanho da tela e o navegador. Nome, papel secreto, token e endereço de rede ficam de fora, mas o Sentry guarda a cidade aproximada de onde veio a conexão. A mesma falha vai uma vez por página aberta e, no servidor, uma vez a cada 10 minutos por sala.

Para o erro da página mostrar o arquivo e a linha certa, `npm run deploy` manda os mapas do código ao Sentry e os apaga antes de publicar. Ele usa a chave `SENTRY_AUTH_TOKEN`, do `~/.claude.env`; sem ela, a página é publicada do mesmo jeito, e os erros chegam com o código compactado.

O monitor `Backend is up` abre o `/healthz` a cada minuto e avisa depois de três falhas seguidas.

Imagens, vozes, músicas e efeitos já estão em `web/public`. Como gerar outros está no [AGENTS.md](AGENTS.md#assets).

<details>
<summary>Solução dos quebra-cabeças (estraga a surpresa)</summary>

1. **Cofre:** quatro livros espalhados pela casa têm um símbolo e um número. O poema atrás do quadro da biblioteca diz a ordem. Dentro do cofre está a chave do sótão.
2. **Relógio:** nos quartos, a carta da condessa diz onde estava o ponteiro pequeno, e a do general, o grande. Uma pessoa segura a alavanca do hall enquanto outra acerta os ponteiros. Dali sai a chave do porão, que fica na cozinha.
3. **Luz:** no porão, uma pessoa em cada quadro. Cada tela mostra a chave que a outra pessoa tem que puxar.
4. **Arca:** os rabiscos nas paredes da casa dão os desenhos e a ordem. A arca do sótão abre com eles.
5. **Crime:** cada pergunta tem duas pistas, em cômodos diferentes, e cada pista deixa três opções. A certa é a única que sobra nas duas.

Os números, as ordens, a hora, os lugares e o crime mudam a cada partida.

</details>
