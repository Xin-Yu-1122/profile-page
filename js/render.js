import { themeById, loadFonts, SECTIONS, paletteOf, paletteVars } from './themes.js';
import { qrSvg } from './qr.js';

export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null || v === '') continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter(k => k != null && k !== false && k !== ''));
  return el;
}

export function youtubeId(url) {
  let u; try { u = new URL(/^https?:/i.test(url) ? url : 'https://' + url); } catch { return null; }
  const host = u.hostname.replace(/^(www|m|music)\./, '');
  let id = null;
  if (host === 'youtu.be') id = u.pathname.split('/')[1];
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com')
    id = u.searchParams.get('v') || u.pathname.match(/^\/(?:shorts|live|embed|v)\/([^/?]+)/)?.[1];
  return /^[\w-]{11}$/.test(id || '') ? id : null;
}
export function safeUrl(url) {
  try { const u = new URL(/^[a-z][a-z\d+.-]*:/i.test(url) ? url : 'https://' + url); return /^https?:$/.test(u.protocol) ? u.href : null; }
  catch { return null; }
}
const safeImg = s => /^data:image\/(png|jpeg|gif|webp);base64,/.test(s || '') ? s : null;

const kv = rows => h('dl', { class: 'kv' }, rows.map(r => h('div', {}, h('dt', {}, r.label), h('dd', {}, r.value))));
const has = r => r.value?.trim();

const parts = {
  basics(d) {
    const main = d.basics.filter(r => has(r) && !r.more), more = d.basics.filter(r => has(r) && r.more);
    if (!main.length && !more.length) return null;
    return [main.length ? kv(main) : null,
      more.length ? h('details', { class: 'more' }, h('summary', {}, '更多'), kv(more)) : null];
  },
  education: d => d.education.length ? h('ul', { class: 'items' }, d.education.map(e => h('li', { class: 'item' },
    h('div', { class: 'item-main' }, h('h3', {}, e.school),
      h('p', { class: 'meta' }, [e.dept, e.degree].filter(Boolean).join('｜'))), when(e)))) : null,
  experience(d) {
    if (!d.experience.length) return null;
    return [d.totalYears ? h('p', { class: 'total' }, h('b', {}, '總年資'), ' ', d.totalYears) : null,
      h('ol', { class: 'items jobs' }, d.experience.map(j => h('li', { class: 'item job' },
        safeImg(j.logo) ? h('img', { class: 'logo', src: j.logo, alt: '' }) : h('span', { class: 'logo none' }),
        h('div', { class: 'item-main' }, h('h3', {}, j.title),
          h('p', { class: 'company' }, j.company, j.industry ? h('span', { class: 'industry' }, `（${j.industry}）`) : null),
          h('p', { class: 'meta' }, [j.category, j.location].filter(Boolean).join('｜')),
          j.desc ? h('p', { class: 'desc' }, j.desc) : null), when(j))))];
  },
  conditions: d => d.conditions.some(has) ? kv(d.conditions.filter(has)) : null,
  languages: d => d.languages.length ? h('ul', { class: 'items langs' }, d.languages.map(l => h('li', { class: 'item' },
    h('h3', {}, l.name), h('p', { class: 'meta' }, l.detail)))) : null,
  attachments: d => { const a = d.attachments.map(a => attachment(a, d.theme === 'reel')).filter(Boolean); return a.length ? h('ul', { class: 'atts' }, a) : null; },
  bio: d => d.bio.trim() ? h('div', { class: 'bio' }, d.bio.split(/\n\s*\n/).map(p => h('p', {}, p.trim()))) : null,
};

function when(x) {
  const range = [x.start, x.end].filter(Boolean).join(' – ');
  return h('p', { class: 'when' }, range, x.duration ? h('small', {}, x.duration) : null);
}

function attachment(a, big) {
  const url = safeUrl(a.url || ''); if (!url) return null;
  const id = youtubeId(url), title = a.title || url;
  let player = null;
  if (id) {
    player = h('div', { class: 'player' });
    const img = h('img', { src: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, alt: '', width: 480, height: 360 });
    if (big) { // 大圖不一定存在，沒有時 YouTube 會回 120px 的替代圖
      img.addEventListener('load', () => { if (img.naturalWidth <= 120) img.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`; }, { once: true });
      img.src = `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
    }
    player.append(img, h('button', {
      type: 'button', class: 'play', 'aria-label': `播放影片：${title}`,
      onclick() {
        player.querySelector('.play').remove();
        player.append(h('iframe', {
          src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`, title,
          allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowfullscreen: true,
          referrerpolicy: 'strict-origin-when-cross-origin',
        }));
      },
    }));
  }
  return h('li', { class: 'att' + (id ? ' video' : '') }, player,
    h('div', { class: 'att-text' }, h('a', { href: url, target: '_blank', rel: 'noopener' }, title),
      a.note ? h('p', { class: 'meta' }, a.note) : null),
    h('div', { class: 'qr' }, qrSvg(id ? `https://youtu.be/${id}` : url), h('small', {}, id ? '掃描看影片' : '掃描開啟')));
}

function hero(d) {
  const contact = [];
  if (d.contact.showPhone && d.contact.phone.trim())
    contact.push(h('li', {}, h('span', {}, '電話'), h('a', { href: 'tel:' + d.contact.phone.replace(/[^\d+#*]/g, '') }, d.contact.phone)));
  if (d.contact.showEmail && d.contact.email.trim())
    contact.push(h('li', {}, h('span', {}, 'Email'), h('a', { href: 'mailto:' + encodeURIComponent(d.contact.email.trim()).replace('%40', '@') }, d.contact.email)));
  const av = safeImg(d.avatar), cover = safeImg(d.cover);
  return h('header', { class: 'hero' + (cover ? ' has-cover' : '') + (av ? '' : ' no-avatar') },
    av ? h('img', { class: 'avatar', src: av, alt: `${d.name}的照片` }) : null,
    h('div', { class: 'hero-main' }, h('h1', { class: 'name' }, d.name),
      h('ul', { class: 'headline' }, d.headline.split('\n').filter(s => s.trim()).map(s => h('li', {}, s))),
      contact.length ? h('ul', { class: 'contact' }, contact) : null),
    h('div', { class: 'cover', 'aria-hidden': 'true' }, cover ? h('img', { src: cover, alt: '' }) : null));
}

export function render(root, d) {
  const t = themeById(d.theme); loadFonts(t);
  let order = [...d.order.filter(s => SECTIONS.includes(s)), ...SECTIONS.filter(s => !d.order.includes(s))];
  if (t.first) order = [...t.first, ...order.filter(s => !t.first.includes(s))];
  const made = order.filter(id => !d.hidden.includes(id)).map(id => {
    const body = parts[id](d);
    return body && [id, h('section', { class: `sec sec-${id}`, 'aria-labelledby': `t-${id}` },
      h('h2', { class: 'sec-title', id: `t-${id}` }, d.titles[id]), h('div', { class: 'sec-body' }, body))];
  }).filter(Boolean);
  const body = h('div', { class: 'body' });
  if (t.layout === 'split') {
    made.forEach(([, el], i) => { el.style.order = i; });
    const pick = side => made.filter(([id]) => t.side.includes(id) === side).map(x => x[1]);
    body.append(h('div', { class: 'col-main' }, pick(false)), h('div', { class: 'col-side' }, pick(true)));
  } else body.append(...made.map(x => x[1]));
  const el = document.documentElement; el.dataset.theme = t.css || t.id; el.removeAttribute('style'); delete el.dataset.palette;
  if (t.id === 'station') { el.dataset.palette = ''; for (const [k, v] of Object.entries(paletteVars(paletteOf(d)))) el.style.setProperty(k, v); }
  root.replaceChildren(h('main', { class: `page layout-${t.layout}` }, hero(d), body));
}

// 列印前：展開收合內容、等字型與圖片，並把網址裡的鑰匙拿掉，免得印在頁尾
let undo = [];
export function beforePrint() {
  if (undo.length) return;
  document.querySelectorAll('details:not([open])').forEach(x => { x.open = true; undo.push(() => { x.open = false; }); });
  const { hash } = location;
  if (hash) { history.replaceState(null, '', location.pathname + location.search); undo.push(() => history.replaceState(null, '', hash)); }
}
export function afterPrint() { undo.splice(0).forEach(f => f()); }
export async function readyToPrint() {
  const wait = [document.fonts.ready, ...[...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))];
  await Promise.race([Promise.all(wait), new Promise(r => setTimeout(r, 6000))]);
}
