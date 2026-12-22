// Configuração do presente. Edite só este arquivo (ou use os parâmetros no link).
// O motor das flores 3D (js/flowers/*) e os assets do Halation não são alterados.
export default {
  // Armazenamento das fotos e MP3 enviados no criador (Supabase). Veja docs/ARMAZENAMENTO.md.
  // Sem isto o site funciona, só que sem envio de fotos e MP3 (o YouTube continua valendo).
  armazenamento: { url: '', anonKey: '', bucket: 'presentes' },

  // Abaixo: o presente de exemplo que abre em presente.html (sem parâmetros no link).
  // Quem recebe e quem envia.
  para: 'Mãe',
  de: 'Rian',
  // Frase da tela de convite.
  convite: 'Tem uma surpresa para você',
  botao: 'Abrir',
  // O texto do presente. Linha em branco separa parágrafos.
  texto: `Eu queria te agradecer por cada coisa que você fez sem que eu pedisse.

Obrigado por me ensinar a ser gentil, a ser forte e a voltar sempre para casa.

Esta flor é pequena perto de tudo o que você me deu.`,
  // A flor: o código vem de "Enviar > Copiar link" no editor (flowers.html).
  // O que vem depois de "#g=" no link copiado é o código. Este é um buquê de rosas com fundo vinho.
  flor: 'bBDDjp4-9jDdElcGw4V0',
  // Música: um link ou ID do YouTube, ou um arquivo MP3 na pasta media/ (use um dos dois).
  youtube: '',
  mp3: '',
  // Fotos: arquivos na pasta media/ (ex.: 'media/foto1.jpg') ou endereços https.
  fotos: [],
};
