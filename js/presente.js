// SPDX-License-Identifier: AGPL-3.0-only
// Página de presente. Não altera o Halation: abre flowers.html#g=CODE num iframe
// (mesma origem), espera a flor ficar pronta e põe fotos, texto e música em volta.
import config from '../presente.config.js';

const $ = (id) => document.getElementById(id);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── dados: o link do presente (criado em criar.html) ou, sem link, o exemplo do config ──
import { urlDe, nomeValido, ehFoto, ehAudio } from './armazenamento.js';
const hash = new URLSearchParams(location.hash.replace(/^#/, ''));
const CODE_RE = /^[bzj][A-Za-z0-9_-]+$/;
const YT_RE = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#\s]*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})(?![\w-])/i;
const ytId = (s) => { s = String(s || '').trim(); return /^[\w-]{11}$/.test(s) ? s : s.match(YT_RE)?.[1] || ''; };
const safeUrl = (u) => {
  u = String(u || '').trim();
  if (!u) return '';
  if (/^https:\/\//i.test(u)) return u;
  return /^(?:media\/)?[\w .()\-\u00C0-\u024F]+\.(?:jpe?g|png|webp|gif|mp3|m4a|ogg|wav)$/i.test(u) ? (u.startsWith('media/') ? u : `media/${u}`) : '';
};
const CATEGORIAS = { irmao: 'Irmão(ã)', amigo: 'Amigo(a)', familia: 'Família', namorado: 'Namorado(a)', amor: 'Amor', outro: 'Outro' };
const OCASIOES = { aniversario: 'Aniversário', natal: 'Natal', gratidao: 'Gratidão', saudade: 'Saudade', sempre: 'Só porque sim' };

const doLink = hash.has('g') || hash.has('t');   // um presente criado no site: nada do exemplo vaza para ele
const para = (hash.get('p') ?? (doLink ? '' : config.para) ?? '').trim().slice(0, 60);
const de = (hash.get('d') ?? (doLink ? '' : config.de) ?? '').trim().slice(0, 60);
const flor = [hash.get('g'), doLink ? '' : config.flor].find((c) => c && CODE_RE.test(c)) || '';
const youtube = ytId(hash.get('m') || (doLink ? '' : config.youtube));
const nomeMp3 = (hash.get('a') || '').trim();
const mp3 = doLink ? (ehAudio(nomeMp3) ? urlDe(nomeMp3) : '') : safeUrl(config.mp3);
const fotos = (doLink
  ? (hash.get('f') || '').split(',').map((n) => n.trim()).filter((n) => nomeValido(n) && ehFoto(n)).map(urlDe)
  : (config.fotos || []).map(safeUrl)).filter(Boolean).slice(0, 8);
const textoBruto = doLink ? (hash.get('t') || '').slice(0, 700) : String(config.texto || '');
const paragrafos = textoBruto.split(/\n{2,}/).map((s) => s.trim()).filter(Boolean);
const SUBS = { mae: 'Mãe', pai: 'Pai', outro: 'Família' };
const familia = hash.get('c') === 'familia' ? SUBS[hash.get('s')] : '';
const etiqueta = [OCASIOES[hash.get('o')], familia || CATEGORIAS[hash.get('c')]].filter(Boolean).join(' · ');

// ── textos ───────────────────────────────────────────────────────────────────
document.title = para ? `Trouxe flores para ${para}` : 'Trouxe flores para você';
$('cvPara').textContent = para ? `Para ${para}` : 'Para você';
$('cvTitulo').textContent = config.convite || 'Tem uma surpresa para você';
$('abrir').textContent = config.botao || 'Abrir';
$('eyebrow').textContent = etiqueta || (de ? `De ${de}` : 'Uma surpresa');
const tituloEl = $('titulo');
tituloEl.append(document.createTextNode(para ? 'Para ' : 'Para '), Object.assign(document.createElement('em'), { textContent: para || 'você' }));
for (const t of paragrafos) $('corpo').append(Object.assign(document.createElement('p'), { textContent: t }));
if (!paragrafos.length) $('texto').hidden = !(youtube || mp3);
$('assina').textContent = de ? `— ${de}` : '';
$('assina').hidden = !de;

// pétalas caindo no convite
if (!reduce) {
  const box = $('petalas');
  for (let i = 0; i < 22; i++) {
    const p = document.createElement('i');
    p.style.cssText = `left:${Math.random() * 100}%;animation-duration:${9 + Math.random() * 9}s;animation-delay:${-Math.random() * 14}s;--dx:${(Math.random() - .5) * 220}px;--rot:${(Math.random() - .5) * 900}deg;transform:scale(${.6 + Math.random() * .9})`;
    box.append(p);
  }
}

// polaroids
const GIROS = [-4, 3, -2, 5, -3, 2, -5, 4];
fotos.forEach((src, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'polaroid'; b.style.setProperty('--giro', `${GIROS[i % GIROS.length]}deg`); b.style.setProperty('--i', i);
  b.setAttribute('aria-label', `Abrir foto ${i + 1} de ${fotos.length}`);
  const img = Object.assign(document.createElement('img'), { src, alt: `Foto ${i + 1}`, loading: 'lazy', decoding: 'async' });
  b.append(img);
  b.addEventListener('click', () => zoom(src, i));
  $('polaroids').append(b);
});
$('polaroids').hidden = !fotos.length;

function zoom(src, i) {
  const z = document.createElement('div');
  z.className = 'zoom'; z.setAttribute('role', 'dialog'); z.setAttribute('aria-label', `Foto ${i + 1}`);
  const img = Object.assign(document.createElement('img'), { src, alt: `Foto ${i + 1} ampliada` });
  const x = Object.assign(document.createElement('button'), { type: 'button', textContent: '×' });
  x.setAttribute('aria-label', 'Fechar foto');
  const close = () => { z.remove(); removeEventListener('keydown', onKey, true); };
  const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  z.addEventListener('click', (e) => { if (e.target !== img) close(); });
  x.addEventListener('click', close);
  addEventListener('keydown', onKey, true);
  z.append(img, x);
  document.body.append(z);
  x.focus();
}

// ── música ───────────────────────────────────────────────────────────────────
const ICON_PLAY = '<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M6 4l10 6-10 6z"/></svg>';
const ICON_PAUSE = '<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M5 4h3.5v12H5zM11.5 4H15v12h-3.5z"/></svg>';
const ICON_AGAIN = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10a6 6 0 1 0 2-4.5"/><path d="M4 4v3h3"/></svg>';
const pill = (html, onclick) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pilula'; b.innerHTML = html; b.addEventListener('click', onclick); $('acoes').append(b); return b; };

let audio = null;
if (mp3) {
  audio = new Audio(mp3);
  audio.loop = true;
  audio.preload = 'auto';
  const b = pill(`${ICON_PLAY}<span>Tocar música</span>`, () => {
    if (audio.paused) audio.play().catch(() => {}); else audio.pause();
  });
  audio.addEventListener('play', () => { b.classList.add('tocando'); b.innerHTML = `${ICON_PAUSE}<span>Pausar música</span>`; });
  audio.addEventListener('pause', () => { b.classList.remove('tocando'); b.innerHTML = `${ICON_PLAY}<span>Tocar música</span>`; });
} else if (youtube) {
  const b = pill(`${ICON_PLAY}<span>Tocar música</span>`, () => {
    const box = $('yt');
    if (!box.hidden) { box.replaceChildren(); box.hidden = true; b.classList.remove('tocando'); b.innerHTML = `${ICON_PLAY}<span>Tocar música</span>`; return; }
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${youtube}?autoplay=1&loop=1&playlist=${youtube}&playsinline=1&rel=0`;
    f.title = 'Música no YouTube';
    f.allow = 'autoplay; encrypted-media; picture-in-picture';
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    box.replaceChildren(f); box.hidden = false;
    b.classList.add('tocando'); b.innerHTML = `${ICON_PAUSE}<span>Fechar música</span>`;
  });
}

// ── abrir ────────────────────────────────────────────────────────────────────
// Estilo injetado no iframe (mesma origem): some o carregamento e os botões do
// Halation, e põe o tema vinho nas cores de vidro. Nada do motor é editado.
const INJECT = `
  .boot, .gift-actions, .gift-bar, .gift-card { display: none !important; }
  html, body { background: transparent !important; }
`;
let frame = null;
const palco = $('palco');
const status = $('status');

function abrir() {
  const btn = $('abrir');
  btn.disabled = true;
  if (!flor) { status.textContent = 'Este presente ainda não tem uma flor. Cole o código em presente.config.js.'; btn.disabled = false; return; }
  status.textContent = 'Preparando a flor…';
  if (audio) audio.play().catch(() => {});   // o clique libera o som
  frame = document.createElement('iframe');
  frame.title = 'Flor em 3D';
  frame.setAttribute('allow', 'fullscreen');
  frame.addEventListener('load', aoCarregar, { once: true });
  frame.src = `flowers.html#g=${flor}`;
  palco.append(frame);
  setTimeout(() => revelar(), 20000);   // se algo travar, mostra mesmo assim
}

let revelado = false;
function aoCarregar() {
  try {
    const d = frame.contentDocument;
    d.head.append(Object.assign(d.createElement('style'), { textContent: INJECT }));
  } catch { /* sem acesso ao iframe: segue só com o que o Halation mostra */ }
  const t0 = performance.now();
  const espera = setInterval(() => {
    let pronto = false;
    try {
      const w = frame.contentWindow;
      pronto = !w.document.getElementById('boot') && !!w.flowers?.status?.().gift;
    } catch { pronto = performance.now() - t0 > 2500; }
    if (pronto || performance.now() - t0 > 15000) { clearInterval(espera); revelar(); }
  }, 120);
}

function revelar() {
  if (revelado) return;
  revelado = true;
  palco.classList.add('aberto');
  $('convite').classList.add('some');
  $('camada').classList.add('vivo');
  $('convite').setAttribute('inert', '');
  const rep = pill(`${ICON_AGAIN}<span>Ver de novo</span>`, () => {
    try { const w = frame.contentWindow; w.flowers.endGift(); w.flowers.startGift({ preview: false }); } catch { frame.contentWindow?.location.reload(); }
  });
  rep.setAttribute('aria-label', 'Ver a flor florescer de novo');
}

$('abrir').addEventListener('click', abrir);
