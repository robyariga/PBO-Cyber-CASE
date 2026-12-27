import { W, H } from './navigation.js?v=v2';

// Kamera hanya menggeser tampilan. Objek, label dan kotak klik tetap satu bidang.
export function frame(x, y, width, height, overview = false) {
  const ratio = 1.51;
  const wide = width / height > 1;
  const scene = overview
    ? Math.min(width, height * ratio)
    : Math.max(width * 1.115, Math.min(height * 1.69, width * 2.28));
  const tall = scene / ratio;
  const focus = (p, size, view, center) =>
    size <= view ? (view - size) / 2 : Math.max(view - size, Math.min(0, view * center - p * size));
  return {
    width: scene,
    height: tall,
    left: focus(x / W, scene, width, 0.5),
    top: focus(y / H, tall, height, wide ? 0.624 : 0.53),
  };
}
export function follow(office, player) {
  const scene = office.querySelector('.canvas-wrap');
  let overview = false,
    width,
    height;
  function move() {
    if (!width || !height) return;
    const pos = frame(player.x, player.y, width, height, overview);
    // Sembunyikan label yang berada di bawah bilah kontrol sampai pemain mendekat.
    const lift = scene.querySelector('.map-pin.lift');
    if (lift)
      lift.hidden = pos.top + (pos.height * parseFloat(lift.style.top)) / 100 - 30 > height - 72;
    scene.style.width = pos.width + 'px';
    scene.style.height = pos.height + 'px';
    scene.style.transform =
      'translate3d(' + Math.round(pos.left) + 'px,' + Math.round(pos.top) + 'px,0)';
  }
  const observer = new ResizeObserver(([entry]) => {
    ({ width, height } = entry.contentRect);
    move();
  });
  observer.observe(office);
  return {
    move,
    toggle() {
      overview = !overview;
      move();
      return overview;
    },
  };
}
