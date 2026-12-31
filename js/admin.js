import { h, youtubeId, safeUrl } from './render.js';
import { THEMES, SECTIONS, PALETTES, paletteOf } from './themes.js';
import { REPO, DATA_PATH } from './config.js';
import { encryptWithKey, decryptWithKey, encryptWithPassword, decryptWithPassword, toB64 } from './crypto.js';

const VAULT = 'resume-vault', DRAFT = 'resume-draft';
const app = document.getElementById('app'), toastBox = document.getElementById('toast');
let key, token, data, sha = null, password, frame, frameReady = false, dirty = false, stateEl, saveTimer;

/* ---------- 小工具 ---------- */
let uid = 0, toastTimer;
function toast(msg, action, fn) {
  clearTimeout(toastTimer);
  toastBox.replaceChildren(h('div', {}, msg, action && h('button', { type: 'button', onclick: () => { toastBox.replaceChildren(); fn(); } }, action)));
  toastTimer = setTimeout(() => toastBox.replaceChildren(), action ? 9000 : 5000);
}
const btn = (text, onclick, cls, extra) => h('button', { type: 'button', class: cls, onclick, ...extra }, text);
function dialog(title, body, buttons) {
  return new Promise(done => {
    const d = h('dialog', { 'aria-labelledby': 'dlg' }, h('h2', { id: 'dlg' }, title), body,
      h('div', { class: 'tools' }, buttons.map(([t, v, c]) => btn(t, () => d.close(v), c))));
    d.addEventListener('close', () => { d.remove(); done(d.returnValue); });
    document.body.append(d); d.showModal();
  });
}

/* ---------- GitHub ---------- */
const api = `https://api.github.com/repos/${REPO.owner}/${REPO.repo}/contents/${DATA_PATH}`;
async function gh(url, opt = {}, accept = 'application/vnd.github+json', tk = token) {
  let r;
  try {
    r = await fetch(url, { cache: 'no-store', ...opt, headers: { Accept: accept, 'X-GitHub-Api-Version': '2022-11-28', ...(tk && { Authorization: `Bearer ${tk}` }) } });
  } catch { throw new Error('連不上 GitHub，請檢查網路後再試一次。'); }
  if (r.ok) return r;
  const e = new Error({ 401: 'GitHub 通行碼無效或已過期，請到「設定」重新貼上。', 403: 'GitHub 通行碼沒有寫入權限，請確認 Contents 設為 Read and write。', 404: '找不到檔案庫，請確認通行碼有勾選這個檔案庫。', 409: 'conflict', 422: 'conflict' }[r.status] || `GitHub 回應錯誤（${r.status}），請稍後再試。`);
  e.status = r.status; throw e;
}
const remoteSha = async () => (await (await gh(`${api}?ref=${REPO.branch}&t=${Date.now()}`)).json()).sha;
async function loadRemote() {
  if (token) {
    const s = await remoteSha();
    const box = await (await gh(`${api}?ref=${REPO.branch}&t=${Date.now()}`, {}, 'application/vnd.github.raw+json')).json();
    return { box, sha: s };
  }
  const r = await fetch(`${DATA_PATH}?t=${Date.now()}`, { cache: 'no-store' });
  if (!r.ok) throw new Error('讀不到履歷資料，請重新整理。');
  return { box: await r.json(), sha: null };
}

/* ---------- 登入 ---------- */
const field = (label, input, hint) => { const id = 'f' + ++uid; input.id = id; if (hint) input.setAttribute('aria-describedby', id + 'h'); return h('div', { class: 'field' }, h('label', { for: id }, label), input, hint && h('p', { class: 'hint', id: id + 'h' }, hint)); };
const tokenHelp = () => h('details', {}, h('summary', {}, '怎麼取得 GitHub 通行碼？'), h('ol', {},
  h('li', {}, '登入 GitHub 帳號 ', h('b', {}, REPO.owner), '，打開 ', h('a', { href: 'https://github.com/settings/personal-access-tokens/new', target: '_blank', rel: 'noopener' }, '建立通行碼頁面'), '。'),
  h('li', {}, 'Token name 隨意填，Expiration 選擇有效期限。'),
  h('li', {}, 'Repository access 選 Only select repositories，再選 ', h('b', {}, REPO.repo), '。'),
  h('li', {}, 'Permissions 加入 Contents，並改成 Read and write。'),
  h('li', {}, '按 Generate token，複製後貼到這裡。')));

function setup(k) {
  const link = h('input', { type: 'text', value: k ? location.href : '', autocomplete: 'off', spellcheck: 'false', required: true });
  const tk = h('input', { type: 'password', autocomplete: 'off', spellcheck: 'false' });
  const p1 = h('input', { type: 'password', autocomplete: 'new-password', minlength: 10, required: true }), p2 = h('input', { type: 'password', autocomplete: 'new-password', required: true });
  const err = h('p', { class: 'error', role: 'alert' }), go = h('button', { class: 'primary' }, '完成設定');
  app.replaceChildren(h('main', { class: 'gate' }, h('h1', {}, '第一次使用這台裝置'), h('p', { class: 'hint' }, '設定一次就好，之後只要輸入密碼。換電腦或手機時需要再設定一次。'),
    h('form', { novalidate: true, onsubmit: async e => {
      e.preventDefault(); err.textContent = '';
      const kk = link.value.match(/[#&]k=([\w-]{43})/)?.[1];
      if (!kk) { err.textContent = '專屬連結不完整，請貼上含 #k= 的整段網址。'; return link.focus(); }
      if (p1.value.length < 10) { err.textContent = '密碼至少 10 個字。'; return p1.focus(); }
      if (p1.value !== p2.value) { err.textContent = '兩次輸入的密碼不同。'; return p2.focus(); }
      go.disabled = true;
      try {
        key = kk; token = tk.value.trim();
        await openData();
        localStorage.setItem(VAULT, JSON.stringify(await encryptWithPassword(p1.value, { key, token })));
        password = p1.value; history.replaceState(null, '', location.pathname); workspace();
      } catch (x) { err.textContent = x.name === 'OperationError' ? '專屬連結的鑰匙不正確。' : x.message; go.disabled = false; }
    } }, k ? null : field('專屬連結', link, '貼上看履歷用的完整網址。'),
    field('自訂後台密碼', p1, '至少 10 個字。忘記時可以重新設定，不會影響履歷內容。'), field('再輸入一次密碼', p2),
    field('GitHub 通行碼（可以之後再填）', tk, '有它才能把修改發布到網站。沒有填也能編輯、預覽和轉 PDF。'), tokenHelp(), err, go)));
}

function login() {
  const pw = h('input', { type: 'password', autocomplete: 'current-password', required: true }), err = h('p', { class: 'error', role: 'alert' }), go = h('button', { class: 'primary' }, '登入');
  app.replaceChildren(h('main', { class: 'gate' }, h('h1', {}, '編輯後台'), h('form', { novalidate: true, onsubmit: async e => {
    e.preventDefault(); err.textContent = ''; go.disabled = true;
    try { ({ key, token } = await decryptWithPassword(pw.value, JSON.parse(localStorage.getItem(VAULT)))); }
    catch { err.textContent = '密碼不正確。'; go.disabled = false; return pw.select(); }
    password = pw.value;
    try { await openData(); }
    catch (x) {
      if (x.status !== 401 && x.status !== 403 && x.status !== 404) { err.textContent = x.message; go.disabled = false; return; }
      token = ''; await openData(); toast(x.message); // 通行碼失效仍可編輯
    }
    workspace();
  } }, field('密碼', pw), err, go, btn('忘記密碼，重新設定這台裝置', async () => {
    if (await dialog('重新設定這台裝置？', h('p', {}, '會清除這台裝置記住的通行碼和還沒發布的草稿。已發布的履歷不受影響。你需要專屬連結才能重新設定。'), [['取消', '', ''], ['清除並重新設定', 'y', 'danger']]) === 'y') {
      localStorage.removeItem(VAULT); localStorage.removeItem(DRAFT); setup();
    }
  }))));
  pw.focus();
}

async function openData() {
  const r = await loadRemote(); data = await decryptWithKey(key, r.box); sha = r.sha; dirty = false;
  const raw = localStorage.getItem(DRAFT);
  if (raw) try { const d = await decryptWithKey(key, JSON.parse(raw)); data = d.data; sha = d.sha || sha; dirty = true; } catch { localStorage.removeItem(DRAFT); }
}

/* ---------- 編輯區 ---------- */
function changed() {
  dirty = true; setState('有修改，尚未發布'); preview(); clearTimeout(saveTimer); saveTimer = setTimeout(saveDraft, 500);
}
async function saveDraft() {
  const box = JSON.stringify(await encryptWithKey(key, { data, sha }));
  if (!dirty) return;
  try { localStorage.setItem(DRAFT, box); setState('草稿已存在這台裝置，尚未發布'); }
  catch { setState('照片太大，草稿無法暫存，請直接發布'); }
}
const setState = t => { stateEl.textContent = t; };
let pv; const preview = () => { cancelAnimationFrame(pv); pv = requestAnimationFrame(() => frameReady && frame.contentWindow.preview.render(data)); };

function text(label, obj, prop, o = {}) {
  const el = h(o.area ? 'textarea' : 'input', { ...(o.area ? { rows: o.area } : { type: o.type || 'text' }), placeholder: o.ph, autocomplete: 'off' });
  el.value = obj[prop] ?? ''; el.addEventListener('input', () => { obj[prop] = el.value; o.after?.(el.value); changed(); });
  const f = field(label, el, o.hint); if (o.wide) f.classList.add('wide'); return f;
}
function check(label, get, set) {
  const c = h('input', { type: 'checkbox', onchange: () => { set(c.checked); changed(); } }); c.checked = get();
  return h('label', { class: 'check' }, c, label);
}

async function shrink(file, max, logo) {
  let img; try { img = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { throw new Error('這個檔案無法讀取，請改用 JPG 或 PNG 圖片。'); }
  const s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.width * s)); c.height = Math.max(1, Math.round(img.height * s)); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  if (logo) return c.toDataURL('image/png');
  const x = c.getContext('2d'); x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.85);
}
function picture(label, obj, prop, max, logo) {
  const box = h('div', { class: 'pic' + (logo ? ' logo' : ''), role: 'group', 'aria-label': label });
  const draw = () => box.replaceChildren(obj[prop] ? h('img', { src: obj[prop], alt: '' }) : h('div', { class: 'none' }, '沒有圖片'),
    h('label', { class: 'filebtn' }, obj[prop] ? `更換${label}` : `上傳${label}`, h('input', { type: 'file', accept: 'image/*', onchange: async e => {
      const f = e.target.files[0]; if (!f) return;
      try { obj[prop] = await shrink(f, max, logo); draw(); changed(); } catch (x) { toast(x.message); }
    } })), obj[prop] ? btn('移除', () => { const old = obj[prop]; obj[prop] = ''; draw(); changed(); toast(`已移除${label}`, '復原', () => { obj[prop] = old; draw(); changed(); }); }, 'danger') : '');
  draw(); return box;
}

// 可新增、刪除、排序的清單
function list(arr, noun, blank, body, title) {
  const box = h('div', { class: 'in', style: 'display:grid;gap:12px' });
  const move = (i, n) => { const [x] = arr.splice(i, 1); arr.splice(i + n, 0, x); draw(); changed(); box.querySelectorAll('.entry')[i + n].querySelector(n < 0 ? '.up' : '.down').focus(); };
  const draw = () => box.replaceChildren(...arr.map((it, i) => {
    const name = h('b', {}, title(it) || `${noun} ${i + 1}`);
    const e = h('div', { class: 'entry', role: 'group', 'aria-label': `${noun} ${i + 1}` }, h('div', { class: 'tools' }, name,
      btn('上移', () => move(i, -1), 'up', { disabled: i === 0 }), btn('下移', () => move(i, 1), 'down', { disabled: i === arr.length - 1 }),
      btn('刪除', () => { arr.splice(i, 1); draw(); changed(); toast(`已刪除${noun}`, '復原', () => { arr.splice(i, 0, it); draw(); changed(); }); }, 'danger')), body(it));
    e.addEventListener('input', () => { name.textContent = title(it) || `${noun} ${i + 1}`; }); return e;
  }), btn(`＋ 新增${noun}`, () => { arr.push(blank()); draw(); changed(); [...box.querySelectorAll('.entry')].at(-1).querySelector('input,textarea').focus(); }));
  draw(); return box;
}
const pairs = (arr, more) => list(arr, '項目', () => ({ label: '', value: '' }), r => h('div', { style: 'display:grid;gap:8px' }, h('div', { class: 'row' }, text('名稱', r, 'label'), text('內容', r, 'value')),
  more ? check('收在「更多」裡面', () => !!r.more, v => { r.more = v; }) : null), r => r.label);

const panel = (title, body, open) => h('details', { class: 'panel', name: 'panel', open }, h('summary', {}, title), h('div', { class: 'in' }, body));
const heading = id => text('這一區的標題', data.titles, id);

// 電視台配色：選一家，或自己改兩個顏色
function palette() {
  const box = h('fieldset', { class: 'palette', hidden: data.theme !== 'station' }), pick = p => { data.palette = p; changed(); };
  const color = (label, k) => { const i = h('input', { type: 'color', value: paletteOf(data)[k], oninput: () => { const { main, accent } = paletteOf(data); pick({ id: 'custom', main, accent, [k]: i.value }); box.querySelectorAll('[type=radio]').forEach(r => { r.checked = false; }); } }); i.dataset.k = k; return h('label', { class: 'color' }, i, label); };
  box.append(h('legend', {}, '選擇電視台顏色'), h('div', { class: 'stations' }, PALETTES.map(p => {
    const r = h('input', { type: 'radio', name: 'palette', value: p.id, onchange: () => { pick({ ...p }); box.querySelectorAll('[type=color]').forEach(c => { c.value = p[c.dataset.k]; }); } });
    r.checked = paletteOf(data).id === p.id; return h('label', { class: 'station' }, r, h('i', { style: `background:linear-gradient(90deg,${p.main} 60%,${p.accent} 0)` }), p.name);
  })), h('p', { class: 'hint' }, '也可以自己調整顏色：'), h('div', { class: 'tools' }, color('主色', 'main'), color('強調色', 'accent')));
  return box;
}

function editor() {
  const grid = (...k) => h('div', { class: 'grid' }, k);
  return h('div', { class: 'edit' },
    panel('版面設計', h('fieldset', { class: 'themes', 'aria-label': '選擇版面' }, THEMES.map(t => { const r = h('input', { type: 'radio', name: 'theme', value: t.id, onchange: () => { data.theme = t.id; document.querySelector('.palette').hidden = t.id !== 'station'; changed(); } }); r.checked = data.theme === t.id; const card = h('label', { class: 'theme' }, h('img', { src: `themes/${t.id}.webp`, alt: '', loading: 'lazy' }), h('span', {}, t.name, h('small', {}, t.desc)), r); return t.id === 'station' ? [card, palette()] : card; }).flat()), true),
    panel('姓名、照片與聯絡方式', [text('姓名', data, 'name'), text('姓名下方的介紹', data, 'headline', { area: 3, hint: '每一行會分開顯示。' }),
      h('p', {}, h('b', {}, '大頭照')), picture('大頭照', data, 'avatar', 1000), h('p', {}, h('b', {}, '封面照'), h('span', { class: 'hint' }, '　選填，適合放橫式採訪照')), picture('封面照', data, 'cover', 1600),
      text('電話', data.contact, 'phone', { type: 'tel' }), check('在履歷上顯示電話', () => data.contact.showPhone, v => { data.contact.showPhone = v; }),
      text('Email', data.contact, 'email', { type: 'email' }), check('在履歷上顯示 Email', () => data.contact.showEmail, v => { data.contact.showEmail = v; })]),
    panel('基本資料', [heading('basics'), pairs(data.basics, true)]),
    panel('學歷', [heading('education'), list(data.education, '學歷', () => ({ school: '', dept: '', degree: '', start: '', end: '' }), e => grid(text('學校', e, 'school', { wide: true }), text('科系', e, 'dept'), text('學位', e, 'degree'), text('開始', e, 'start', { ph: '2015/9' }), text('結束', e, 'end', { ph: '2019/6' })), e => e.school)]),
    panel('工作經驗', [heading('experience'), text('總年資', data, 'totalYears'), list(data.experience, '經歷', () => ({ title: '', company: '', industry: '', category: '', location: '', start: '', end: '', duration: '', desc: '', logo: '' }),
      j => grid(text('職稱', j, 'title'), text('公司', j, 'company'), text('開始', j, 'start', { ph: '2022/6' }), text('結束', j, 'end', { ph: '仍在職' }), text('任職多久', j, 'duration', { ph: '2年2個月' }), text('地點', j, 'location'), text('產業與規模', j, 'industry'), text('職務類別', j, 'category'), text('工作內容', j, 'desc', { area: 4, wide: true }), h('div', { class: 'wide' }, picture('公司標誌', j, 'logo', 300, true))), j => [j.title, j.company].filter(Boolean).join('｜'))]),
    panel('求職條件', [heading('conditions'), pairs(data.conditions)]),
    panel('語言能力', [heading('languages'), list(data.languages, '語言', () => ({ name: '', detail: '' }), l => grid(text('語言', l, 'name'), text('程度', l, 'detail')), l => l.name)]),
    panel('附件與影片', [heading('attachments'), list(data.attachments, '附件', () => ({ title: '', url: '', note: '' }), a => {
      const st = h('p', { class: 'hint', role: 'status' }), say = u => { st.textContent = !u.trim() ? '貼上網址後會顯示在履歷上。' : youtubeId(u) ? '已辨識為 YouTube 影片，可在履歷上直接播放。' : safeUrl(u) ? '會以連結顯示。' : '網址格式不正確，不會顯示在履歷上。'; }; say(a.url);
      return h('div', { style: 'display:grid;gap:12px' }, text('YouTube 或其他網址', a, 'url', { type: 'url', after: say, ph: 'https://youtu.be/…' }), st, text('標題', a, 'title'), text('補充說明', a, 'note'));
    }, a => a.title)]),
    panel('自傳', [heading('bio'), text('內容', data, 'bio', { area: 18, hint: '段落之間空一行。' })]),
    panel('區塊順序與顯示', [h('p', { class: 'hint' }, '有側欄的版面會在各自的欄位內依這個順序排列。有些版面會固定把重點放最前面：雜誌專訪和求職信是自傳，生涯軌道是工作經驗，影音作品集是附件。'), order()]));
}
function order() {
  data.order = [...data.order.filter(s => SECTIONS.includes(s)), ...SECTIONS.filter(s => !data.order.includes(s))];
  const box = h('div', { style: 'display:grid;gap:8px' });
  const draw = () => box.replaceChildren(...data.order.map((id, i) => {
    const go = n => { data.order.splice(i, 1); data.order.splice(i + n, 0, id); draw(); changed(); };
    return h('div', { class: 'tools' }, h('b', {}, check(data.titles[id] || id, () => !data.hidden.includes(id), v => { data.hidden = data.hidden.filter(x => x !== id); if (!v) data.hidden.push(id); })),
      btn('上移', () => go(-1), '', { disabled: !i, 'aria-label': `${data.titles[id]}上移` }), btn('下移', () => go(1), '', { disabled: i === data.order.length - 1, 'aria-label': `${data.titles[id]}下移` }));
  }));
  draw(); return box;
}

/* ---------- 工作區 ---------- */
let size = 1280;
function workspace() {
  stateEl = h('p', { class: 'state', role: 'status' });
  frame = h('iframe', { src: 'index.html?preview', title: '履歷預覽' }); frameReady = false;
  frame.addEventListener('load', async () => { while (!frame.contentWindow.preview) await new Promise(r => setTimeout(r, 30)); frameReady = true; preview(); });
  const stage = h('div', { class: 'stage' }, frame);
  const fit = () => { const w = stage.clientWidth, H = stage.clientHeight; if (!w || !H) return; const s = Math.min(1, w / size); Object.assign(frame.style, { width: size + 'px', height: H / s + 'px', transform: `scale(${s})`, marginLeft: -size * s / 2 + 'px' }); };
  new ResizeObserver(fit).observe(stage);
  const sizes = h('div', { class: 'sizes', role: 'group', 'aria-label': '預覽尺寸' }, [['電腦', 1280], ['平板', 768], ['手機', 390]].map(([n, w]) => btn(n, e => { size = w; sizes.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === e.target)); fit(); }, '', { 'aria-pressed': String(w === size) })));
  const work = h('div', { class: 'work' }, editor(), h('div', { class: 'view' }, sizes, stage));
  const tabs = h('div', { class: 'tabs' }, ['編輯', '預覽'].map((n, i) => btn(n, () => { work.classList.toggle('showing', !!i); [...tabs.children].forEach((b, j) => b.setAttribute('aria-pressed', i === j)); }, '', { 'aria-pressed': String(!i) })));
  const pub = btn('發布', () => publish(pub), 'primary');
  app.replaceChildren(h('header', { class: 'bar' }, h('h1', {}, '編輯後台'), stateEl, btn('捨棄草稿', discard), btn('設定', settings), btn('複製專屬連結', copyLink), btn('轉出 PDF', pdf), pub, tabs), work);
  setState(dirty ? '已載入上次未發布的草稿' : '內容與網站相同');
}

async function pdf() {
  if (!frameReady) return toast('預覽還在載入，請稍等一下。');
  const w = frame.contentWindow; w.preview.render(data); await w.preview.ready();
  const old = document.title; document.title = w.document.title = `${data.name || '履歷'}_履歷`;
  w.addEventListener('afterprint', () => { document.title = old; }, { once: true });
  toast('在列印視窗的「目的地」選「另存為 PDF」。'); w.focus(); w.print();
}

const shareLink = () => new URL('./', location.href).href.replace(/[?#].*/, '') + '#k=' + key;
async function copyLink() {
  try { await navigator.clipboard.writeText(shareLink()); toast('已複製專屬連結。有這個連結的人都能看履歷。'); }
  catch { const i = h('input', { type: 'text', readonly: true, 'aria-label': '專屬連結' }); i.value = shareLink(); await dialog('專屬連結', h('div', { class: 'link' }, i), [['關閉', '', '']]); }
}

async function discard() {
  if (!dirty) return toast('目前沒有未發布的修改。');
  if (await dialog('捨棄未發布的修改？', h('p', {}, '會回到網站上目前的內容，這個動作無法復原。'), [['取消', '', ''], ['捨棄修改', 'y', 'danger']]) !== 'y') return;
  clearTimeout(saveTimer); localStorage.removeItem(DRAFT);
  try { await openData(); workspace(); } catch (x) { toast(x.message); }
}

async function settings() {
  const tk = h('input', { type: 'password', autocomplete: 'off', spellcheck: 'false' });
  const v = await dialog('GitHub 通行碼', h('div', { style: 'display:grid;gap:14px' }, h('p', {}, token ? '這台裝置已經有通行碼。要更換時貼上新的。' : '貼上通行碼後才能發布到網站。'), field('新的通行碼', tk, '會用你的後台密碼加密，只存在這台裝置。'), tokenHelp()), [['取消', '', ''], ['儲存', 'y', 'primary']]);
  const t = tk.value.trim(); if (v !== 'y' || !t) return false;
  try { const s = await (await gh(`${api}?ref=${REPO.branch}`, {}, undefined, t)).json(); token = t; sha ??= s.sha; }
  catch (x) { toast(x.message); return false; }
  localStorage.setItem(VAULT, JSON.stringify(await encryptWithPassword(password, { key, token }))); toast('通行碼已儲存。'); return true;
}

async function publish(b) {
  if (!token && !await settings()) return;
  b.disabled = true; setState('發布中…');
  const snap = JSON.stringify(data);
  try {
    const now = await remoteSha();
    if (sha && now !== sha && await dialog('網站上有更新的版本', h('p', {}, '履歷可能在別的裝置改過。繼續發布會用這裡的內容蓋過去。'), [['取消', '', ''], ['用這裡的內容覆蓋', 'y', 'danger']]) !== 'y') { setState('尚未發布'); return; }
    const body = toB64(new TextEncoder().encode(JSON.stringify(await encryptWithKey(key, data))));
    const r = await (await gh(api, { method: 'PUT', body: JSON.stringify({ message: 'Update content', content: body, sha: now, branch: REPO.branch }) })).json();
    sha = r.content.sha;
    if (JSON.stringify(data) === snap) { clearTimeout(saveTimer); dirty = false; localStorage.removeItem(DRAFT); setState('已發布，網站約 1 分鐘後更新'); } else changed();
    toast('已發布，網站約 1 分鐘後更新。');
  } catch (x) { setState('發布失敗，修改仍保留在這台裝置'); toast(x.message === 'conflict' ? '網站剛好有其他更新，請再按一次發布。' : x.message); }
  finally { b.disabled = false; }
}
addEventListener('beforeunload', e => { if (dirty && !localStorage.getItem(DRAFT)) e.preventDefault(); });

const urlKey = location.hash.match(/k=([\w-]{43})/)?.[1];
localStorage.getItem(VAULT) ? login() : setup(urlKey);
