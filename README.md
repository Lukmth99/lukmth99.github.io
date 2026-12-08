# Portfólio — Lucas Matheus Lopes

Site estático (HTML + CSS + JS puro), pronto para o GitHub Pages.

## Publicar no GitHub Pages

1. Crie um repositório público chamado `SEU-USUARIO.github.io`
   (assim o site fica em `https://SEU-USUARIO.github.io`).
2. Envie os arquivos desta pasta:
   ```bash
   git init
   git add .
   git commit -m "Portfólio inicial"
   git branch -M main
   git remote add origin https://github.com/SEU-USUARIO/SEU-USUARIO.github.io.git
   git push -u origin main
   ```
3. No GitHub: **Settings → Pages → Source: Deploy from a branch → main / (root)**.
4. Em 1–2 minutos o site estará no ar.

## Editar

- Textos e links: `index.html` (procure por `TODO` e `SEU-USUARIO`).
- Cores e fontes: variáveis no topo de `style.css`.
