// Semua input punya jalur klik/ketuk. Drag hanya mempercepat, tidak wajib.
export function bindPuzzle(panel, { step }, submit, hint) {
  const body = panel.querySelector('.inside');
  let item,
    selected,
    checking = false,
    visited = [],
    compared = false;
  const clearHint = () => {
    panel.querySelector('#feedback').textContent = '';
  };
  const time = body.querySelector('#timebar'),
    slider = body.querySelector('#divider');
  if (time)
    time.oninput = () => {
      clearHint();
      body.querySelector('#minute').value = '02.' + time.value;
      const tracks = body.querySelector('.timeline');
      tracks.style.setProperty('--offset', (14 - time.valueAsNumber) * 9 + '%');
      tracks.classList.toggle('aligned', time.value === '14');
    };
  if (slider)
    slider.oninput = () => {
      clearHint();
      body.querySelector('#compare').style.setProperty('--reveal', slider.value + '%');
      if (slider.valueAsNumber >= 98) compared = true;
    };
  function select(el) {
    item?.classList.remove('selected');
    item = el;
    el.classList.add('selected');
  }
  function connect(slot) {
    if (!item) return hint('Pilih benda atau ujung kabel terlebih dahulu.');
    const from = item.dataset.item,
      to = slot.dataset.slot;
    if (step === 'paper') return submit('hide');
    if (step === 'sender')
      return to === 'R-17'
        ? submit(to)
        : hint('Pesan dikirim dari LAB-07. Cari perangkat itu pada dua sesi.');
    if (step === 'match')
      return to === '014-nara-3816'
        ? submit(to)
        : hint('Nomor, nama dan empat angka terakhir harus sama.');
    if (from !== to) {
      slot.animate([{ background: '#94364c' }, { background: 'transparent' }], 350);
      return hint('Ikon belum cocok. Kabel lain tetap terpasang.');
    }
    submit(from + '-' + to);
  }
  body.ondragstart = (e) => {
    const src = e.target.closest('[data-item]');
    if (src) {
      select(src);
      e.dataTransfer.setData('text/plain', src.dataset.item);
    }
  };
  body.ondragover = (e) => {
    if (item && e.target.closest('[data-slot]')) e.preventDefault();
  };
  body.ondrop = (e) => {
    e.preventDefault();
    const slot = e.target.closest('[data-slot]');
    if (slot && !panel.hasAttribute('aria-busy')) connect(slot);
  };
  body.onclick = async (e) => {
    const btn = e.target.closest('button');
    if (!btn || checking || panel.hasAttribute('aria-busy')) return;
    clearHint();
    if (btn.dataset.item) return select(btn);
    if (btn.dataset.slot) return connect(btn);
    const act = btn.dataset.act;
    if (!act) return;
    switch (step) {
      case 'beep':
        if (act !== 'backup')
          return hint(
            'Dua bunyi menandakan peringatan. Tadi hanya satu bunyi dan salinan berhasil dikunci.',
          );
        break;
      case 'timeline':
        if (time.value !== '14') return hint('Geser sampai jam di tengah menunjukkan 02.14.');
        if (act === 'denied')
          return hint('Raka • Setelah ditolak, ada kegiatan lain dari percobaan itu?');
        break;
      case 'diff':
        if (!compared) return hint('Geser sampai ujung kanan untuk melihat semua angka.');
        if (act !== 'account')
          return hint('Kolom itu tetap sama. Perhatikan empat angka terakhir.');
        break;
      case 'trace':
        if (act !== ['lab', 'server', 'bank'][visited.length])
          return hint('Ikuti garis dari kiri ke kanan.');
        visited.push(act);
        btn.disabled = true;
        btn.classList.add('selected');
        if (visited.length === 3) {
          const route = visited.join('-');
          visited = [];
          body.querySelectorAll('.node').forEach((n) => {
            n.disabled = false;
            n.classList.remove('selected');
          });
          return submit(route);
        }
        return;
      case 'outage':
        if (act !== '02.22') return hint('Cari saat berkas rusak, sebelum portal berhenti.');
        break;
      case 'isolate':
        if (act !== 'isolate') {
          selected?.classList.remove('selected');
          selected = btn;
          btn.classList.add('selected');
          return;
        }
        if (selected?.dataset.act !== 'old')
          return hint('Pilih server utama yang rusak. Biarkan pengganti tetap siaga.');
        return submit('old');
      case 'live':
        if (act !== 'cam-2') return hint('Kamera ini tertunda. Cari dua kedipan senter.');
        break;
      case 'copy':
        if (act !== 'A')
          return hint('02.20 sudah lewat dari 02.15. Cari salinan sebelum paket masuk.');
        break;
      case 'print':
        if (act !== '7C-41') return hint('Cocokkan semua karakter dengan sidik di atas.');
        break;
      case 'delta':
        if (act === '86') return hint('Masih ada satu perubahan dari loket.');
        break;
      case 'decision':
        if (act === 'all')
          return hint('Rekening lama Nara sudah ditutup. B-014 sah dan perlu dipulihkan.');
        break;
      case 'sandbox':
      case 'verify':
        checking = true;
        btn.textContent = 'Memeriksa…';
        btn.classList.add('checking');
        for (const light of body.querySelectorAll('.checklist span')) {
          await new Promise((r) => setTimeout(r, 360));
          light.classList.add('lit');
        }
        await new Promise((r) => setTimeout(r, 620));
        if (!panel.open || !body.isConnected) return;
        checking = false;
        btn.textContent = 'Jalankan kembali';
        break;
    }
    submit(act);
  };
}
