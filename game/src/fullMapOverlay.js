// fullMapOverlay.js — the M / Tab valley map: biomes, road network, route, legend.
import { drawMapBase } from './minimapHud.js';
import { LANDMARKS } from './worldLayout.js';
import { questLabel } from './questDeliveries.js';

export function drawFullMap(ctx, state, W, H) {
  ctx.fillStyle = 'rgba(16,18,26,0.72)'; ctx.fillRect(0, 0, W, H);
  const mw = 880, mh = 575, mx = 56, my = 78;
  // parchment frame
  ctx.fillStyle = '#efe3c8';
  ctx.beginPath(); ctx.roundRect(mx - 16, my - 46, mw + 32, mh + 92, 20); ctx.fill();
  ctx.strokeStyle = '#8a6a48'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#4a3420'; ctx.textAlign = 'left';
  ctx.font = '800 30px Georgia, serif';
  ctx.fillText('EMBERVALE — Valley Map', mx, my - 14);
  ctx.font = '600 15px system-ui, sans-serif'; ctx.fillStyle = '#7a5a36';
  ctx.fillText('Roads are fast; shortcuts are scenic.', mx + 452, my - 14);
  drawMapBase(ctx, mx, my, mw, mh, {
    route: state.routePoints, objective: state.objective, player: state.player,
    found: state.journal.found, labels: true, big: true, radius: 12,
  });
  // compass
  ctx.save(); ctx.translate(mx + mw - 42, my + 46);
  ctx.fillStyle = 'rgba(24,20,16,0.66)'; ctx.beginPath(); ctx.arc(0, 0, 30, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ffb454';
  ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(7, 4); ctx.lineTo(0, 0); ctx.lineTo(-7, 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff6e6'; ctx.font = '800 15px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('N', 0, 24);
  ctx.restore();
  // scale bar
  ctx.fillStyle = '#4a3420'; ctx.font = '600 13px system-ui, sans-serif'; ctx.textAlign = 'left';
  const kmPx = mw / 5.2;
  ctx.fillRect(mx, my + mh + 18, kmPx, 6);
  ctx.fillStyle = '#efe3c8'; ctx.fillRect(mx + kmPx / 2, my + mh + 18, kmPx / 2, 6);
  ctx.strokeStyle = '#4a3420'; ctx.lineWidth = 1.6; ctx.strokeRect(mx, my + mh + 18, kmPx, 6);
  ctx.fillStyle = '#4a3420'; ctx.fillText('0        0.5        1 km', mx, my + mh + 40);
  // legend column
  const lx = mx + mw + 44, lw = W - lx - 36;
  ctx.fillStyle = 'rgba(24,20,16,0.78)';
  ctx.beginPath(); ctx.roundRect(lx, my - 46, lw, mh + 92, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,140,0.4)'; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffb454'; ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillText('LEGEND', lx + 20, my - 14);
  const rows = [
    ['#ff7a3c', '┄', 'Your dotted route'],
    ['#ffb454', '★', 'Current objective'],
    ['#ffffff', '➤', 'You (courier)'],
    ['#f0dcb2', '━', 'Road — scooter bonus'],
    ['#3d9dc2', '≈', 'River / lake / sea'],
    ['#e6eef6', '▲', 'Snowy ridge'],
    ['#e3b959', '▦', 'Wheat fields'],
    ['#e0aa70', '▤', 'Amber quarry'],
  ];
  let ry = my + 22;
  ctx.font = '600 15.5px system-ui, sans-serif';
  for (const [col, glyph, text] of rows) {
    ctx.fillStyle = col; ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillText(glyph, lx + 20, ry);
    ctx.fillStyle = '#fff6e6'; ctx.font = '600 15.5px system-ui, sans-serif';
    ctx.fillText(text, lx + 52, ry);
    ry += 30;
  }
  ctx.fillStyle = '#ffb454'; ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillText(`LANDMARKS ${state.journal.found.size}/6`, lx + 20, ry + 12);
  ry += 42;
  ctx.font = '600 15px system-ui, sans-serif';
  for (const lm of LANDMARKS) {
    const found = state.journal.found.has(lm.id);
    ctx.fillStyle = found ? lm.hue : 'rgba(255,246,230,0.45)';
    ctx.beginPath(); ctx.arc(lx + 28, ry - 5, 9, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#2b2118'; ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(found ? lm.icon : '?', lx + 28, ry - 1);
    ctx.textAlign = 'left';
    ctx.fillStyle = found ? '#fff6e6' : 'rgba(255,246,230,0.55)';
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText(found ? `${lm.name} ✓` : 'Undiscovered…', lx + 48, ry);
    ry += 27;
  }
  ctx.fillStyle = '#ffb454'; ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText('CURRENT TASK', lx + 20, ry + 14);
  ctx.fillStyle = '#fff6e6'; ctx.font = '600 15px Georgia, serif';
  const words = questLabel(state.quest).split(' ');
  let line = '', ly = ry + 38;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > lw - 40 && line) { ctx.fillText(line, lx + 20, ly); ly += 20; line = word; }
    else line = line ? `${line} ${word}` : word;
  }
  ctx.fillText(line, lx + 20, ly);
  ctx.fillStyle = 'rgba(255,246,230,0.7)'; ctx.font = '600 13.5px system-ui, sans-serif';
  ctx.fillText('M / Tab / Esc — close map', lx + 20, my + mh + 32);
}
