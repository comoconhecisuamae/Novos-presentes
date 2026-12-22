// SPDX-License-Identifier: AGPL-3.0-only
// Criador de presentes: junta flor, mensagem, música e fotos num link para presente.html.
import { MODELOS } from './modelos.js';
import { pronto, enviar, urlDe, LIMITES, ErroEnvio } from './armazenamento.js';
import { encodeDesign } from './flowers/gift.js';
import { DEFAULTS } from './flowers/schema.js';

const $ = (id) => document.getElementById(id);
const CATEGORIAS = [['irmao', 'Irmão(ã)'], ['amigo', 'Amigo(a)'], ['familia', 'Família'], ['namorado', 'Namorado(a)'], ['amor', 'Amor'], ['outro', 'Outro']];
const SUBS = [['mae', 'Mãe'], ['pai', 'Pai'], ['outro', 'Outro familiar']];
const OCASIOES = [['aniversario', 'Aniversário', 'Feliz aniversário'], ['natal', 'Natal', 'Feliz Natal'], ['gratidao', 'Gratidão', 'Gratidão por tudo'], ['saudade', 'Saudade', 'Que saudade de você'], ['sempre', 'Só porque sim', 'Pensei em você hoje']];
const CORPO = {
  irmao: 'crescer ao seu lado foi a melhor parte da minha vida. Você entende as histórias que mais ninguém entende.',
  amigo: 'ter você por perto deixa tudo mais leve. Você é a pessoa que eu sempre posso chamar.',
  familia: 'a nossa família é o meu lugar seguro. Cada risada junto é o que eu carrego comigo.',
  namorado: 'você faz os meus dias mais bonitos. Do seu lado, até o comum vira lembrança boa, e eu agradeço por cada momento que a gente vive junto.',
  amor: 'o meu dia fica melhor quando você aparece. Obrigado por cada pedaço de vida que a gente divide.',
  outro: 'queria deixar uma flor e um carinho sincero para o seu dia.',
};
const CORPO_SUB = {
  mae: 'você é o meu abrigo. Tudo o que eu sou tem um pedaço do seu cuidado, e eu queria que você soubesse o quanto eu agradeço.',
  pai: 'você me ensinou, sem fazer discurso, o que é ser forte e ser presente. Obrigado por cada conselho e por cada vez que você estava lá.',
};
const CODE_RE = /^[bzj][A-Za-z0-9_-]+$/;
const YT_RE = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#\s]*&)?v=|embed\/|shorts\/|live\/)|music\.youtube\.com\/watch\?(?:[^#\s]*&)?v=)([\w-]{11})(?![\w-])/i;
const ytId = (s) => { s = String(s || '').trim(); return /^[\w-]{11}$/.test(s) ? s : s.match(YT_RE)?.[1] || ''; };

const st = { cat: 'amigo', sub: '', modelo: MODELOS[0].id, codigoProprio: '', fotos: [], mp3: '', enviando: 0 };

function aviso(msg) {
  const el = $('aviso');
  el.textContent = msg; el.classList.add('mostra');
  clearTimeout(aviso.t); aviso.t = setTimeout(() => el.classList.remove('mostra'), 2600);
}
const dizer = (el, msg, tipo = '') => { el.textContent = msg; el.className = `status ${tipo}`.trim(); };

// ── 1. para quem ─────────────────────────────────────────────────────────────
const catsEl = $('cats');
for (const [v, nome] of CATEGORIAS) {
  const b = Object.assign(document.createElement('button'), { type: 'button', className: 'chip', textContent: nome });
  b.dataset.v = v;
  b.addEventListener('click', () => { st.cat = st.cat === v ? '' : v; marcarCats(); });
  catsEl.append(b);
}
const subsEl = $('subs');
for (const [v, nome] of SUBS) {
  const b = Object.assign(document.createElement('button'), { type: 'button', className: 'chip', textContent: nome });
  b.dataset.v = v;
  b.addEventListener('click', () => { st.sub = st.sub === v ? '' : v; marcarCats(); });
  subsEl.append(b);
}
const marcarCats = () => {
  for (const b of catsEl.children) b.setAttribute('aria-pressed', String(b.dataset.v === st.cat));
  $('subCampo').hidden = st.cat !== 'familia';
  for (const b of subsEl.children) b.setAttribute('aria-pressed', String(b.dataset.v === st.sub));
};
marcarCats();
$('occ').append(Object.assign(document.createElement('option'), { value: '', textContent: 'Sem ocasião' }));
for (const [v, nome] of OCASIOES) $('occ').append(Object.assign(document.createElement('option'), { value: v, textContent: nome }));
$('occ').value = 'sempre';

// ── 2. a flor ────────────────────────────────────────────────────────────────
const modelosEl = $('modelos');
for (const m of MODELOS) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'modelo'; b.setAttribute('role', 'radio'); b.dataset.id = m.id;
  const img = Object.assign(document.createElement('img'), { src: `assets/modelos/${m.id}.jpg`, alt: '', loading: 'lazy', width: 360, height: 372 });
  b.append(img, Object.assign(document.createElement('span'), { textContent: m.nome }));
  // Escolher um modelo descarta a flor personalizada anterior.
  b.addEventListener('click', () => { st.modelo = m.id; st.codigoProprio = ''; dizer($('editorStatus'), ''); marcarModelos(); });
  modelosEl.append(b);
}
function marcarModelos() {
  for (const b of modelosEl.children) b.setAttribute('aria-checked', String(!st.codigoProprio && b.dataset.id === st.modelo));
}
marcarModelos();
const codigoDaFlor = () => st.codigoProprio || MODELOS.find((m) => m.id === st.modelo)?.codigo || MODELOS[0].codigo;

// Editor de flores dentro desta página: o mesmo editor do Halation, num quadro.
// Ele guarda o desenho no navegador a cada mudança; ao confirmar, lemos esse
// desenho e o transformamos no código que vai no link. O motor não é alterado.
const SAVE_KEY = 'halation.flowers.design';
const editor = $('editor'), quadro = $('editorFrame');
let abriuDe = null;

function esconderNoQuadro() {
  // Some o que não faz sentido aqui: voltar aos fundos animados, enviar e baixar.
  try {
    const d = quadro.contentDocument;
    if (!d || d.getElementById('criar-estilo')) return;
    const s = d.createElement('style'); s.id = 'criar-estilo';
    s.textContent = '#mode-backgrounds, .mode-switch, #btn-send, #btn-download { display: none !important; }';
    d.head.append(s);
  } catch { /* mesma origem é o esperado; se falhar, o editor funciona igual */ }
}
quadro.addEventListener('load', () => { esconderNoQuadro(); setTimeout(esconderNoQuadro, 600); });

function abrirEditor() {
  abriuDe = document.activeElement;
  dizer($('editorErro'), '');
  // Começa pela flor escolhida: grava o desenho dela como ponto de partida.
  quadro.src = `flowers.html#d=${st.codigoProprio || MODELOS.find((m) => m.id === st.modelo)?.codigo || MODELOS[0].codigo}`;
  if (typeof editor.showModal === 'function') editor.showModal(); else editor.setAttribute('open', '');
}
function fecharEditor() {
  if (editor.open) editor.close();
  quadro.src = 'about:blank';
  abriuDe?.focus?.();
}
$('abrirEditor').addEventListener('click', abrirEditor);
$('editorCancelar').addEventListener('click', fecharEditor);
editor.addEventListener('cancel', (e) => { e.preventDefault(); fecharEditor(); });

$('editorUsar').addEventListener('click', async () => {
  const erro = $('editorErro');
  try {
    // O editor grava com um pequeno atraso: peça para salvar já, se der.
    try { quadro.contentWindow.dispatchEvent(new Event('pagehide')); } catch {}
    const bruto = localStorage.getItem(SAVE_KEY);
    const salvo = bruto && JSON.parse(bruto);
    if (!salvo?.design) throw new Error('Mude alguma coisa na flor antes de usar.');
    const codigo = await encodeDesign(salvo.design, DEFAULTS);
    if (!CODE_RE.test(codigo)) throw new Error('Não consegui ler a flor.');
    st.codigoProprio = codigo;
    marcarModelos();
    dizer($('editorStatus'), 'Flor personalizada pronta. Ela será usada no presente.', 'ok');
    fecharEditor();
  } catch (err) {
    dizer(erro, err?.message || 'Não consegui pegar a flor. Tente de novo.', 'bad');
  }
});

// ── 3. mensagem ──────────────────────────────────────────────────────────────
const contar = () => { $('contador').textContent = `${$('texto').value.length}/600`; };
$('texto').addEventListener('input', contar);
$('sugerir').addEventListener('click', () => {
  const o = OCASIOES.find((x) => x[0] === $('occ').value);
  const abre = o ? o[2] : 'Pensei em você hoje';
  const corpo = (st.cat === 'familia' && CORPO_SUB[st.sub]) || CORPO[st.cat] || CORPO.outro;
  const nome = $('para').value.trim(), eu = $('de').value.trim();
  $('texto').value = `${abre}${nome ? `, ${nome}` : ''}!\n\n${corpo[0].toUpperCase()}${corpo.slice(1)}\n\nCom carinho${eu ? `, ${eu}` : ''}.`.slice(0, 600);
  contar(); $('texto').focus();
});
contar();

// ── 4. música ────────────────────────────────────────────────────────────────
$('yt').addEventListener('input', () => {
  const v = $('yt').value.trim(), id = ytId(v);
  dizer($('ytStatus'), !v ? '' : id ? 'Link reconhecido. A pessoa toca a música com um botão na página.' : 'Não reconheci esse link. Cole o endereço do vídeo no YouTube.', !v ? '' : id ? 'ok' : 'bad');
});

const OFF = 'O envio de fotos e MP3 ainda não foi ligado neste site. Veja docs/ARMAZENAMENTO.md. O YouTube já funciona.';
if (!pronto()) {
  for (const id of ['mp3Botao', 'fotoBotao']) { $(id).setAttribute('aria-disabled', 'true'); $(id).querySelector('input').disabled = true; }
  dizer($('mp3Status'), OFF); dizer($('fotoStatus'), OFF);
}

function mostrarMp3() {
  const linha = $('mp3Linha'); linha.replaceChildren();
  if (!st.mp3) return;
  const box = Object.assign(document.createElement('div'), { className: 'arquivo' });
  const au = Object.assign(document.createElement('audio'), { controls: true, preload: 'none', src: urlDe(st.mp3) });
  const x = Object.assign(document.createElement('button'), { type: 'button', className: 'tirar', textContent: '×' });
  x.setAttribute('aria-label', 'Remover a música');
  x.addEventListener('click', () => { st.mp3 = ''; mostrarMp3(); });
  box.append(au, x); linha.append(box);
}
$('mp3').addEventListener('change', async (e) => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  dizer($('mp3Status'), 'Enviando a música…');
  st.enviando++;
  try { st.mp3 = await enviar(f, 'audio'); dizer($('mp3Status'), ''); mostrarMp3(); }
  catch (err) { dizer($('mp3Status'), err instanceof ErroEnvio ? err.message : 'Não consegui enviar a música.', 'bad'); }
  finally { st.enviando--; }
});

// ── 5. fotos ─────────────────────────────────────────────────────────────────
function mostrarFotos() {
  const box = $('fotos'); box.replaceChildren();
  st.fotos.forEach((nome, i) => {
    const d = Object.assign(document.createElement('div'), { className: 'foto' });
    d.append(Object.assign(document.createElement('img'), { src: urlDe(nome), alt: `Foto ${i + 1}` }));
    const x = Object.assign(document.createElement('button'), { type: 'button', className: 'tirar', textContent: '×' });
    x.setAttribute('aria-label', `Remover a foto ${i + 1}`);
    x.addEventListener('click', () => { st.fotos.splice(i, 1); mostrarFotos(); });
    d.append(x); box.append(d);
  });
  for (let i = 0; i < st.enviando; i++) box.append(Object.assign(document.createElement('div'), { className: 'foto envio', textContent: 'Enviando…' }));
}
$('fotosIn').addEventListener('change', async (e) => {
  const arquivos = [...e.target.files]; e.target.value = '';
  dizer($('fotoStatus'), '');
  for (const f of arquivos) {
    if (st.fotos.length + 0 >= LIMITES.foto) { dizer($('fotoStatus'), `Cabem até ${LIMITES.foto} fotos.`, 'bad'); break; }
    st.enviando++; mostrarFotos();
    try { st.fotos.push(await enviar(f, 'foto')); }
    catch (err) { dizer($('fotoStatus'), err instanceof ErroEnvio ? err.message : 'Não consegui enviar a foto.', 'bad'); }
    finally { st.enviando--; mostrarFotos(); }
  }
});

// ── 6. link ──────────────────────────────────────────────────────────────────
function montarLink() {
  const p = new URLSearchParams();
  p.set('g', codigoDaFlor());
  const set = (k, v) => { v = String(v || '').trim(); if (v) p.set(k, v); };
  set('p', $('para').value); set('d', $('de').value); set('c', st.cat); if (st.cat === 'familia') set('s', st.sub); set('o', $('occ').value);
  set('t', $('texto').value.replace(/\r\n?/g, '\n'));
  set('m', ytId($('yt').value));
  if (st.fotos.length) p.set('f', st.fotos.join(','));
  set('a', st.mp3);
  const dir = new URL('.', location.href).href;
  return `${dir}presente.html#${p.toString()}`;
}
function conferir() {
  const erro = $('erroGerar');
  if (st.enviando) { dizer(erro, 'Espere os envios terminarem.', 'bad'); return false; }
  if ($('yt').value.trim() && !ytId($('yt').value)) { dizer(erro, 'O link do YouTube não foi reconhecido. Corrija ou apague o campo.', 'bad'); $('yt').focus(); return false; }
  dizer(erro, '');
  return true;
}
$('previa').addEventListener('click', () => { if (conferir()) window.open(montarLink(), '_blank', 'noopener'); });
$('gerar').addEventListener('click', () => {
  if (!conferir()) return;
  const url = montarLink();
  $('link').value = url;
  $('zap').href = `https://wa.me/?text=${encodeURIComponent(`Trouxe flores para você 🌹 ${url}`)}`;
  $('resultado').hidden = false;
  $('resultado').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
});
$('link').addEventListener('focus', (e) => e.target.select());
$('copiar').addEventListener('click', async () => {
  const el = $('link');
  try { await navigator.clipboard.writeText(el.value); aviso('Link copiado. Cole numa mensagem.'); }
  catch { el.focus(); el.select(); aviso('Selecionei o link. Copie com Ctrl+C.'); }
});
if (typeof navigator.share === 'function') {
  $('compartilhar').hidden = false;
  $('compartilhar').addEventListener('click', async () => {
    try { await navigator.share({ title: 'Trouxe flores para você', text: 'Trouxe flores para você', url: $('link').value }); }
    catch (err) { if (err?.name !== 'AbortError') aviso('Não consegui abrir o compartilhamento.'); }
  });
}
