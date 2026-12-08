# lukmth99.github.io

Meu portfólio. Aqui estão os projetos de dados e sistemas que venho construindo, a maior parte no Hospital UMC, e um desafio de SQL para quem quiser se testar.

No ar em https://lukmth99.github.io

## Estrutura

- `index.html`: página principal
- `projetos/`: uma página para cada projeto
- `desafio/`: o Desafio SQL, com um banco SQLite de um hospital fictício rodando no navegador (sql.js)
- `img/`: telas dos projetos, todas tiradas do modo de demonstração, com dados fictícios

Não tem framework nem build, é HTML, CSS e JavaScript.

## Rodando local

```bash
python -m http.server
```

Depois é só abrir http://localhost:8000. O desafio precisa ser aberto por um servidor, porque usa um Web Worker.

---

Lucas Lopes · [LinkedIn](https://www.linkedin.com/in/lucas-matheus-lopes/)
