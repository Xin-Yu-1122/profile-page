import { render, h, beforePrint, afterPrint, readyToPrint } from './render.js';
import { decryptWithKey } from './crypto.js';
import { DATA_PATH } from './config.js';

const root = document.getElementById('app');
const message = (title, text) => root.replaceChildren(h('div', { class: 'notice' }, h('h1', {}, title), h('p', {}, text)));
addEventListener('beforeprint', beforePrint);
addEventListener('afterprint', afterPrint);

if (new URLSearchParams(location.search).has('preview')) {
  // 後台的預覽畫面：由同網站的後台直接呼叫
  window.preview = { render: d => { render(root, d); document.title = d.name; }, ready: readyToPrint };
  dispatchEvent(new Event('preview-ready'));
} else start();
addEventListener('hashchange', () => { if (location.hash) start(); });

async function start() {
  const key = new URLSearchParams(location.hash.slice(1)).get('k');
  if (!key) return message('需要專屬連結', '這個頁面只提供給收到完整連結的人。請向提供者索取連結。');
  let box;
  try {
    const r = await fetch(`${DATA_PATH}?t=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) throw 0; box = await r.json();
  } catch { return message('暫時無法載入', '請檢查網路連線後重新整理頁面。'); }
  try { const d = await decryptWithKey(key, box); render(root, d); document.title = d.name; }
  catch { message('連結不完整', '請確認網址完整複製，包含 # 後面的文字。'); }
}
