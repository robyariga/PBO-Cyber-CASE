// Pasang pengaman sebelum memuat game. Form ini hanya boleh dikirim lewat API.
const form = document.getElementById('authForm');
form.addEventListener('submit', (event) => event.preventDefault());

try {
  const game = await import('./main.js?v=05');
  await game.start();
} catch (error) {
  console.error('CyberCase gagal dimuat', error);
  document.getElementById('authError').textContent =
    'Game gagal dimuat. Periksa koneksi lalu muat ulang halaman.';
  document.getElementById('authSubmit').textContent = 'Game belum siap';
}
