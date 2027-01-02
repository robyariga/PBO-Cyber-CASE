import { W, H } from './navigation.js?v=office5';

// Pertahankan rasio tampilan kantor. Posisi pemain diukur dari telapak kaki.
export function frame(x, y, width, height, overview = false) {
  const ratio = 1.51;
  const scene = overview
    ? Math.min(width, height * ratio)
    : Math.max(width * 1.14, Math.min(height * 1.92, width * 2.62));
  const tall = scene / ratio;
  const focus = (position, size, view, anchor) =>
    size <= view
      ? (view - size) / 2
      : Math.max(view - size, Math.min(0, view * anchor - position * size));
  return {
    width: scene,
    height: tall,
    left: focus(x / W, scene, width, 0.5),
    top: focus(y / H, tall, height, width > height ? 0.695 : 0.58),
  };
}

export function follow(view, player) {
  const scene = view.querySelector('.canvas-wrap');
  let overview = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let width, height;

  function move(resize = false) {
    if (!width || !height) return;
    const pos = frame(player.x, player.y, width, height, overview);
    if (resize) {
      scene.style.width = `${pos.width}px`;
      scene.style.height = `${pos.height}px`;
    }
    scene.style.transform = `translate3d(${pos.left}px, ${pos.top}px, 0)`;
  }

  const observer = new ResizeObserver(([entry]) => {
    ({ width, height } = entry.contentRect);
    move(true);
  });
  observer.observe(view);
  // Sembunyikan label terpotong tanpa membaca ukuran tiap objek saat berjalan.
  const labels = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        entry.target.classList.toggle('cropped', entry.intersectionRatio < 0.99);
    },
    { root: view, threshold: 0.99 }
  );
  for (const pin of scene.querySelectorAll('.map-pin')) labels.observe(pin);
  return {
    move,
    get overview() {
      return overview;
    },
    toggle() {
      overview = !overview;
      move(true);
    },
  };
}
