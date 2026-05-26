# Enviar para GitHub sem instalar Git

Como esta maquina ainda nao tem `git` instalado, podes publicar o projeto pelo site do GitHub.

## Passos

1. Abre `https://github.com`.
2. Cria conta ou entra na tua conta.
3. Clica em `New repository`.
4. Nome recomendado:

```text
padel-watch-score
```

5. Escolhe `Private` ou `Public`.
6. Nao marques `Add a README file`, porque este projeto ja tem um.
7. Clica em `Create repository`.
8. Na pagina do repositorio, escolhe `uploading an existing file`.
9. Arrasta todos os ficheiros e pastas desta pasta:

```text
C:\Users\paulf\OneDrive\Documentos\padel-watch-score
```

10. Confirma com `Commit changes`.

## Ficheiros importantes que devem ir para o GitHub

```text
server.js
package.json
render.yaml
README.md
DEPLOY_RENDER.md
public/
```

## Depois

Quando o projeto estiver no GitHub:

1. Abre `https://render.com`.
2. Escolhe `New` -> `Blueprint`.
3. Liga a tua conta GitHub.
4. Escolhe o repositorio `padel-watch-score`.
5. O Render vai detetar `render.yaml`.
6. Confirma o deploy.
7. Abre o link gerado pelo Render e acrescenta `/tablet`.

Exemplo:

```text
https://padel-watch-score.onrender.com/tablet
```
