/** The UPI QR (P01 "or scan from another phone"), drawn as one SVG path from the QR module grid. */
import qrcode from 'qrcode-generator';

import { svg } from './dom';

export function qrSvg(text: string, label: string, size = 168): SVGElement {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  const margin = 2;
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + margin} ${r + margin}h1v1h-1z`;
  const view = n + margin * 2;
  return svg(
    'svg',
    { role: 'img', 'aria-label': label, width: size, height: size, viewBox: `0 0 ${view} ${view}`, 'shape-rendering': 'crispEdges', class: 'qr' },
    svg('rect', { width: view, height: view, fill: '#FFFFFF' }),
    svg('path', { d, fill: '#14172E' }),
  );
}
