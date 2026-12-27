// Seluruh kejadian di gudang ini sintetis. Ganti kamera tanpa memindahkan waktu.
export function recording(modal, done, cue) {
  modal(
    'Peti 17',
    'Ruang CCTV • Kamera gudang',
    `<div class="peti"><div class="brief">Surat asli ada di <b>Peti 17</b>. Tahan truknya.</div><div class="desk"><article><div class="camRow"><span class="mono" id="p-name"></span><output id="p-clock"></output></div>
<div class="camScreen"><canvas id="p-feed" width="416" height="216" aria-label="Rekaman kamera gudang"></canvas></div>
<div class="timeline"><div class="camRow"><button id="p-prev" aria-label="Mundur satu menit">‹</button><input type="range" min="0" max="4" step="1" value="0" id="p-time" aria-label="Menit rekaman"><button id="p-next" aria-label="Maju satu menit">›</button></div>
<div class="ticks"><span>21.10</span><span>21.11</span><span>21.12</span><span>21.13</span><span>21.14</span></div></div>
<div class="block"><div class="camRow"><h2>Panel kamera</h2><small id="p-status"></small></div>
<div class="camPorts" id="p-ports"></div></div>
</article>
<aside>
<small>RADIO &nbsp;/&nbsp; NAYA</small><p id="p-radio" aria-live="polite"></p>
<div class="block"><h2>Kirim instruksi ke gerbang</h2>
<p>Telusuri rekaman tadi malam. Kedua truk akan berangkat pagi ini.</p>
<div id="p-choices"></div>
<button class="primary" id="p-send">Hubungi petugas →</button>
<div id="p-feedback" role="status"></div>
<details><summary>Butuh petunjuk?</summary><p>Periksa tanda di sisi peti saat masih di penerimaan. Kamera sortir menunjukkan jalur tujuannya. Di kamera muat, lihat nomor truk sebelum pintu menutup.</p></details></div>
</aside></div>
<div hidden role="status" id="p-outcome"><small id="p-result"></small><h2 id="p-headline"></h2><p id="p-why"></p><button class="primary" id="p-again"></button></div>
</div>`,
    true
  );
  const root = document.querySelector('.peti');
  root.addEventListener('click', (e) => e.stopPropagation());

  const $ = (id) => root.querySelector('#p-' + id),
    g = $('feed').getContext('2d');
  const cams = ['Penerimaan', 'Sortir', 'Muat'],
    symbols = ['◆ Wajik', '✚ Silang'],
    trucks = ['D-04', 'D-09'],
    lanes = ['Barat', 'Timur'];
  let camera, minute, target, westMark, westTruck, choices, viewed, success;
  const rect = (x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  function label(s, x, y, size = 10, color = '#e4f5f1', align = 'center') {
    g.fillStyle = color;
    g.textAlign = align;
    g.font = size + 'px monospace';
    g.fillText(s, x, y);
  }
  const amber = '#ffd381',
    mint = '#84e9d2',
    dark = '#091825';
  function mark(x, y, i) {
    if (i) {
      rect(x - 4, y - 11, 8, 22, amber);
      rect(x - 11, y - 4, 22, 8, amber);
    } else
      for (let j = -11; j <= 11; j++)
        rect(x - 11 + Math.abs(j), y + j, 23 - 2 * Math.abs(j), 1, '#75f6ff');
  }
  function box(x, y, i, tag) {
    rect(x - 47, y + 24, 98, 8, '#0c1725a0');
    rect(x - 42, y - 30, 84, 57, '#141d29');
    rect(x - 40, y - 28, 80, 52, '#a66e42');
    rect(x - 38, y - 22, 76, 42, '#7d5038');
    for (let k = -36; k < 36; k += 12) rect(x + k, y - 21, 10, 39, '#9c6644');
    rect(x - 40, y - 28, 80, 4, '#edb77c');
    rect(x - 40, y + 20, 80, 3, '#d49059');
    for (let k of [-34, 30]) rect(x + k, y - 28, 5, 52, '#495365');
    rect(x - 16, y - 18, 32, 32, dark);
    mark(x, y - 2, i);
    if (tag) {
      rect(x - 26, y - 44, 52, 15, '#e1ddc5');
      label('PETI ' + tag, x, y - 33, 10, dark);
    }
  }
  function truck(x, id, closed) {
    rect(x - 63, 68, 126, 104, dark);
    rect(x - 58, 74, 116, 86, '#607787');
    rect(x - 51, 81, 102, 70, '#0d1a23');
    if (closed) for (let y = 81; y < 150; y += 7) rect(x - 50, y, 100, 6, '#718391');
    for (let i of [-49, 36]) {
      rect(x + i, 161, 13, 6, '#ff745e');
      rect(x + i, 172, 14, 10, dark);
    }
    rect(x - 26, 157, 52, 16, amber);
    label(trucks[id], x, 169, 12, dark);
  }
  // Semua kamera berbagi satu jam. Pemain bisa memeriksa lokasi lain pada menit yang sama.
  function draw() {
    const t = minute,
      a = westMark,
      b = 1 - a;
    $('clock').textContent = '21.' + (10 + t) + ' WIB';
    $('name').textContent = 'CAM 0' + (camera + 1) + ' / ' + cams[camera].toUpperCase();
    $('time').value = t;
    $('prev').disabled = t === 0;
    $('next').disabled = t === 4;
    viewed.add(camera);
    $('status').textContent = viewed.size + '/3 DILIHAT';
    Array.from($('ports').children).forEach((el, i) =>
      el.setAttribute('aria-pressed', i === camera)
    );
    rect(0, 0, 416, 216, '#253e4c');
    for (let i = 0; i < 416; i += 26) {
      rect(i, 0, 2, 111, '#182d3a');
      rect(i + 2, 0, 1, 111, '#3b5163');
    }
    rect(0, 108, 416, 108, '#344956');
    for (let y = 112; y < 216; y += 17) rect(0, y, 416, 1, '#273945');
    for (let x of [9, 201, 394]) {
      rect(x, 0, 13, 119, '#162938');
      for (let y = 64; y < 119; y += 12) rect(x, y, 13, 5, '#b18751');
    }
    for (let x of [109, 307]) {
      rect(x - 59, 0, 118, 8, '#111d2c');
      rect(x - 47, 8, 94, 4, '#a1e9e4');
      const l = g.createRadialGradient(x, 12, 0, x, 12, 105);
      l.addColorStop(0, '#82fff439');
      l.addColorStop(1, '#82fff400');
      rect(x - 100, 12, 200, 114, l);
    }
    const sign = (x, s) => {
      rect(x - 46, 29, 92, 22, dark);
      label(s, x, 44, 12, mint);
    };
    let alt = '';
    if (camera === 0) {
      sign(109, 'MASUK');
      sign(307, 'KE SORTIR');
      rect(0, 141, 416, 28, '#13222e');
      for (let i = 0; i < 416; i += 13) rect(i, 144, 9, 17, '#697e88');
      if (t < 2) {
        box(100 + 80 * t, 114, target, '17');
        box(274 + 80 * t, 114, 1 - target, '71');
        alt = 'Peti 17 bertanda ' + symbols[target] + ', peti 71 bertanda ' + symbols[1 - target];
      } else alt = 'Ban berjalan kosong.';
    } else {
      sign(109, 'BARAT');
      sign(307, 'TIMUR');
      for (let x of [109, 307]) {
        rect(x - 69, 53, 138, 100, '#162737');
        for (let y = 55; y < 150; y += 6) rect(x - 66, y, 132, 4, '#3c5360');
      }
      if (camera === 1) {
        for (let x of [109, 307]) {
          rect(x - 56, 96, 112, 97, '#1f3544');
          for (let y = 99; y < 192; y += 10) rect(x - 52, y, 104, 7, '#576978');
        }
        if (t === 2 || t === 3) {
          box(109, t === 2 ? 149 : 100, a);
          box(307, t === 2 ? 149 : 100, b);
          alt = 'Barat ' + symbols[a] + ', timur ' + symbols[b];
        } else alt = 'Jalur sortir kosong.';
      } else if (t >= 2) {
        truck(109, westTruck, t === 4);
        truck(307, 1 - westTruck, t === 4);
        alt = 'Barat ' + trucks[westTruck] + ', timur ' + trucks[1 - westTruck];
      } else alt = 'Belum ada truk.';
    }
    rect(0, 196, 416, 20, '#0a1721e8');
    rect(11, 203, 6, 6, '#ff7968');
    label('ARSIP  /  GUDANG 03', 25, 210, 10, '#a6c2ca', 'left');
    label('21:' + (10 + t) + ':00', 404, 210, 10, amber, 'right');
    $('feed').setAttribute('aria-label', alt);
    $('radio').textContent =
      camera === 0
        ? '“Nomor di atas peti cuma terlihat dari pintu masuk. Catat tanda di sisinya.”'
        : camera === 1
          ? '“Dua jalur ini langsung menuju truk di sisi yang sama. Tak ada persimpangan lagi.”'
          : '“Satu truk per jalur. Keduanya masih di gerbang. Aku tunggu instruksimu.”';
  }

  // Tanda, jalur, dan nomor truk diacak terpisah. Hubungan antarrekaman harus tetap konsisten.
  const rand = () => Math.floor(Math.random() * 2);
  function reset() {
    const last = [target, westMark, westTruck].join();
    do {
      target = rand();
      westMark = rand();
      westTruck = rand();
    } while ([target, westMark, westTruck].join() === last);
    camera = 0;
    minute = 0;
    viewed = new Set();
    choices = [null, null, null];
    success = false;
    $('feedback').textContent = '';
    $('choices').replaceChildren();
    [symbols, lanes, trucks].forEach((list, j) => {
      const title = document.createElement('small');
      title.textContent = ['TANDA PETI 17', 'JALUR MUAT', 'TRUK YANG DIPERIKSA'][j];
      $('choices').append(title);
      const r = document.createElement('div');
      r.className = 'answers';
      r.setAttribute('role', 'group');
      r.setAttribute('aria-label', title.textContent);
      list.forEach((s, i) => {
        const btn = document.createElement('button');
        btn.textContent = s;
        btn.setAttribute('aria-pressed', false);
        btn.onclick = () => {
          choices[j] = i;
          Array.from(r.children).forEach((el, k) => el.setAttribute('aria-pressed', k === i));
          $('feedback').textContent = '';
        };
        r.append(btn);
      });
      $('choices').append(r);
    });
    root.querySelector('details').open = false;
    draw();
  }
  cams.forEach((s, i) => {
    const btn = document.createElement('button');
    btn.innerHTML = '<span class="socket"></span>' + s;
    btn.onclick = () => {
      camera = i;
      draw();
    };
    $('ports').append(btn);
  });
  $('prev').onclick = () => {
    minute--;
    draw();
  };
  $('next').onclick = () => {
    minute++;
    draw();
  };
  $('time').oninput = (e) => {
    minute = Number(e.target.value);
    draw();
  };

  $('send').onclick = () => {
    if (choices.includes(null)) {
      $('feedback').textContent = 'Pilih tanda peti, jalur, dan nomor truk dulu.';
      return;
    }
    if (viewed.size < 3) {
      $('feedback').textContent = 'Petugas meminta konfirmasi dari ketiga kamera.';
      return;
    }
    const lane = target === westMark ? 0 : 1,
      vehicle = lane ? 1 - westTruck : westTruck;
    const mismatch = [target, lane, vehicle].findIndex((v, i) => v !== choices[i]);
    success = mismatch === -1;
    $('result').textContent = success ? 'RADIO / TERKONFIRMASI' : 'RADIO / PERIKSA ULANG';
    $('headline').textContent = success
      ? 'Peti 17 ditemukan.'
      : vehicle !== choices[2]
        ? 'Petugas menemukan peti 71.'
        : 'Nomor truk cocok, catatanmu janggal.';
    $('why').textContent = success
      ? 'Surat asli diamankan dari ' +
        trucks[vehicle] +
        '. Tanda ' +
        symbols[target] +
        ' terlihat di jalur ' +
        lanes[lane] +
        ' pada 21.12. Truk lainnya diizinkan berangkat.'
      : [
          'Petugas meminta foto tanda peti. Cek lagi nomor di atas peti pada awal rekaman penerimaan.',
          'Jalur yang dilaporkan tidak cocok dengan tanda peti. Putar ulang rekaman sortir pada 21.12.',
          'Petugas membaca nomor berbeda di jalur itu. Periksa pelat saat kedua truk sudah merapat.',
        ][mismatch];
    $('again').textContent = success ? 'Main lagi dengan susunan baru' : 'Kembali ke rekaman';
    $('outcome').hidden = false;
    root.querySelector('.desk').hidden = true;
    cue(success ? 'passed' : 'failed');
    if (success) done();
    ($('outcome').querySelector('.button') ?? $('again')).focus();
  };
  $('again').onclick = () => {
    $('outcome').hidden = true;
    root.querySelector('.desk').hidden = false;
    if (success) {
      $('outcome').querySelector('.button')?.remove();
      reset();
    }
    $('time').focus();
  };
  reset();
}
