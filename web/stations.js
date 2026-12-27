import { workstation } from './console.js?v=v2';
import { stations, escape, explain } from './guide.js?v=gerak5';
import { story, titleOf, translateLine, contextNote } from './path.js?v=gerak5';
import { challenge, fileMetadata } from './casework.js?v=gerak5';
import { icon } from './icons.js?v=gerak5';

const $ = (id) => document.getElementById(id);
export function riskLabel(level) {
  const label = { LOW: 'Rendah', MEDIUM: 'Sedang', HIGH: 'Tinggi' }[level];
  return label ? `Risiko: ${label} (${level})` : level;
}

export function createStations({
  api,
  modal,
  mix,
  local,
  world,
  findingCard,
  getState,
  getView,
  onClose,
  onPower,
}) {
  // Simulasi dan bukti latihan terpisah dari temuan kampanye.
  function loginLab() {
    modal(
      'Simulasi login',
      'TERMINAL LOG / LATIHAN',
      `
    <form id="loginLab" class="login-lab">
      <p class="info-strip">Coba 4 kali gagal masuk, lalu ulangi dengan 5 kali. Bandingkan tingkat risikonya. Latihan ini tidak mengubah jurnal atau skor kasus.</p>
      <div class="lab-fields">
        <label>IP sumber<input name="ip" value="192.0.2.10" required maxlength="15" autocomplete="off"></label>
        <label>Jumlah percobaan yang gagal<input name="failures" type="number" value="4" min="0" step="1" required></label>
        <label>Apakah pengguna kemudian berhasil masuk?<select name="success">
          <option value="no">Tidak</option>
          <option value="yes">Ya</option>
        </select></label>
      </div>
      <div class="modal-actions">
        <button class="button secondary" type="button" data-station="logs" data-return="practice">Kembali ke terminal</button>
        <button type="submit" class="button primary">Jalankan simulasi</button>
      </div>
      <div role="status" aria-live="polite" class="lab-result" hidden></div>
    </form>`
    );
    const form = $('loginLab'),
      output = form.querySelector('[role=status]');
    const button = form.querySelector('[type=submit]');
    form.oninput = () => {
      output.hidden = true;
    };
    form.onsubmit = async (event) => {
      event.preventDefault();
      if (button.disabled) return;
      const fields = new FormData(form);
      const data = {
        ip: fields.get('ip').trim(),
        failures: Number(fields.get('failures')),
        success: fields.get('success') === 'yes',
      };
      const controls = form.querySelectorAll('input,select,button[type=submit]');
      controls.forEach((control) => (control.disabled = true));
      output.hidden = false;
      output.textContent = 'Menganalisis log...';
      try {
        const result = await api('simulate-login', data);
        output.dataset.level = result.severity;
        output.innerHTML =
          '<strong>' +
          escape(riskLabel(result.severity)) +
          '</strong> ' +
          escape(result.summary) +
          '<p>' +
          escape(result.explanation) +
          '</p><code>' +
          escape(result.raw) +
          '</code>';
      } catch (error) {
        output.dataset.level = 'ERROR';
        output.textContent = error.message;
      } finally {
        controls.forEach((control) => (control.disabled = false));
      }
    };
  }
  function evidenceList(items, practice = false) {
    return `<div class="evidence-list">${items
      .map(
        (e) => `
  <button class="evidence-item" ${practice ? 'data-practice-inspect' : 'data-inspect'}="${escape(e.id)}">
    <span class="evidence-icon">${icon(e.station, 26)}</span>
    <span><strong>${escape(practice ? e.title : titleOf(e))}</strong>${!practice && titleOf(e) !== e.title ? `<small>${escape(e.title)}</small>` : ''}</span>
    <span>${e.analyzed ? 'Tercatat' : 'Periksa'} ${icon(e.analyzed ? 'check' : 'next', 20)}</span>
  </button>`
      )
      .join('')}</div>`;
  }
  // Pertahankan tujuan pemain saat berpindah dari tugas teknisi atau bukti.
  function station(id, tab) {
    const state = getState();
    const campaign = state.active?.evidences.filter((e) => e.station === id) || [];
    mix.cue(id === 'files' ? 'map' : 'terminal');
    const caseHTML = campaign.length
      ? `<div class="info-strip">${escape(story(state.active).hook)}${state.active.caseId === 'case-2' ? `<small class="deviceInfo">${escape(contextNote(state.active.caseId))}</small>` : ''}</div>
     <h3>Pilih bukti untuk diperiksa</h3>${evidenceList(campaign)}`
      : `<div class="info-strip">${state.active ? 'Kasus ini tidak memiliki bukti di sini. Lihat tujuan berikutnya di kantor.' : 'Terima kasus di Papan misi untuk membuka bukti.'}</div>
     <button class="button primary" data-missions>Buka papan misi</button>`;
    const practiceHTML = `<h3>${id === 'logs' ? 'Latihan membaca log' : 'Latihan sesi ini'}</h3>
    <p>Hasil latihan tidak masuk ke jurnal atau skor kasus.</p>
    ${
      id === 'logs'
        ? '<button class="button secondary" data-login-lab="open">Simulasi login</button>'
        : `
      <div id="samples" role="status">Memuat bukti…</div>
      <div class="modal-actions"><button class="button secondary" data-practice="${id}">Tambah bukti latihan</button></div>`
    }`;
    async function loadSamples() {
      const samples = $('samples');
      if (!samples) return;
      try {
        const list = await api('practice');
        const items = list.filter((e) => e.station === id);
        samples.innerHTML = items.length
          ? evidenceList(items, true)
          : 'Pilih Tambah bukti latihan, lalu Isi contoh untuk mencoba.';
      } catch (error) {
        samples.textContent = error.message;
      }
    }
    onClose(
      workstation({
        id,
        modal,
        caseHTML,
        practiceHTML,
        loadSamples,
        cue: mix.cue,
        initialTab: tab || 'home',
        count: campaign.length,
        cleared: (key) => world.modules.has(key),
        award: (key) => {
          local('shift-' + state.user.id + '-' + key, 'yes');
          world.modules.add(key);
          onPower();
        },
      })
    );
  }
  function practiceForm(id) {
    const network = id === 'network';
    modal(
      'Tambah bukti latihan',
      stations[id] + ' / LATIHAN',
      `
    <form class="login-lab" id="practiceForm" autocomplete="off">
      <div class="info-strip">${
        network
          ? 'Isi kedua alamat IPv4 dan pilih status tujuan. Gunakan port 1–65535. Jumlah byte harus berupa bilangan bulat mulai dari 0.'
          : explain(
              'Hanya nama berkas yang wajib diisi. Untuk membandingkan isi berkas, masukkan kedua hash SHA-256. Setiap hash harus terdiri dari 64 karakter heksadesimal (0–9 dan a–f).'
            )
      }</div>
      <div class="lab-fields">${
        network
          ? `
        <label>IPv4 sumber<input name="sourceIp" required placeholder="10.0.0.12"></label>
        <label>IPv4 tujuan<input name="destinationIp" required placeholder="203.0.113.25"></label>
        <label>Port tujuan<input name="destinationPort" required inputmode="numeric" placeholder="4444"></label>
        <label>Jumlah data terkirim (byte)<input name="bytes" required inputmode="numeric" placeholder="4096"></label>
        <label>Status tujuan<select name="approved" required>
          <option value="">Pilih status…</option><option value="yes">Terdaftar</option><option value="no">Tidak terdaftar</option>
        </select></label>`
          : `
        <label>Nama berkas<input name="fileName" maxlength="255" required placeholder="invoice.pdf.exe"></label>
        <div class="lab-input"><span id="signatureLabel">Penanda format (${explain('signature')})</span><input aria-labelledby="signatureLabel" name="signature" maxlength="120" placeholder="PE32 / MZ"></div>
        <label class="hash-input">SHA-256 aktual (berkas yang diperiksa)<input name="actual" spellcheck="false"></label>
        <div class="lab-input hash-input"><span id="baselineLabel">SHA-256 acuan (${explain('baseline')})</span><input aria-labelledby="baselineLabel" name="baseline" spellcheck="false"></div>`
      }
      </div>
      <div class="form-error" role="alert"></div>
      <div class="modal-actions">
        <button type="button" class="button secondary" data-station="${id}" data-return="practice">← ${stations[id]}</button>
        <button type="button" class="button secondary" id="sampleData">Isi contoh</button>
        <button type="submit" class="button primary">Daftarkan bukti</button>
      </div>
    </form>`
    );
    const view = getView();
    const form = $('practiceForm'),
      error = form.querySelector('[role=alert]');
    form.oninput = ({ target }) => {
      error.textContent = '';
      if (
        ['actual', 'baseline'].includes(target.name) &&
        target.value &&
        !/^[0-9a-f]{64}$/i.test(target.value)
      ) {
        error.textContent = `SHA-256 ${target.name === 'actual' ? 'aktual' : 'baseline'}: ${target.value.length}/64 karakter. Gunakan 0–9 dan a–f.`;
      }
      if (target.inputMode === 'numeric' && target.value && !/^[0-9]+$/.test(target.value)) {
        error.textContent = 'Masukkan bilangan bulat dengan angka 0–9 saja.';
      }
    };
    $('sampleData').onclick = () => {
      const example = network
        ? {
            sourceIp: '10.0.0.12',
            destinationIp: '203.0.113.25',
            destinationPort: '4444',
            bytes: '4096',
            approved: 'yes',
          }
        : {
            fileName: 'invoice.pdf.exe',
            signature: 'PE32 / MZ',
            actual: 'a1'.repeat(32),
            baseline: 'b2'.repeat(32),
          };
      for (const [key, value] of Object.entries(example)) form.elements[key].value = value;
      error.textContent = '';
    };
    form.onsubmit = async (event) => {
      event.preventDefault();
      const submit = form.querySelector('[type=submit]');
      if (submit.disabled) return;
      const data = Object.fromEntries(new FormData(form));
      if (network) data.approved = data.approved === 'yes';
      const controls = form.querySelectorAll('input,select,button');
      controls.forEach((control) => (control.disabled = true));
      try {
        const item = await api('practice', { station: id, ...data });
        if (form.isConnected && view === getView()) showEvidence(item, true);
      } catch (e) {
        error.textContent = e.message;
      } finally {
        controls.forEach((control) => (control.disabled = false));
      }
    };
  }

  function metadataPanel(item, mark) {
    const { fields, summarized } = fileMetadata(item);
    if (!fields.length) return '';
    return `${mark ? '<p>Tandai detail penting untuk disertakan di jurnal (opsional).</p>' : ''}
    <div class="metadata ${item.station === 'files' ? 'file-fields' : ''}">${fields
      .map(([key, value], i) => {
        const selectable = mark && value != null && i < 6;
        const volume =
          key === 'Byte terkirim' && value && /^[1-9]\d*000000$/.test(value)
            ? ` (${String(value).slice(0, -6)} MB)`
            : '';
        return `<div>${selectable ? `<input type="checkbox" id="indicator-${i}" name="indicator" value="${escape(key)}">` : ''}
        <span>${explain(key)}<strong>${escape(value ?? 'Belum diketahui')}${escape(volume)}</strong></span>
        ${selectable ? `<label for="indicator-${i}" aria-label="${escape(key)}"></label>` : ''}</div>`;
      })
      .join('')}</div>
    ${summarized ? '<p class="muted">Sumber hanya mencantumkan hasil perbandingan hash. Nilai SHA-256 lengkap tidak disertakan.</p>' : ''}`;
  }

  const clueKey = (id) => `clue-${getState().user.id}-${getState().active.id}-${id}`;
  function cluePanel(e, c) {
    const solved = local(clueKey(e.id)) === 'yes';
    return `<section class="clue"><div class="clue-heading"><strong>${icon('search', 20)} Cari jejak</strong><small>Coba klik satu baris • bebas mengulang</small></div>
  <p>${escape(c.question)}</p><div class="keyTip">${escape(translateLine(e))}</div>
  <div class="clue-lines">${c.lines.map((line, i) => `<button type="button" data-line="${i}" ${solved ? 'disabled' : ''} class="${solved && i === c.index ? 'match' : ''}"><span>${String(i + 1).padStart(2, '0')}</span><code>${escape(line)}</code></button>`).join('')}</div>
  <div class="clue-feedback" role="status">${solved ? icon('check', 19) + escape(c.why) : ''}</div></section>`;
  }
  function activateClue(e, c) {
    const section = document.querySelector('.clue'),
      feedback = section.querySelector('.clue-feedback');
    section.addEventListener('click', (event) => {
      const line = event.target.closest('[data-line]');
      if (!line || line.disabled) return;
      section.querySelectorAll('.miss').forEach((b) => b.classList.remove('miss'));
      const right = Number(line.dataset.line) === c.index;
      line.classList.add(right ? 'match' : 'miss');
      if (right) {
        local(clueKey(e.id), 'yes');
        section.querySelectorAll('button').forEach((b) => (b.disabled = true));
      }
      feedback.classList.toggle('wrong', !right);
      feedback.innerHTML = icon(right ? 'check' : 'help', 20) + escape(right ? c.why : c.hint);
      mix.cue(right ? 'clue' : 'retry');
    });
  }
  async function inspect(id, practice = false) {
    mix.cue('scan');
    const view = getView();
    const e = await api(practice ? 'practice/inspect' : 'inspect', { evidenceId: id });
    if (getView() !== view || !getState()) return;
    showEvidence(e, practice);
  }
  function showEvidence(e, practice) {
    const findings = practice
      ? []
      : getState().active.findings.filter((f) => f.evidenceId === e.id);
    const task = !practice && challenge(e.id, e.raw);
    const raw = `<pre class="raw-evidence">${escape(e.raw)}</pre>`;
    const mark = !practice && !findings.length && Object.keys(e.metadata).length > 0;
    modal(
      e.title,
      (practice ? 'Latihan' : 'Bukti kasus') + ' / ' + stations[e.station],
      `
  <div class="source-label">${icon(e.station, 20)} ${explain(e.source)}</div>
  ${task ? cluePanel(e, task) : raw}
  ${findings.length || practice ? `<div class="info-strip">${explain(e.summary)}</div>` : ''}
  ${practice ? metadataPanel(e, mark) : `<details class="extraData"><summary>Rincian teknis dan penanda • opsional</summary>${metadataPanel(e, mark)}</details>`}
  ${e.id === 'process-net' || e.id === 'process-log' ? `<p>${explain('Proses induk (parent process) membantu menelusuri asal proses ini.')}</p>` : ''}
  <div id="analysis" role="status">${findings.map(findingCard).join('')}</div>
  <div class="modal-actions">
   <button class="button secondary" data-station="${escape(e.station)}" data-return="${practice ? 'practice' : 'case'}" >${icon('back', 20)} ${escape(stations[e.station])}</button>
   ${
     practice
       ? `<button class="button primary" data-practice-analyze="${escape(e.id)}">Analisis latihan</button>`
       : `<button class="button primary" data-analyze="${escape(e.id)}">${findings.length ? 'Lihat temuan di jurnal' : 'Analisis & catat temuan'} ${icon('right')}</button>`
   }
  </div>`,
      true
    );
    if (task) activateClue(e, task);
  }

  return { station, inspect, loginLab, practiceForm };
}
