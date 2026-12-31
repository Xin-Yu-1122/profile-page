import qrcode from './qrcode-lib.js';
export function qrSvg(text) {
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount(), ns = 'http://www.w3.org/2000/svg';
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + 2} ${r + 2}h1v1h-1z`;
  const svg = document.createElementNS(ns, 'svg'), bg = document.createElementNS(ns, 'rect'), p = document.createElementNS(ns, 'path');
  svg.setAttribute('viewBox', `0 0 ${n + 4} ${n + 4}`); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('shape-rendering', 'crispEdges');
  bg.setAttribute('width', n + 4); bg.setAttribute('height', n + 4); bg.setAttribute('fill', '#fff');
  p.setAttribute('d', d); p.setAttribute('fill', '#000'); svg.append(bg, p);
  return svg;
}
