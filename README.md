# PadBoard

MVP para marcar pontos de padel num notebook, tablet, telemovel ou comando remoto.

## Funcionalidades

- Marcador automatico de padel: `0`, `15`, `30`, `40`, vantagem, jogos e sets.
- Comando remoto no smartwatch Android atraves do browser.
- Campo sempre ativo em `/court/1` com QR code fullscreen para ligar o telemovel.
- Controller no telemovel em `/controller/1`, com escolha entre botoes no telemovel ou pulseira Bluetooth.
- Modo tablet dedicado em `/tablet`.
- Selecao da camara disponivel no browser: webcam interna, webcam USB ou capturadora HDMI.
- Buffer de video dos ultimos 30 segundos quando existe camera ativa.
- Lista de momentos para GoPro com tempo de jogo e intervalo sugerido para corte.
- Controlo por teclado/comando Bluetooth.
- Botao no smartwatch para guardar o clip mais recente.

## Como iniciar

```bash
node server.js
```

Depois abre no notebook:

```text
http://localhost:3025
```

Para usar apenas no tablet, abre:

```text
http://localhost:3025/tablet
```

Para testar o novo fluxo como se o portatil fosse o tablet do campo, abre no portatil:

```text
http://localhost:3025/court/1
```

Depois le o QR code com o telemovel. A pagina do telemovel permite escolher:

```text
Usar telemovel como comando
Usar pulseira Bluetooth
```

Para a pulseira Bluetooth, emparelha primeiro o comando/pulseira nas definicoes Bluetooth do telemovel. A app escuta comandos que aparecem como teclado ou botoes multimedia.

Cria uma partida e abre o link do smartwatch. Se o relogio nao conseguir abrir `localhost`, usa o link de rede local que aparece na pagina, por exemplo:

```text
http://192.168.1.50:3025/watch/ABC123
```

## Usar pela internet

Publica o projeto num servico que suporte Node.js e HTTPS, por exemplo Render, Railway ou Fly.io.

Este projeto ja inclui `render.yaml` para deploy no Render. Guia completo:

```text
DEPLOY_RENDER.md
```

Se nao tiveres `git` instalado, usa o guia:

```text
UPLOAD_GITHUB.md
```

Configuracao minima, se criares manualmente:

```text
Build command: nenhum
Start command: node server.js
Port: usar a variavel PORT do servico
```

Depois abre no tablet:

```text
https://teu-dominio/tablet
```

HTTPS e importante porque os browsers exigem HTTPS para permitir acesso a camara fora de `localhost`.

## Fluxo recomendado com GoPro

1. Coloca a GoPro a gravar o jogo completo.
2. Abre a app no tablet em `/tablet`.
3. Opcional: liga a camera do tablet ou outra camera reconhecida pelo browser.
4. Cria a partida e usa os botoes do tablet ou um comando Bluetooth.
5. Carrega em `Guardar destaque` nas jogadas importantes.
6. Se houver camera ativa, a app guarda clip e tempo. Se nao houver camera ativa, guarda apenas o tempo.
7. No fim, exporta o CSV e usa os tempos `cortar_de` e `cortar_ate` para cortar o video da GoPro.

Atalhos para comando Bluetooth/teclado:

```text
1, A, seta esquerda, seta cima ou Volume Up: ponto A
2, B, seta direita, seta baixo ou Volume Down: ponto B
3, M, Enter, Espaco ou Play/Pause: guardar destaque
0, U, Backspace ou Delete: desfazer
```

## Notas importantes

- O notebook/tablet so grava video quando existe uma camera reconhecida e ligada. Sem camera, guarda apenas os tempos dos momentos.
- O browser so permite usar cameras que aparecam como dispositivo de video. Para GoPro, camara IP ou RTSP, a versao seguinte deve usar um backend com FFmpeg.
- Para permitir acesso a camara em alguns browsers, pode ser necessario usar `localhost` ou HTTPS.
- Nesta versao, as partidas ficam em memoria. Se o servidor online reiniciar, a partida em curso e perdida.
