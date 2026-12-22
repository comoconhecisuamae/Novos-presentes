# Trouxe flores para você (tema vinho)

## Duas páginas

- **`criar.html`**: o site onde qualquer pessoa cria o seu presente (flor, mensagem, música, fotos) e recebe um link.
- **`presente.html`**: a página que abre quando alguém recebe o link. Sem parâmetros no link, mostra o presente de exemplo do `presente.config.js`.

Para fotos e MP3 funcionarem no criador, siga `docs/ARMAZENAMENTO.md` (Supabase, grátis). Sem isso, o criador funciona só com a flor, o texto e a música do YouTube.

Se este repositório for só para o site de presentes, renomeie `criar.html` para `index.html`. O `index.html` atual é o editor de fundos do Halation e não foi tocado.

---

## Presente de exemplo (presente.html sem link)

Uma página única, na pegada de "Como conheci sua mãe": tela de convite, a flor 3D
florescendo, fotos como polaroids, texto e botão de música.

O motor das flores e os assets do Halation estão **sem nenhuma alteração**
(`js/flowers/*`, `css/app.css`, `assets/`). A página nova só abre
`flowers.html#g=CÓDIGO` num iframe e põe o resto em volta.

Arquivos novos: `presente.html`, `presente.config.js`, `css/presente.css`, `js/presente.js`, `media/`.

## Como montar o seu presente

1. **Teste local:** `node tools/serve.mjs` e abra http://localhost:5173/presente.html
2. **A flor:** abra `flowers.html`, desenhe a flor (rosa, lírio, lótus ou buquê), clique em
   *Send* e *Copy link*. No link copiado, o que vem depois de `#g=` é o código. Cole em
   `flor:` no `presente.config.js`. Dica: escolha um fundo escuro (Velvet, Moonlight) para
   combinar com o tema. Deixe a mensagem do editor vazia: o texto vem do config.
3. **Texto, nomes, convite:** edite `para`, `de`, `convite` e `texto`.
4. **Fotos e MP3:** copie para a pasta `media/` e liste em `fotos` e `mp3`.
5. **YouTube:** cole o link em `youtube` (use MP3 ou YouTube, um dos dois). O vídeo toca
   quando a pessoa aperta "Tocar música". O MP3 começa ao clicar em "Abrir".

Também dá para trocar pelo link: `presente.html#p=Nome&d=Seu%20nome&m=LINK_DO_YOUTUBE&g=CÓDIGO`.

## Publicar

Qualquer hospedagem de arquivos estáticos serve (Cloudflare Pages/Workers, GitHub Pages,
Netlify). Suba a pasta inteira e compartilhe `https://seu-site/presente.html`.
Cada presente com fotos próprias = uma cópia do site com o seu `presente.config.js`.

## Licença

O Halation é AGPL-3.0. Ao publicar o site, mantenha o arquivo `LICENSE` e deixe o código
disponível (os arquivos novos entram na mesma licença).
