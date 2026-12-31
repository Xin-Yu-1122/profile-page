const SIDE = ['basics', 'education', 'languages', 'conditions'];
// layout：single = 由上往下一欄；split = 分成主欄與側欄（side 列出放側欄的區塊）
// first：不管區塊順序，這些區塊固定排最前面
export const THEMES = [
  { id: 'classic', name: '104 原版', desc: '白色卡片，和 104 頁面相同的排列', layout: 'single', fonts: ['sans'] },
  { id: 'folio', name: '雙頁對開', desc: '左頁照片固定，右頁捲動閱讀', layout: 'single', fonts: ['sans'] },
  { id: 'magazine', name: '雜誌專訪', desc: '大幅人像與襯線大標', layout: 'split', side: SIDE, first: ['bio'], fonts: ['serif', 'sans'] },
  { id: 'track', name: '生涯軌道', desc: '工作經歷沿著一條路線由上往下', layout: 'single', first: ['experience'], fonts: ['sans'] },
  { id: 'navy', name: '深藍側欄', desc: '左側深色欄位，最像正式履歷', layout: 'split', side: SIDE, fonts: ['sans'] },
  { id: 'broadcast', name: '新聞播報', desc: '電視新聞字卡風格', layout: 'split', side: SIDE, fonts: ['sans'] },
  { id: 'station', css: 'broadcast', name: '電視台配色', desc: '新聞播報版面，可換各家電視台的顏色', layout: 'split', side: SIDE, fonts: ['sans'] },
  { id: 'timeline', name: '時間軸', desc: '日期在左、經歷在右，順著線往下讀', layout: 'single', fonts: ['sans'] },
  { id: 'bento', name: '方塊拼貼', desc: '大小不一的圓角方塊', layout: 'single', fonts: ['sans'] },
  { id: 'letter', name: '求職信', desc: '以自傳為信，資料當附頁', layout: 'single', first: ['bio'], fonts: ['serif', 'sans'] },
  { id: 'reel', name: '影音作品集', desc: '影片放在最前面，放到最大', layout: 'single', first: ['attachments'], fonts: ['sans'] },
  { id: 'night', name: '深夜編輯台', desc: '深色畫面，列印自動轉白底', layout: 'split', side: SIDE, fonts: ['sans'] },
  { id: 'vertical', name: '直書留白', desc: '直式中文標題，安靜的版面', layout: 'single', fonts: ['serif'] },
];
// 電視台配色：main 是主色，accent 是姓名底色與標題左側色條。取自各台標誌
export const PALETTES = [
  { id: 'tvbs', name: 'TVBS', main: '#0c3c9c', accent: '#e46c24' },
  { id: 'setn', name: '三立', main: '#0c549c', accent: '#cc3c3c' },
  { id: 'ftv', name: '民視', main: '#184898', accent: '#e80818' },
  { id: 'ebc', name: '東森', main: '#1c1c1c', accent: '#fce40c' },
  { id: 'cti', name: '中天', main: '#0c6cb4', accent: '#e42424' },
  { id: 'era', name: '年代', main: '#9c0c0c', accent: '#6e6864' },
  { id: 'next', name: '壹電視', main: '#0c3c84', accent: '#fc9c0c' },
  { id: 'ttv', name: '台視', main: '#0c24b4', accent: '#fc0c0c' },
  { id: 'ctv', name: '中視', main: '#2454b4', accent: '#fc5424' },
  { id: 'cts', name: '華視', main: '#24549c', accent: '#54ac54' },
  { id: 'pts', name: '公視', main: '#0c6cfc', accent: '#fc0c0c' },
  { id: 'ustv', name: '非凡', main: '#e42424', accent: '#1c1c1c' },
  { id: 'global', name: '寰宇', main: '#840c0c', accent: '#cc0c0c' },
  { id: 'mnews', name: '鏡新聞', main: '#0c3c6c', accent: '#1858a8' },
];
const HEX = /^#[0-9a-f]{6}$/i;
export const paletteOf = d => { const p = d.palette; return p && HEX.test(p.main) && HEX.test(p.accent) ? p : PALETTES[0]; };
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const lum = c => rgb(c).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
// 不管選什麼顏色，字都要看得清楚：底色太亮就改深色字，日期太淡就加深
export function paletteVars({ main, accent }) {
  const on = (c, min) => contrast(c, '#ffffff') >= min ? '#ffffff' : '#111111';
  let text = main;
  while (contrast(text, '#ffffff') < 4.5) text = '#' + rgb(text).map(v => Math.floor(v * .92).toString(16).padStart(2, '0')).join('');
  return { '--main': main, '--accent': accent, '--on-main': on(main, 4.5), '--on-accent': on(accent, 3), '--main-text': text };
}
export const themeById = id => THEMES.find(t => t.id === id) || THEMES[0];

const FAMILIES = {
  sans: 'family=Noto+Sans+TC:wght@400;500;700;900',
  serif: 'family=Noto+Serif+TC:wght@400;600;900',
};
export function loadFonts(theme) {
  const href = 'https://fonts.googleapis.com/css2?' + theme.fonts.map(f => FAMILIES[f]).join('&') + '&display=swap';
  if (document.querySelector(`link[href="${href}"]`)) return;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; document.head.append(l);
}
export const SECTIONS = ['basics', 'education', 'experience', 'conditions', 'languages', 'attachments', 'bio'];
