import { obstacles } from './navigation.js?v=v2';
// Koordinat kaki dalam ruang 1152 × 880. Kotak klik memakai [x, y, lebar, tinggi].
// Zona interaksi memakai [kiri, kanan, atas, bawah]. Area ini harus menyentuh
// batas tempat pemain berhenti saat berjalan ke arah meja.
function npc(id) {
  const [left, , right, bottom] = obstacles[id];
  const x = (left + right) / 2,
    y = bottom - 6;
  return { x, y, box: [x - 18, y - 50, 36, 48], kind: 'npc' };
}
export const elevator = {
  id: 'lift',
  name: 'Lift',
  kind: 'lift',
  x: 568,
  y: 796,
  front: [508, 644, 772, 825],
  box: [498, 804, 140, 38],
  face: 0,
};
export const OBJECTS = [
  elevator,
  { id: 'board', name: 'Papan misi', x: 816, y: 304, box: [720, 100, 210, 165], kind: 'board' },
  { id: 'raka', name: 'Raka · Administrator sistem', ...npc('raka') },
  {
    id: 'logs',
    name: 'Terminal Log',
    x: 232,
    y: 464,
    front: [100, 372, 458, 508],
    box: [70, 295, 310, 155],
    kind: 'station',
    chairs: [
      [150, 215],
      [256, 320],
    ],
  },
  {
    id: 'files',
    name: 'Meja Berkas',
    x: 296,
    y: 784,
    front: [110, 404, 761, 818],
    box: [85, 571, 324, 183],
    chairs: [[204, 270]],
    kind: 'station',
  },
  { id: 'sari', name: 'Sari · Staf arsip', ...npc('sari') },
  {
    id: 'network',
    name: 'Terminal Jaringan',
    x: 768,
    y: 496,
    front: [606, 839, 462, 526],
    box: [590, 292, 250, 171],
    kind: 'station',
    chairs: [[670, 748]],
  },
  { id: 'naya', name: 'Naya · Analis jaringan', ...npc('naya') },
  {
    id: 'report',
    name: 'Meja keputusan',
    x: 552,
    y: 336,
    front: [493, 647, 320, 353],
    box: [455, 170, 230, 145],
    kind: 'report',
  },
];
export const INTERACTION_RADIUS = 76;
export const NETWORK_TOP = obstacles.terminalJaringan[1],
  LOUNGE_TOP = obstacles.mejaBundar[1];
function chairDepth(o, x) {
  return o.chairs?.some(([left, right]) => x >= left && x <= right) ? 24 : 0;
}
export function marker(o) {
  if (o.kind === 'lift') return { x: o.x, y: 793 };
  if (o.kind === 'npc') return { x: o.x, y: o.y - 114 };
  if (o.id === 'board') return { x: o.x, y: 128 };
  // Ujung panah menunjuk langsung ke bingkai monitor, jauh dari kursi meja lain.
  return { x: o.box[0] + o.box[2] / 2, y: o.box[1] - 12 };
}
// Ukur jarak kaki pemain ke tepi meja tanpa memperlebar penghalang di lorong kursi.
function deskDistance(o, p) {
  const [x, y, w, h] = o.box;
  return Math.hypot(
    Math.max(x - p.x, 0, p.x - x - w),
    Math.max(y - p.y, 0, p.y - y - h - chairDepth(o, p.x))
  );
}
export function interactionDistance(o, p) {
  if (o.front) {
    const [left, right, top, bottom] = o.front;
    if (p.x < left || p.x > right || p.y < top || p.y > bottom) return Infinity;
    return Math.min(65, Math.hypot(p.x - o.x, p.y - o.y) * 0.35);
  }
  const anchor = Math.hypot(p.x - o.x, p.y - o.y);
  // Pertahankan titik interaksi lama. Beri prioritas ke NPC di dekat meja.
  if (o.kind === 'npc') return anchor;
  const edge = deskDistance(o, p) + (o.chairs ? 16 : 32);
  return Math.min(anchor, edge);
}
export function hit(o, p, quest) {
  const [x, y, w, h] = o.box;
  if (o.kind === 'npc' && Math.abs(p.x - o.x) <= 23 && p.y >= o.y - 95 && p.y <= o.y + 6)
    return true;
  if (o.id === quest) {
    const badge = marker(o);
    if (Math.abs(p.x - badge.x) <= 18 && Math.abs(p.y - badge.y - 7) <= 18) return true;
    if (o.kind === 'npc' && Math.abs(p.x - o.x) <= 26 && p.y >= o.y - 96 && p.y <= o.y + 22)
      return true;
  }
  // Di atas dan di samping monitor ada potongan lantai yang terlihat.
  // Klik pada lantai itu harus menggerakkan pemain, bukan membuka komputer.
  if (o.id === 'logs' && p.y < 337) {
    return (
      (p.y >= 292 && p.x >= 145 && p.x <= 315) ||
      (p.y >= 308 && p.x >= 322 && p.x <= 383) ||
      (p.y >= 294 && p.x >= 95 && p.x < 145)
    );
  }
  if (o.id === 'network' && p.y < 315)
    return p.x >= 653 && p.x <= 820 && p.y >= 291 + (p.x - 653) * 0.13;
  if (o.id === 'network' && p.y > 315 && p.y < NETWORK_TOP && p.x < 650) return false;
  if (o.id === 'files' && p.y < 612)
    return (p.y >= 566 && p.x >= 138 && p.x <= 325) || (p.y >= 560 && p.x >= 339 && p.x <= 400);
  // Sertakan kaki kursi di bawah meja, sisakan lantai untuk berjalan.
  return (
    p.x > x - 8 && p.x < x + w + 8 && p.y > y - 8 && p.y < y + h + Math.max(8, chairDepth(o, p.x))
  );
}
