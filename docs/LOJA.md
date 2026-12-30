# (Des)Confia no Google Play

29/12/2026 · o pacote, os textos e as imagens estão prontos, e o servidor e a página estão no ar. Nada foi enviado ao Google.

O que o jogo precisa está feito. O que falta depende de RB: a conta, o contato e o envio.

## O que falta decidir

| Decisão | Recomendação |
| --- | --- |
| **Conta pessoal ou de empresa** | Empresa, se houver CNPJ. A pessoal só vai ao ar depois de um teste com 12 pessoas por 14 dias seguidos. A de empresa pula esse teste, mas pede um número D-U-N-S, grátis, que leva até 30 dias. Ela mostra na loja o nome, o endereço, o telefone e o e-mail da empresa; a pessoal mostra o nome, o país e o e-mail |
| **E-mail de contato** | Decidido por RB em 29/12/2026: `contato@code04.dev`. O domínio ainda não recebe e-mail: falta ativar o Email Routing no Cloudflare |

A política e os termos já trazem o endereço no código. **Publique a página só depois que um e-mail de teste chegar**, para ninguém escrever para uma caixa que não existe.

**Ativar o e-mail**, no [painel do Cloudflare](https://dash.cloudflare.com/?to=/:account/email-service/routing), em Compute, Email Service, Email Routing:

1. Em **Destination Addresses**, ponha o e-mail que vai receber as mensagens e confirme pelo link que chega nele. Esse endereço não aparece para ninguém.
2. Escolha o domínio `code04.dev`. Se o painel pedir para criar os registros de e-mail, aceite: hoje o domínio não tem nenhum.
3. Em **Routing Rules**, crie a regra: `contato`, *Send to an email*, para o endereço confirmado.
4. Mande um e-mail de teste de outra conta para `contato@code04.dev`.

## Passo a passo

1. **Guardar a chave.** Ela fica em `~/.desconfia`, fora do projeto. Copie a pasta para um lugar seguro e nunca a ponha no repositório. Se ela se perder, o Play Console aceita outra.
2. **Publicar o servidor e a página.** Feito em 29/12/2026. Se a política ou os termos mudarem, publique a página de novo, com o comando do [README](../README.md#publicar), antes de enviar o pacote.
3. **Criar a conta** em <https://play.google.com/console>. Custa US$ 25, uma vez só, e pede documento.
4. **Criar o app:** nome (Des)Confia, português do Brasil, jogo, grátis. Um app grátis não pode virar pago depois.
5. **Preencher a página e os formulários** com os textos e as respostas abaixo.
6. **Enviar o pacote** para o teste interno, que libera para até 100 pessoas sem esperar os 14 dias. A partir de `web`:

   ```bash
   npm run android:store
   ```

   O arquivo sai em `web/android/app/build/outputs/bundle/release/app-release.aab`.
7. **Fazer o convite abrir no aplicativo.** Quem instala pela loja recebe o app com a assinatura do Google. No Play Console, em Integridade do app, copie o SHA-256 da chave de assinatura, some a `web/public/.well-known/assetlinks.json` e publique a página de novo.
8. **Teste fechado**, se a conta for pessoal: 12 pessoas inscritas por 14 dias seguidos. Depois, pedir o acesso à produção.

Cada envio novo pede um `versionCode` maior, em `web/android/app/build.gradle`.

## Página da loja

**Nome** (até 30 letras):

```text
(Des)Confia
```

**Descrição curta** (até 80):

```text
Escape room 3D com voz para 2 a 6 amigos. Fujam juntos, mas desconfiem.
```

**Descrição completa** (até 4.000):

```text
Alguém morre à meia-noite. Dá para evitar, se vocês pararem de rir.

(Des)Confia é um escape room 3D para jogar com os amigos, cada um na sua casa. O grupo fica preso em um lugar muito suspeito, resolve enigmas em equipe e foge de um assassino que assusta, mas tropeça no tapete.

COMO É
- De 2 a 6 pessoas na mesma sala, com conversa por voz dentro do jogo.
- Enigmas que ninguém resolve sozinho: um vê a pista, outro mexe.
- Quando a luz apaga, corra para um esconderijo e segure o riso. Ele ouve.
- Um crime para desvendar, com pistas que cada pessoa lê em segredo.
- Um impostor no grupo, se vocês quiserem. Ele ajuda pouco e mente muito.

ONDE
- Mansão: casa de família. A família é o problema.
- Hotel: nevou na porta, e ninguém sai.
- Cruzeiro: tudo incluído, até o enjoo.
- Hospital: abandonado há anos. A fila continua.

São quatro histórias em cada lugar, e as pistas mudam a cada partida.

PARA JOGAR
- Crie a sala e mande o link. Quem não tem o aplicativo joga pelo navegador, na mesma sala.
- Não precisa de cadastro.
- Grátis, sem anúncios e sem compras.
- Use fone de ouvido e jogue com o celular deitado.

O jogo precisa de internet. O microfone é opcional, e a conversa não é gravada.
```

**Imagens**, na pasta `store`: `icon.png`, `feature.jpg` (o banner, feito de `art/feature.html`) e `screenshots`, na ordem dos números. Nenhuma mostra a solução de um enigma.

**Categoria:** jogo de aventura. **Site:** <https://desconfia.code04.dev>. **Privacidade:** <https://desconfia.code04.dev/privacy>.

## Respostas dos formulários

As perguntas mudam de vez em quando. Em caso de dúvida, vale o que o jogo faz de verdade, descrito na [política](../web/privacy.html).

| Formulário | Resposta |
| --- | --- |
| Anúncios | Não tem |
| Acesso ao app | Tudo aberto, sem login. Contar a quem avalia: para jogar são precisas 2 pessoas, e a segunda pode entrar pelo site, com o código da sala |
| Público-alvo | 13 anos ou mais. Incluir crianças traria as regras do programa Famílias |
| Classificação indicativa | Jogo. Violência leve, de desenho, sem sangue; susto leve; as pessoas conversam por voz, sem filtro; sem compras, sem apostas, sem sexo e sem localização compartilhada |
| Notícias, saúde, finanças, governo | Não |

**Segurança dos dados:**

| Pergunta | Resposta |
| --- | --- |
| Coleta ou compartilha dados? | Coleta. Não vende nem entrega a terceiros; Cloudflare, Railway e Sentry trabalham para o jogo |
| Os dados viajam criptografados? | Sim |
| Dá para pedir para apagar? | Sim, pelo contato da política. A sala se apaga sozinha 10 minutos depois de vazia |
| Nome | O apelido. Obrigatório, para o jogo funcionar |
| Interações no app e outro conteúdo criado pela pessoa | A partida, os votos e as denúncias. Para o jogo funcionar e para segurança |
| Registros de falhas e diagnóstico | Os erros, pelo Sentry. Para consertar o jogo |
| Localização aproximada | O Sentry deduz a cidade pela conexão. Para consertar o jogo |
| Identificadores do aparelho | O código sorteado para cada sala. Para devolver o lugar de quem caiu |
| Gravações de voz | A voz vai direto entre os aparelhos, criptografada, sem passar pelo servidor nem ficar guardada. Conferir a regra de uso temporário na hora de responder |

## Quando chega uma denúncia

O Sentry manda um e-mail com o erro `a player was reported`. Ele traz o código da sala, o número da pessoa e o motivo: `insult` (ofensa ou ameaça), `harassment` (assédio ou conteúdo sexual), `hate` (preconceito ou ódio), `nickname` (apelido) ou `other` (outra coisa). O nome não vem, de propósito.

1. Leia no mesmo dia. A loja cobra resposta.
2. Quem denunciou já deixou de ouvir a pessoa, e o apelido dela sumiu da tela.
3. Se for grave, feche a sala. No banco do Railway, troque `CODIGO` pelo código dela:

   ```sql
   update rooms set owner = 'closed', state = '{"Version": 0}' where code = 'CODIGO';
   ```

   Durante a partida, ela cai em 3 segundos; no saguão, quando alguém mexer em algo. Ninguém consegue voltar, e as outras salas seguem. Só apagar a linha não resolve, porque o servidor a grava de novo.
4. Marque o erro como resolvido.

Não há como banir alguém, porque não há cadastro. Se as denúncias virarem rotina, o próximo passo é deixar quem criou a sala tirar uma pessoa dela.

## Conferir antes de enviar

- **Leis para menores.** A partir de janeiro de 2027, o ECA Digital pode pedir que os apps no Brasil usem a faixa de idade informada pela loja. Só achei isso em sites de terceiros, então confira no Play Console.
- **Política e termos.** Foram escritos a partir do que o código guarda e envia, mas nenhum advogado leu.
- **Nome.** Falta a busca no INPI, que já está em aberto no [PRD](PRD.md#em-aberto).
