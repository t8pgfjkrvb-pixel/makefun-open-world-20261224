// discoveryJournal.js — landmark discovery, ember shards, toast queue (pure logic).
import { LANDMARKS, dist } from './worldLayout.js';

export const DISCOVERY_RADIUS = 330;
export function createJournal() {
  return { found: new Set(), shards: 0, toasts: [] };
}
// Returns newly discovered landmark objects (usually 0 or 1).
export function checkDiscovery(journal, x, y) {
  const fresh = [];
  for (const lm of LANDMARKS) {
    if (!journal.found.has(lm.id) && dist(x, y, lm.x, lm.y) <= DISCOVERY_RADIUS) {
      journal.found.add(lm.id); fresh.push(lm);
      journal.toasts.push({ title: `✦ Discovered: ${lm.name}`, body: lm.blurb, hue: lm.hue, t: 0, life: 4.2 });
    }
  }
  return fresh;
}
export function collectShards(journal, shards, x, y, radius = 46) {
  let got = 0;
  for (const s of shards) {
    if (!s.taken && dist(x, y, s.x, s.y) <= radius) {
      s.taken = true; journal.shards += 1; got += 1;
      journal.toasts.push({ title: `◆ Ember shard ${journal.shards}/20`, body: 'Warm to the touch. The valley keeps its sparks.', hue: '#ffb454', t: 0, life: 2.6 });
    }
  }
  return got;
}
export function pushToast(journal, title, body, hue = '#ffd166', life = 3.6) {
  journal.toasts.push({ title, body, hue, t: 0, life });
  if (journal.toasts.length > 3) journal.toasts.shift();
}
export function stepToasts(journal, dt) {
  for (const t of journal.toasts) t.t += dt;
  journal.toasts = journal.toasts.filter((t) => t.t < t.life);
}
export function drawToasts(ctx, journal, w) {
  let y = 86;
  for (const toast of journal.toasts) {
    const fade = Math.min(1, toast.t * 4, (toast.life - toast.t) * 2);
    ctx.save(); ctx.globalAlpha = Math.max(0, fade);
    const tw = 430, tx = w / 2 - tw / 2;
    ctx.fillStyle = 'rgba(24,20,16,0.82)';
    ctx.beginPath(); ctx.roundRect(tx, y, tw, 58, 12); ctx.fill();
    ctx.fillStyle = toast.hue; ctx.fillRect(tx, y + 8, 5, 42);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff6e6'; ctx.font = '700 19px Georgia, serif';
    ctx.fillText(toast.title, w / 2, y + 25);
    ctx.fillStyle = 'rgba(255,246,230,0.82)'; ctx.font = '13.5px system-ui, sans-serif';
    ctx.fillText(toast.body, w / 2, y + 45);
    ctx.restore(); y += 68;
  }
}
export function drawShard(ctx, s, time) {
  const pulse = 1 + Math.sin(time * 3.4 + s.id) * 0.16;
  ctx.save(); ctx.translate(s.x, s.y - 14 + Math.sin(time * 2.2 + s.id * 1.7) * 3);
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
  g.addColorStop(0, 'rgba(255,170,70,0.55)'); g.addColorStop(1, 'rgba(255,170,70,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 30, 0, 6.29); ctx.fill();
  ctx.scale(pulse, pulse); ctx.rotate(Math.sin(time * 1.6 + s.id) * 0.25);
  ctx.fillStyle = '#ff9a3c';
  ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(8, 0); ctx.lineTo(0, 13); ctx.lineTo(-8, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(8, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
  ctx.restore();
}
