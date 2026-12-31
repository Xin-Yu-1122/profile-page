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
  { id: 'timeline', name: '時間軸', desc: '日期在左、經歷在右，順著線往下讀', layout: 'single', fonts: ['sans'] },
  { id: 'bento', name: '方塊拼貼', desc: '大小不一的圓角方塊', layout: 'single', fonts: ['sans'] },
  { id: 'letter', name: '求職信', desc: '以自傳為信，資料當附頁', layout: 'single', first: ['bio'], fonts: ['serif', 'sans'] },
  { id: 'reel', name: '影音作品集', desc: '影片放在最前面，放到最大', layout: 'single', first: ['attachments'], fonts: ['sans'] },
  { id: 'night', name: '深夜編輯台', desc: '深色畫面，列印自動轉白底', layout: 'split', side: SIDE, fonts: ['sans'] },
  { id: 'vertical', name: '直書留白', desc: '直式中文標題，安靜的版面', layout: 'single', fonts: ['serif'] },
];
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
