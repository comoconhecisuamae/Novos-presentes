// SPDX-License-Identifier: AGPL-3.0-only
// Fotos e MP3 dos presentes: enviados para um balde público do Supabase
// (veja docs/ARMAZENAMENTO.md). No link do presente só vai o nome do arquivo.
import config from '../presente.config.js';

const A = config.armazenamento || {};
const base = () => String(A.url || '').replace(/\/+$/, '');
export const pronto = () => /^https:\/\/[^/\s]+$/.test(base()) && !!A.anonKey && !!A.bucket;

export const LIMITES = { foto: 6, fotoMB: 8, audioMB: 15 };
const NOME_RE = /^[a-z0-9]{8,16}\.(?:jpg|png|webp|gif|mp3|m4a|ogg|wav)$/;
export const nomeValido = (n) => NOME_RE.test(String(n || ''));
export const ehFoto = (n) => /\.(?:jpg|png|webp|gif)$/.test(n);
export const ehAudio = (n) => /\.(?:mp3|m4a|ogg|wav)$/.test(n);

/** Endereço público de um arquivo enviado; '' se o armazenamento não está ligado ou o nome não vale. */
export function urlDe(nome) {
  if (!pronto() || !nomeValido(nome)) return '';
  return `${base()}/storage/v1/object/public/${encodeURIComponent(A.bucket)}/${nome}`;
}

const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/aac': 'm4a', 'audio/ogg': 'ogg', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/wave': 'wav' };
const MIME = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', mp3: 'audio/mpeg', m4a: 'audio/mp4', ogg: 'audio/ogg', wav: 'audio/wav' };

export class ErroEnvio extends Error {}

function extensao(file) {
  const porTipo = EXT[String(file.type).toLowerCase()];
  if (porTipo) return porTipo;
  const e = String(file.name || '').split('.').pop().toLowerCase();
  return MIME[e] ? e : '';
}

function nomeAleatorio(ext) {
  const b = crypto.getRandomValues(new Uint8Array(10));
  const c = 'abcdefghijklmnopqrstuvwxyz0123456789';
  return `${Array.from(b, (x) => c[x % c.length]).join('')}.${ext}`;
}

async function reduzirFoto(file) {
  if (file.type === 'image/gif') return file;
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k));
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    cv.getContext('2d').drawImage(bmp, 0, 0, w, h);
    bmp.close?.();
    const blob = await new Promise((res) => cv.toBlob(res, 'image/jpeg', 0.85));
    return blob ? new File([blob], 'foto.jpg', { type: 'image/jpeg' }) : file;
  } catch {
    throw new ErroEnvio('Não consegui abrir essa foto. Tente uma imagem JPG ou PNG.');
  }
}

/** Envia uma foto ('foto') ou uma música ('audio') e devolve o nome do arquivo. */
export async function enviar(file, tipo, aoProgredir) {
  if (!pronto()) throw new ErroEnvio('O envio de arquivos ainda não foi ligado neste site.');
  let ext = extensao(file);
  if (!ext || (tipo === 'foto') !== ehFoto(`x.${ext}`)) {
    throw new ErroEnvio(tipo === 'foto' ? 'Use uma foto JPG, PNG, WebP ou GIF.' : 'Use uma música MP3, M4A, OGG ou WAV.');
  }
  let corpo = file;
  if (tipo === 'foto') { corpo = await reduzirFoto(file); ext = extensao(corpo) || ext; }
  const limite = (tipo === 'foto' ? LIMITES.fotoMB : LIMITES.audioMB) * 1048576;
  if (corpo.size > limite) throw new ErroEnvio(`${tipo === 'foto' ? 'A foto' : 'A música'} passa de ${Math.round(limite / 1048576)} MB. Escolha um arquivo menor.`);
  const nome = nomeAleatorio(ext);
  await new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open('POST', `${base()}/storage/v1/object/${encodeURIComponent(A.bucket)}/${nome}`);
    x.setRequestHeader('Authorization', `Bearer ${A.anonKey}`);
    x.setRequestHeader('apikey', A.anonKey);
    x.setRequestHeader('Content-Type', corpo.type || MIME[ext]);
    x.setRequestHeader('x-upsert', 'false');
    x.setRequestHeader('cache-control', 'max-age=31536000');
    x.upload.onprogress = (e) => { if (e.lengthComputable) aoProgredir?.(e.loaded / e.total); };
    x.onload = () => (x.status >= 200 && x.status < 300 ? (aoProgredir?.(1), resolve())
      : reject(new ErroEnvio(x.status === 401 || x.status === 403 ? 'O armazenamento recusou o envio. Confira as permissões do balde.' : `O envio falhou (código ${x.status}). Tente de novo.`)));
    x.onerror = () => reject(new ErroEnvio('Sem conexão com o armazenamento. Confira a internet e tente de novo.'));
    x.send(corpo);
  });
  return nome;
}
