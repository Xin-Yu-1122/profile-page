const SIDE = ['basics', 'education', 'languages', 'conditions'];
// layout：single = 由上往下一欄；split = 分成主欄與側欄（side 列出放側欄的區塊）
// first：不管區塊順序，這些區塊固定排最前面
export const THEMES = [
  { id: 'classic', name: '104 原版', desc: '白色卡片，和 104 頁面相同的排列', layout: 'single', fonts: ['sans'] },
  { id: 'gazette', name: '報紙頭版', desc: '報頭、雙線與分欄內文', layout: 'split', side: SIDE, first: ['bio'], fonts: ['serif'] },
  { id: 'magazine', name: '雜誌專訪', desc: '大幅人像與襯線大標', layout: 'split', side: SIDE, first: ['bio'], fonts: ['serif', 'sans'] },
  { id: 'swiss', name: '瑞士格線', desc: '左標題右內容，紅黑白', layout: 'single', fonts: ['sans'] },
  { id: 'navy', name: '深藍側欄', desc: '左側深色欄位，最像正式履歷', layout: 'split', side: SIDE, fonts: ['sans'] },
  { id: 'broadcast', name: '新聞播報', desc: '電視新聞字卡風格', layout: 'split', side: SIDE, fonts: ['sans'] },
  { id: 'timeline', name: '時間軸', desc: '經歷左右交錯排在中線兩側', layout: 'single', fonts: ['sans'] },
  { id: 'bento', name: '方塊拼貼', desc: '大小不一的圓角方塊', layout: 'single', fonts: ['sans'] },
  { id: 'casefile', name: '採訪檔案夾', desc: '牛皮紙卷宗與手寫感字體', layout: 'single', fonts: ['kai'] },
  { id: 'pop', name: '粗框撞色', desc: '黑框、黃底，活潑搶眼', layout: 'split', side: SIDE, fonts: ['sans'] },
  { id: 'night', name: '深夜編輯台', desc: '深色畫面，列印自動轉白底', layout: 'split', side: SIDE, fonts: ['sans'] },
  { id: 'vertical', name: '直書留白', desc: '直式中文標題，安靜的版面', layout: 'single', fonts: ['serif'] },
];
export const themeById = id => THEMES.find(t => t.id === id) || THEMES[0];

const FAMILIES = {
  sans: 'family=Noto+Sans+TC:wght@400;500;700;900',
  serif: 'family=Noto+Serif+TC:wght@400;600;900',
  kai: 'family=LXGW+WenKai+TC:wght@400;700',
};
export function loadFonts(theme) {
  const href = 'https://fonts.googleapis.com/css2?' + theme.fonts.map(f => FAMILIES[f]).join('&') + '&display=swap';
  if (document.querySelector(`link[href="${href}"]`)) return;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; document.head.append(l);
}
export const SECTIONS = ['basics', 'education', 'experience', 'conditions', 'languages', 'attachments', 'bio'];
