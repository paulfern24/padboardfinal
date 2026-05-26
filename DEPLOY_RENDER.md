# Deploy no Render

Este projeto pode correr online no Render para poderes abrir a app diretamente no tablet, sem notebook ligado.

## Custos

Opcao inicial recomendada:

- Render Free: `0 USD/mes`
- Inclui HTTPS, URL publica e 750 horas gratis por workspace/mes.
- Limite importante: o servico pode adormecer apos cerca de 15 minutos sem uso e demorar perto de 1 minuto a acordar no primeiro acesso.
- Como a partida fica em memoria, se o servico reiniciar ou adormecer, podes perder a partida em curso.

Opcao mais estavel:

- Render Starter: cerca de `7 USD/mes`
- Nao e a opcao ideal para uma app critica, mas e melhor para evitar esperas e suspensoes do plano gratis.

Outros custos possiveis:

- Dominio proprio: opcional.
- Trafego extra: normalmente irrelevante para este MVP, porque os clips ficam no tablet e nao sao enviados para o servidor.

## Passos

1. Cria uma conta em `https://render.com`.
2. Cria uma conta em `https://github.com`, se ainda nao tiveres.
3. Cria um repositorio novo no GitHub, por exemplo `padel-watch-score`.
4. Envia esta pasta para esse repositorio.
5. No Render, escolhe `New` -> `Blueprint`.
6. Liga o teu GitHub e escolhe o repositorio.
7. O Render vai ler o ficheiro `render.yaml`.
8. Confirma o deploy.
9. Quando terminar, abre o link gerado pelo Render.

O endereco do tablet sera algo deste genero:

```text
https://padel-watch-score.onrender.com/tablet
```

## Uso no tablet

1. Abre o endereco `/tablet`.
2. Adiciona a pagina ao ecra inicial do tablet.
3. Cria a partida.
4. Opcionalmente liga a camera do tablet ou uma camera reconhecida pelo browser.
5. Usa o comando Bluetooth ou os botoes no ecra.
6. No fim, exporta o CSV de momentos.

## Limitacao atual

Esta versao guarda a partida em memoria no servidor. Para uso serio online, a proxima melhoria e guardar estado numa base de dados simples para nao perder a partida se o servico reiniciar.
