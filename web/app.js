import { dispatch, chapterFor, goal, chapterResult, hearing, ending } from './operation.js?v=v2';
import { follow } from './camera.js?v=v2';
import { rooms } from './rooms.js?v=v2';
import { recording } from './recording.js?v=v2';
import { W, H } from './navigation.js?v=v2';
import { marker } from './office.js?v=v2';
import { createStations, riskLabel } from './stations.js?v=v2';
import { victory, achievements, countScore, badges } from './campaign.js?v=gerak5';
import { phase, route, story, titleOf, caseMeter, contextNote } from './path.js?v=gerak5';
import { mixer } from './audio.js?v=gerak5';
import { wall, attempt, relationship } from './desk.js?v=gerak5';
import { rank, personnel, notifyAwards, conversation, folders, audioPanel } from './shift.js?v=v2';
import { World, OBJECTS } from './world.js?v=v2';
import {
  nextStep,
  stations,
  escape,
  explain,
  glossary,
  tutorialPage,
  conclusionGuide,
  evaluationHtml,
} from './guide.js?v=gerak5';
import { icon, decorate } from './icons.js?v=gerak5';
import { compareSources, localData, caseDraft } from './casework.js?v=gerak5';
// Titik masuk halaman kantor. Sesi kampanye berasal dari server, preferensi tampilan dari browser.
const $ = (id) => document.getElementById(id);
const appUrl = new URL('./', import.meta.url);
const session = (k, v) => localData('sessionStorage', k, v);
const settingsCache = new Map();
function local(k, v) {
  if (v === undefined) return settingsCache.get(k) ?? localData('localStorage', 'cc-' + k);
  settingsCache.set(k, v);
  return localData('localStorage', 'cc-' + k, v);
}
let state = null,
  register = false,
  modalOpen = false,
  toastTimer,
  saveTimer,
  lastSaved = 0,
  lastFocus = null;
let currentView = 0,
  walkingRequest = false,
  savePending = null;
const names = {
  raka: 'Raka · Administrator sistem',
  sari: 'Sari · Staf arsip',
  naya: 'Naya · Analis jaringan',
};
const actor = (id) => names[id].split(' · ')[0];
const termDialog = $('termDialog');
$('closeTerm').onclick = () => termDialog.close();
document.addEventListener(
  'click',
  (event) => {
    const button = event.target.closest('[data-term]');
    if (!button) return;
    event.preventDefault();
    event.stopPropagation();
    world.stop();
    const term = button.dataset.term;
    $('termTitle').textContent = term;
    $('termMeaning').textContent = glossary[term];
    termDialog.showModal();
  },
  true
);
let reviewedRun = null;
// Satu tujuan dipakai oleh panel tugas, petunjuk di peta, dan tombol lanjut.

function hasBox() {
  return local('peti-' + state.user.id) === 'yes';
}
function finished() {
  return state.campaign.complete && hasBox() && local('merah-' + state.user.id) === 'yes';
}
function rescue() {
  goTo(world.modules.has('network') ? 'camera' : 'rack');
}
function finishStory() {
  if (!state.campaign.complete) return showStory();
  if (!hasBox()) return rescue();
  if (finished()) return ending(modal, state);
  hearing(modal, () => {
    local('merah-' + state.user.id, 'yes');
    mix.cue('campaign');
    renderQuest();
    ending(modal, state);
  });
}
function showStory() {
  local('intro-v2-' + state.user.id, 'seen');
  if (state.campaign.complete && !state.active && hasBox()) return finishStory();
  dispatch(state, hasBox(), modal, caseArt, world.modules.has('network'));
}
function guidance() {
  if (!state.active && state.cases.every((c) => c.bestScore >= state.passScore)) {
    return { target: 'history', text: 'Buka Jurnal kasus untuk melihat riwayat dan laporan.' };
  }
  return nextStep(state.active, reviewedRun === state.active?.id);
}
const mix = mixer(local);
function showAudio() {
  const control = $('quickSound'),
    on = mix.enabled(),
    playing = !!mix.playing();
  const mode = !on ? 'off' : playing ? 'on' : 'ready';
  if (control.dataset.mode === mode) return;
  control.dataset.mode = mode;
  control.setAttribute('aria-pressed', String(on && playing));
  control.title = on && playing ? 'Matikan suara' : 'Aktifkan suara';
  control.setAttribute('aria-label', control.title);
  control.innerHTML =
    icon(on && playing ? 'sound' : 'mute', 20) + (playing ? '' : '<span>Suara</span>');
}
for (const event of ['pointerdown', 'keydown', 'click'])
  window.addEventListener(
    event,
    (e) => {
      if (e.target.closest?.('#quickSound')) return;
      mix.start();
      showAudio();
    },
    { capture: true }
  );
$('quickSound').onclick = () => {
  if (!mix.enabled() || mix.playing()) mix.toggle();
  else mix.start();
  if (mix.enabled()) {
    if (!mix.levels.music) mix.set('music', 54);
    if (!mix.levels.effect) mix.set('effect', 72);
    if (!mix.levels.dialog) mix.set('dialog', 78);
    mix.cue('saved');
  }
  settings();
};
document.addEventListener('visibilitychange', showAudio);

const expanded = () => !document.querySelector('.case-sidebar').hidden;
function drawers(hide = true) {
  document.querySelector('.case-sidebar').hidden = hide;
  $('tasks').setAttribute('aria-expanded', String(!hide));
  $('options').hidden = true;
  $('more').setAttribute('aria-expanded', 'false');
  world.stop();
}
function linkBoard() {
  const a = state.active;
  if (!a) return missions();
  modal(
    'Papan hubungan',
    a.title,
    '<div id="wall"></div><div class="modal-actions"><button class="button secondary" data-tab="compare">Bandingkan sumber</button><button class="button primary" data-travel="report">Meja keputusan</button></div>',
    true
  );
  wall({
    a,
    save: async (data) => {
      const s = await api('board', data);
      setState(s);
      return s.active;
    },
    cue: mix.cue,
    toast,
  });
}
async function api(path, data) {
  let response;
  try {
    response = await fetch(new URL('api/' + path, appUrl), {
      keepalive: path === 'position',
      method: data === undefined ? 'GET' : 'POST',
      headers: data === undefined ? {} : { 'Content-Type': 'application/json' },
      body: data === undefined ? undefined : JSON.stringify(data),
    });
  } catch {
    throw Error('Tidak dapat terhubung ke CyberCase. Periksa koneksi dan pastikan server aktif.');
  }
  let value;
  try {
    value = await response.json();
  } catch {
    throw Error('Respons server tidak dapat dibaca. Muat ulang halaman.');
  }
  if (!response.ok) {
    if (response.status === 401 && state) resetSession();
    if (response.status >= 500) $('saveStatus').textContent = 'Server bermasalah. Coba lagi.';
    const error = new Error(value.error || 'Permintaan gagal. Coba lagi.');
    error.status = response.status;
    throw error;
  }
  return value;
}
async function action(button, fn) {
  if (button?.disabled) return;
  if (button) button.disabled = true;
  try {
    await fn();
  } catch (e) {
    toast(e.message);
  } finally {
    if (button?.isConnected) button.disabled = false;
  }
}
decorate();
const clock = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
function updateClock() {
  $('clock').textContent = 'Jakarta · ' + clock.format(new Date()).replace('.', ':') + ' WIB';
}
updateClock();
setInterval(updateClock, 30000);
let pinLocations;
function renderPins(objects) {
  pinLocations = Object.fromEntries(objects.map((o) => [o.id, marker(o)]));
  $('markers').innerHTML = objects
    .map((o) => {
      const { x, y } = pinLocations[o.id];
      const left = (x * 100) / W,
        top = (y * 100) / H;
      const title = o.name.split(' · ')[0];
      const name = o.icon ?? (o.kind === 'lift' ? 'route' : o.kind === 'npc' ? 'npc' : o.id);
      return `<button class="map-pin ${o.kind}" data-go="${o.id}" style="left:${left}%;top:${top}%" aria-label="Menuju ${escape(o.name)}">${icon(name, 18)}<span>${title}</span></button>`;
    })
    .join('');
  $('markers').dataset.near = '';
  $('mobileInteract').textContent = 'Interaksi';
}
renderPins(OBJECTS);
function questPins(target) {
  for (const pin of $('markers').children)
    pin.classList.toggle('destination', pin.dataset.go === target);
}
function drawPlayerPin(p) {
  camera.move();
  const pin = $('playerPin');
  for (const label of $('markers').children) {
    const { x, y } = pinLocations[label.dataset.go];
    const overlap = Math.abs(x - p.x) < 80 && Math.abs(y - p.y + 39) < 58;
    label.classList.toggle('behind-player', overlap);
  }
  pin.style.left = (p.x * 100) / W + '%';
  pin.style.top = ((p.y - 101) * 100) / H + '%';
}
function goTo(target, tech = false) {
  if (!state || walkingRequest) return;
  if (modalOpen) closeModal();
  drawers();
  if (target === 'story') return showStory();
  if (target === 'recap') return finale('recap');
  if (target === 'board') return missions();
  if (target === 'compare') return journal('compare');
  if (target === 'journal' || target === 'history')
    return journal(
      target === 'history'
        ? 'history'
        : state.active?.evidences.every((e) => e.analyzed)
          ? 'compare'
          : 'findings'
    );
  const destination =
    Object.keys(rooms).find((id) => rooms[id].objects.some((o) => o.id === target)) ?? 'office';
  if (world.roomId !== destination) enterRoom(destination);
  const object = world.objects.find((o) => o.id === target);
  if (!object) return;
  $('world').focus({ preventScroll: true });
  if (matchMedia('(max-width: 980px)').matches) $('world').scrollIntoView({ block: 'nearest' });
  world.go(object.x, object.y, { ...object, tab: tech ? 'task' : null });
}
$('markers').onclick = (e) => {
  const id = e.target.closest('[data-go]')?.dataset.go;
  if (!id || modalOpen) return;
  drawers();
  const o = world.objects.find((o) => o.id === id);
  world.go(o.x, o.y, o);
};
$('questPanel').onclick = (e) => {
  const b = e.target.closest('button');
  if (b?.dataset.go) goTo(b.dataset.go);
  if (b?.hasAttribute('data-review')) journal();
};

function toast(text) {
  $('toast').textContent = text;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($('toast').hidden = true), 3400);
}
function resetSession() {
  clearTimeout(saveTimer);
  lastSaved = 0;
  termDialog.close();
  state = null;
  mix.logout();
  world.enabled = false;
  world.stop();
  closeModal();
  $('gameShell').hidden = true;
  $('authScreen').hidden = false;
  $('modalContent').replaceChildren();
  $('questPanel').replaceChildren();
  $('authForm').elements.password.value = '';
  authMode(false);
  $('authForm').elements.username.focus();
}
const world = new World($('world'), {
  interact: async (o) => {
    if (walkingRequest) return;
    walkingRequest = true;
    try {
      await action(null, () => interact(o));
    } finally {
      walkingRequest = false;
    }
  },
  blocked: () =>
    termDialog.open ||
    modalOpen ||
    expanded() ||
    !$('options').hidden ||
    !$('authScreen').hidden ||
    walkingRequest,
  hint: (o) => {
    const h = $('interactHint');
    h.hidden = !o || modalOpen;
    // Nama pada monitor dan petunjuk E selalu merujuk ke objek yang sama.
    const current = o?.id ?? '';
    if ($('markers').dataset.near !== current) {
      $('markers').dataset.near = current;
      $('mobileInteract').textContent = o ? o.name.split(' · ')[0] : 'Interaksi';
      for (const pin of $('markers').children)
        pin.classList.toggle('in-reach', pin.dataset.go === current);
    }
    if (o && h.dataset.target !== o.id) {
      h.dataset.target = o.id;
      h.querySelector('span').textContent = o.name.split(' · ')[0];
    }
  },
  move: (p) => {
    if (p.moving) mix.walk(p.step);
    drawPlayerPin(p);
    // Hanya posisi kantor utama yang menjadi bagian dari simpanan kampanye.
    if (world.roomId !== 'office') return;
    homePosition = { x: p.x, y: p.y };
    lastSaved = Date.now();
    $('saveStatus').textContent = 'Menyimpan…';
    clearTimeout(saveTimer);
    saveTimer = setTimeout(savePosition, 650);
  },
  room: () => {},
  toast,
});
$('interactHint').onclick = () => world.interact();
const camera = follow($('office'), world.player);
let homePosition;
$('zoomBtn').onclick = () => {
  const full = camera.toggle();
  toggleSetting(
    'zoomBtn',
    full,
    full ? 'Ikuti karakter' : 'Lihat seluruh ruangan',
    full ? 'user' : 'search'
  );
};
$('mapBtn').onclick = showMap;
$('sideQuest').onclick = rescue;
function updateRoute() {
  const live = world.modules.has('network');
  const done = hasBox();
  $('sideQuest').innerHTML =
    icon(live ? 'eye' : 'network', 19) +
    '<span>' +
    (live ? (done ? 'Ulangi Peti 17' : 'Buka CCTV') : 'Pasang kabel') +
    '</span>';
  $('mapBtn').querySelector('span').textContent =
    'Peta · ' + (rooms[world.roomId]?.name ?? 'Kantor');
  world.quest =
    world.roomId === 'office' ? guidance().target : world.roomId === 'server' ? 'rack' : 'camera';
  questPins(world.quest);
}
function enterRoom(id) {
  world.enter(id, id === 'office' ? homePosition : undefined);
  renderPins(world.objects);
  updateRoute();
  drawPlayerPin(world.player);
  world.draw();
  $('world').focus({ preventScroll: true });
}
function showMap() {
  world.stop();
  const live = world.modules.has('network');
  modal(
    'Pilih ruangan',
    'Lift • CyberCase 2.0',
    '<div class="roomList">' +
      [
        ['office', 'Kantor', 'Kasus & saksi', 'board'],
        ['server', 'Ruang Server', 'Kabel & perangkat', 'network'],
        ['studio', 'Ruang CCTV', 'Rekaman Peti 17', 'eye'],
      ]
        .map(
          ([id, title, note, glyph], i) =>
            '<button data-room="' +
            id +
            '" aria-pressed="' +
            (world.roomId === id) +
            '"><small>0' +
            (i + 1) +
            (world.roomId === id ? ' · Di sini' : '') +
            '</small>' +
            icon(glyph, 38) +
            '<strong>' +
            title +
            '</strong><span>' +
            note +
            '</span></button>'
        )
        .join('') +
      '</div><div class="assignment"><div><small>SEGEL MERAH</small><h3>Peti 17</h3><p>' +
      (hasBox()
        ? 'Surat asli sudah diamankan. Kamu bisa mengulang rekaman.'
        : live
          ? 'Tahan truk pembawa surat asli.'
          : 'Sambungkan kabel untuk melihat truk pembawa surat asli.') +
      '</p></div><button class="button primary" data-travel="' +
      (live ? 'camera' : 'rack') +
      '">' +
      (live ? 'Lihat CCTV' : 'Pasang kabel') +
      ' →</button></div>',
    true
  );
}
function inspectRoom(o) {
  const live = world.modules.has('network');
  modal(
    o.name,
    'Peti 17 • Gudang 03',
    '<p>' +
      (o.id === 'radio'
        ? 'Naya — “Dua truk tertahan. Lihat tanda di sisi Peti 17 sebelum masuk sortir.”'
        : 'Peti 17 harus ditahan. Peti 71 boleh lewat. Satu truk di jalur Barat, satu di Timur.') +
      '</p><button class="button primary" data-travel="' +
      (live ? 'camera' : 'rack') +
      '">' +
      (live ? 'Lihat rekaman' : 'Hubungkan kabel') +
      ' →</button>'
  );
}
function openCamera() {
  if (!world.modules.has('network'))
    return modal(
      'Kamera terputus',
      'Ruang CCTV',
      '<p>Sambungkan tiga kabel di Ruang Server.</p><button class="button primary" data-travel="rack">Pasang kabel →</button>'
    );
  recording(
    modal,
    () => {
      local('peti-' + state.user.id, 'yes');
      renderQuest();
      const back = document.createElement('button');
      back.className = 'button primary';
      back.textContent = state.campaign.complete
        ? 'Buka surat di rapat →'
        : 'Lanjutkan penyelidikan →';
      back.onclick = state.campaign.complete ? finishStory : showStory;
      $('p-outcome').insertBefore(back, $('p-again'));
      $('p-again').className = 'secondary';
      $('p-again').textContent = 'Coba susunan lain';
    },
    mix.cue
  );
}

// Hindari dua penulisan bersamaan. Jika pemain bergerak saat permintaan
// berlangsung, kirim titik terbaru sesudah server menerima titik sebelumnya.
async function savePosition() {
  if (!state || !lastSaved) return;
  if (savePending) {
    await savePending;
    if (lastSaved && state && !savePending) return savePosition();
    return;
  }
  const savedAt = lastSaved,
    playerId = state.user.id;
  savePending = api('position', homePosition)
    .then(() => {
      if (savedAt === lastSaved && state?.user.id === playerId) {
        $('saveStatus').textContent = 'Tersimpan';
        lastSaved = 0;
      }
    })
    .catch(() => {
      $('saveStatus').textContent = 'Belum tersimpan';
    })
    .finally(() => {
      savePending = null;
    });
  await savePending;
}
setInterval(() => {
  if (state && lastSaved && Date.now() - lastSaved > 5000) savePosition();
}, 5000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && lastSaved && state) savePosition();
});
// Respons analisis juga membawa posisi dari database. Terapkan posisi itu hanya
// saat masuk agar respons yang terlambat tidak menarik pemain mundur.
function setState(s, initial = false) {
  if (initial || s.active?.id !== state?.active?.id) reviewedRun = null;
  if (state?.user.id !== s.user.id) {
    mix.login(s.user.id);
    settings();
  }
  world.completed = s.campaign.complete;
  world.modules = new Set(
    ['logs', 'network', 'files'].filter((id) => local('shift-' + s.user.id + '-' + id) === 'yes')
  );
  if (state?.user.id === s.user.id) {
    const before = badges(state);
    const fresh = badges(s).filter((badge, i) => badge[3] && !before[i][3]);
    if (fresh.length) toast('Lencana • ' + fresh.map((b) => b[1]).join(' / '));
  }
  notifyAwards(s, state, mix, toast);
  state = s;
  document.body.dataset.case = String(s.cases.find((c) => c.id === s.active?.caseId)?.order || 1);
  $('boardBtn').disabled = !s.active;
  if (s.active && session(reviewKey()) === 'yes') reviewedRun = s.active.id;
  world.enabled = true;
  $('authScreen').hidden = true;
  $('gameShell').hidden = false;
  $('playerName').textContent = s.user.displayName;
  const lv = s.progress.level;
  $('playerRank').textContent = `Lv. ${lv} · ${rank(lv)}`;
  $('levelLabel').textContent = 'Level ' + lv;
  $('xpLabel').textContent =
    s.progress.xp >= s.maxXp ? `${s.progress.xp} XP · Maksimal` : `${s.progress.xp % 500} / 500 XP`;
  $('xpFill').style.width = (s.progress.xp >= s.maxXp ? 100 : (s.progress.xp % 500) / 5) + '%';
  const count = s.active?.analyzedCount ?? s.history.length;
  $('journalCount').hidden = !count;
  $('journalCount').textContent = count;
  if (initial) {
    homePosition = { ...s.position };
    enterRoom('office');
    $('saveStatus').textContent = 'Tersimpan';
  }
  renderQuest();
}
function reviewKey() {
  return `reviewed-${state.user.id}-${state.active.id}`;
}
function caseArt(c, label) {
  return `<div class="case-art art-${c.order}"><span>${icon('files', 17)} Kasus ${String(c.order).padStart(2, '0')}</span>${label ? `<b>${label}</b>` : ''}</div>`;
}
function progressBar(a, reviewed, closed = false) {
  const { done, total, percent } = caseMeter(a, reviewed, closed);
  return `<span class="caseMeter" title="Wawancara, bukti, perbandingan dan laporan"><progress aria-label="Progres kasus" value="${done}" max="${total}"></progress><b>${percent}%</b></span>`;
}
function renderQuest() {
  const a = state.active,
    panel = $('questPanel'),
    step = guidance();
  $('clock').title = 'Jam Jakarta saat ini';
  $('order').innerHTML =
    '<small>' +
    (a
      ? 'Bab ' + chapterFor(state)?.order + ' · ' + phase(a, step)
      : 'Segel Merah · ' + state.campaign.passed + '/' + state.cases.length) +
    '</small><strong>' +
    escape(a ? route(a, step) : goal(state, hasBox(), finished())) +
    ' →</strong>' +
    (a ? progressBar(a, reviewedRun === a.id) : '');
  updateRoute();
  const done = state.cases.filter((c) => c.bestScore >= state.passScore).length;
  const c = a
    ? state.cases.find((c) => c.id === a.caseId)
    : state.cases.find((c) => c.unlocked && c.bestScore < state.passScore);
  $('journalBtn').classList.toggle('next-action', step.target === 'journal');
  if (!c) {
    panel.innerHTML = `<button class="button primary full" data-go="story">${goal(state, hasBox(), finished())} →</button><div class="case-art end-art"></div><div class="case-body"><p class="eyebrow">Semua kasus tuntas</p><h2>Investigasi selesai</h2><p>${done} kasus terpecahkan. Lihat laporan atau ulangi misi untuk meningkatkan skor.</p><button class="button primary full" data-go="recap">Penghargaan dan sertifikat</button><button class="button primary full" data-go="history">Buka riwayat ${icon('journal')}</button><button class="button secondary full" data-go="board">Ulangi kasus</button></div>`;
    return;
  }
  const head = `${caseArt(c, a ? 'Aktif' : '')}<div class="case-body"><p class="eyebrow">${escape(c.subtitle.split(' / ')[1])}</p><h2>${escape(c.title)}</h2>`;
  if (!a) {
    panel.innerHTML = `${head}<p class="case-description">${explain(story(c).hook)}</p>
   <div class="campaign"><div><strong>Progres kasus</strong><span>${done} / ${state.cases.length}</span></div>
    ${state.cases.map((m) => `<button data-go="board" class="chapter ${m.id === c.id ? 'now' : ''} ${m.unlocked ? '' : 'locked'}">${icon(m.bestScore >= state.passScore ? 'check' : m.unlocked ? 'target' : 'lock', 20)}<span>${escape(m.title)}</span>${m.bestScore ? `<b>${m.bestScore}</b>` : ''}</button>`).join('')}
   </div>
   <button class="button primary full" data-go="board">${icon('board')} Buka papan misi ${icon('right')}</button></div>`;
    return;
  }
  const target =
    { journal: 'Tinjau temuan', report: 'Susun kesimpulan', ...stations }[step.target] ||
    `Temui ${actor(a.npc)}`;
  const meter = caseMeter(a, reviewedRun === a.id);
  const row = (isDone, id, title, glyph, locked = false) =>
    `<button ${locked ? 'disabled' : ''} class="chapter ${isDone ? 'complete' : step.target === id || (step.target === 'journal' && id === 'compare') ? 'now' : ''}" data-go="${id}">${icon(isDone ? 'check' : glyph, 20)}<span>${escape(title)}</span>${icon('next', 16)}</button>`;
  panel.innerHTML = `${head}
  <p class="brief">${explain(story(a).hook)}</p>
  <small class="deviceInfo">${escape(contextNote(a.caseId))}</small>
  ${progressBar(a, reviewedRun === a.id)}
  <div class="campaign"><div><strong>Daftar tugas</strong><span>${meter.done} / ${meter.total}</span></div>
  ${row(a.interviewed, a.npc, 'Wawancara ' + actor(a.npc), 'npc')}
  ${a.evidences.map((e) => row(e.analyzed, e.station, titleOf(e), e.station)).join('')}
  ${row(reviewedRun === a.id, 'compare', 'Bandingkan bukti', 'journal', sourceOptions(a).length < 2)}
  ${row(false, 'report', 'Kirim laporan', 'report', a.analyzedCount < 2)}</div>
  <button class="button primary full" data-go="${step.target}">${icon(['report', 'journal'].includes(step.target) ? step.target : 'route')}${target}${icon('right')}</button>
  </div>`;
}
let disposeStation;
// Nomor tampilan berubah setiap dialog dibuka atau ditutup. Respons milik
// dialog lama tidak boleh menimpa isi dialog yang sedang dibaca.
function modal(title, eyebrow, html, wide = false) {
  disposeStation?.();
  disposeStation = null;
  $('modal').onkeydown = null;
  if (!modalOpen) mix.cue('open');
  drawers();
  mix.compare(false);
  mix.stopVoice();
  $('modal').classList.remove('speaking', 'notebook');
  currentView++;
  $('toast').hidden = true;
  if (!modalOpen) lastFocus = document.activeElement;
  modalOpen = true;
  $('gameShell').inert = true;
  $('interactHint').hidden = true;
  $('modalTitle').textContent = title;
  $('modalEyebrow').textContent = eyebrow;
  $('modalContent').innerHTML = html;
  $('modal').classList.toggle('wide', wide);
  $('modalBackdrop').hidden = false;
  $('modal').scrollTop = 0;
  $('modalContent').scrollTop = 0;
  $('closeModal').focus({ preventScroll: true });
}
function closeModal() {
  disposeStation?.();
  disposeStation = null;
  $('modal').onkeydown = null;
  mix.compare(false);
  mix.stopVoice();
  currentView++;
  modalOpen = false;
  $('gameShell').inert = false;
  $('modalBackdrop').hidden = true;
  $('toast').hidden = true;
  (lastFocus?.isConnected && lastFocus.getClientRects().length ? lastFocus : $('world')).focus({
    preventScroll: true,
  });
}
function toggleSetting(id, on, title, glyph) {
  const b = $(id);
  b.title = title;
  b.setAttribute('aria-label', title);
  b.setAttribute('aria-pressed', String(on));
  b.innerHTML = icon(glyph);
}
function settings() {
  showAudio();
  const large = local('large') === 'yes',
    labels = local('labels') !== 'off',
    fast = local('fast') === 'yes';
  document.documentElement.classList.toggle('large', large);
  $('markers').classList.toggle('quiet', !labels);
  toggleSetting(
    'labelBtn',
    labels,
    labels ? 'Sembunyikan label objek' : 'Tampilkan label objek',
    labels ? 'eye' : 'hide'
  );
  toggleSetting('soundBtn', mix.enabled(), 'Pengaturan audio', mix.enabled() ? 'sound' : 'mute');
  toggleSetting('fontBtn', large, large ? 'Ukuran teks biasa' : 'Perbesar teks', 'text');
  world.speed = fast ? 2 : 1;
  $('speedBtn').setAttribute('aria-pressed', String(fast));
  $('speedBtn').querySelector('span').textContent = fast ? 'Jalan cepat' : 'Jalan biasa';
}
$('soundBtn').onclick = () => audioPanel(mix, modal, settings);
$('more').onclick = () => {
  const open = $('options').hidden;
  drawers();
  $('options').hidden = !open;
  $('more').setAttribute('aria-expanded', String(open));
};
$('tasks').onclick = () => drawers(expanded());
$('boardBtn').onclick = linkBoard;
$('fold').onclick = () => {
  const show = $('order').hidden;
  $('order').hidden = !show;
  $('fold').textContent = show ? '−' : 'Tujuan +';
  $('fold').setAttribute('aria-expanded', String(show));
  $('fold').setAttribute('aria-label', show ? 'Lipat tujuan' : 'Tampilkan tujuan');
};
$('order').onclick = () => (state.active ? goTo(guidance().target) : showStory());
$('fontBtn').onclick = () => {
  local('large', local('large') === 'yes' ? 'no' : 'yes');
  settings();
};
$('speedBtn').onclick = () => {
  local('fast', local('fast') === 'yes' ? 'no' : 'yes');
  settings();
};
$('labelBtn').onclick = () => {
  local('labels', local('labels') === 'off' ? 'on' : 'off');
  settings();
};
function fullscreenLabel() {
  const full = !!document.fullscreenElement || document.body.classList.contains('windowed');
  toggleSetting(
    'fullBtn',
    full,
    full ? 'Keluar dari layar penuh' : 'Main layar penuh',
    full ? 'shrink' : 'expand'
  );
}
$('fullBtn').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (document.body.classList.contains('windowed'))
      document.body.classList.remove('windowed');
    else await document.documentElement.requestFullscreen();
  } catch {
    document.body.classList.add('windowed');
    toast('Layar penuh ditolak. Kantor memenuhi jendela.');
  }
  fullscreenLabel();
};
document.addEventListener('fullscreenchange', fullscreenLabel);
settings();
function setPasswordVisible(show) {
  $('pass').type = show ? 'text' : 'password';
  toggleSetting(
    'revealPass',
    show,
    show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi',
    show ? 'hide' : 'eye'
  );
}
$('revealPass').onclick = () => setPasswordVisible($('pass').type === 'password');
function authMode(create) {
  register = create;
  setPasswordVisible(false);
  $('displayLabel').hidden = !register;
  $('authForm').elements.displayName.required = register;
  $('authTitle').textContent = create ? 'Daftar investigator' : 'Masuk ke kantor';
  $('authSubtitle').textContent = create
    ? 'Gunakan 3–24 huruf, angka, atau garis bawah untuk nama pengguna.'
    : 'Lanjutkan investigasimu dari jejak terakhir.';
  $('authSubmit').innerHTML = (create ? 'Daftar dan masuk' : 'Masuk') + icon('right');
  $('authSwitchText').textContent = register ? 'Sudah punya akun?' : 'Belum punya akun?';
  $('authToggle').textContent = register ? 'Masuk' : 'Daftar investigator';
  $('pass').autocomplete = register ? 'new-password' : 'current-password';
  $('authError').textContent = '';
}
$('closeModal').onclick = closeModal;
$('modalBackdrop').addEventListener('click', (e) => {
  if (e.target === $('modalBackdrop')) closeModal();
});
window.addEventListener('keydown', (e) => {
  if (termDialog.open || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key.toLowerCase() === 'p' && state && !modalOpen) {
    showMap();
    return;
  }
  if (e.key.toLowerCase() === 'm' && state && !modalOpen) {
    e.preventDefault();
    missions();
    return;
  }
  if (e.key === 'Escape') {
    world.stop();
    if (modalOpen) closeModal();
    else if (expanded() || !$('options').hidden) drawers();
    else {
      document.body.classList.remove('windowed');
      fullscreenLabel();
    }
  }
  if (
    e.key.toLowerCase() === 'j' &&
    state &&
    !modalOpen &&
    !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)
  ) {
    e.preventDefault();
    journal();
  }
  if (modalOpen && e.key === 'Tab') {
    const items = [
        ...$('modal').querySelectorAll('button:not(:disabled),input,textarea,select,a[href]'),
      ].filter((e) => e.offsetParent !== null),
      first = items[0],
      last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
});
window.addEventListener('keydown', (e) => {
  if (!state || modalOpen || termDialog.open || e.ctrlKey || e.metaKey || e.altKey || e.repeat)
    return;
  if (e.key.toLowerCase() === 'b' && state.active) linkBoard();
  if (e.key.toLowerCase() === 't') drawers(expanded());
});
$('missionBtn').onclick = () => state && missions();
$('journalBtn').onclick = () => state && journal();
$('helpBtn').onclick = () => state && help();
$('profileBtn').onclick = () => state && profile();
$('mobileInteract').onclick = () => world.interact();
$('authToggle').onclick = () => authMode(!register);
$('authForm').onsubmit = async (e) => {
  e.preventDefault();
  if ($('authSubmit').disabled) return;
  const f = e.target,
    b = $('authSubmit'),
    isNew = register;
  b.disabled = true;
  $('authToggle').disabled = true;
  $('authError').textContent = '';
  try {
    const user = await api(isNew ? 'register' : 'login', {
      username: f.elements.username.value,
      displayName: f.elements.displayName.value,
      password: f.elements.password.value,
    });
    setState(user, true);
    f.elements.password.value = '';
    $('world').focus();
    // Registrasi langsung membuka sesi pertama akun, termasuk saat penyimpanan browser diblokir.
    setPasswordVisible(false);
    if (isNew) {
      authMode(false);
      showStory();
    } else if (!local('intro-v2-' + state.user.id)) showStory();
    else toast('Selamat datang kembali, ' + state.user.displayName + '.');
  } catch (e) {
    $('authError').textContent = e.message;
  } finally {
    b.disabled = false;
    $('authToggle').disabled = false;
  }
};
$('howTo').onclick = () => state && help();
function missions() {
  if (state)
    folders(
      state,
      modal,
      caseArt,
      finished() ? 'Lihat penutup' : hasBox() ? 'Buka segel merah' : 'Temukan Peti 17'
    );
}
async function interact(o) {
  if (!state) return;
  if (o.id === 'lift') return showMap();
  if (o.id === 'rack') return station('network', 'task');
  if (o.id === 'history') return station('logs', 'task');
  if (o.id === 'backup') return station('files', 'task');
  if (o.id === 'camera') return openCamera();
  if (o.id === 'radio' || o.id === 'manifest') return inspectRoom(o);
  if (o.id === 'board') return missions();
  if (o.kind === 'npc')
    return conversation({
      id: o.id,
      get: () => state,
      modal,
      close: closeModal,
      api,
      update: setState,
      mix,
      pref: local,
      toast,
      goTo,
      guidance,
    });
  if (o.kind === 'station') return station(o.id, o.tab);
  if (!state.active && o.kind === 'report' && state.campaign.complete) return finale('recap');
  if (!state.active) return missions();
  if (o.kind === 'report') verdict();
}
// Semua komputer berbagi status sesi, tetapi jendela yang sudah ditutup
// tidak boleh dibuka kembali oleh respons API lama.
const { station, inspect, loginLab, practiceForm } = createStations({
  api,
  modal,
  mix,
  local,
  world,
  findingCard,
  getState: () => state,
  getView: () => currentView,
  onPower: updateRoute,
  onClose: (cleanup) => {
    disposeStation = cleanup;
  },
});

function afterAnalysis(found) {
  const a = state.active,
    step = guidance();
  const findings = a.findings.filter((f) => f.evidenceId === found.id);
  const next = route(a, step);
  modal(
    'Temuan tercatat',
    `${a.title} / ${a.analyzedCount} dari ${a.evidences.length} bukti`,
    `
 <div class="success-head">${icon('check', 28)} ${escape(found.title)}</div>
 ${findings.map(findingCard).join('')}<p class="step-call">${escape(step.target === 'journal' ? story(a).compare : step.text)}</p>
 <div class="modal-actions">${a.questions[a.npc][found.id] ? `<button class="button secondary" data-travel="${a.npc}">Tunjukkan ke ${actor(a.npc)}</button>` : ''}
 <button class="button primary" ${step.target === 'journal' ? 'data-tab="compare"' : `data-travel="${step.target}"`}>${escape(next)} ${icon('right')}</button></div>`
  );
  mix.cue('stamp');
}
function findingCard(f) {
  const e = state.active?.evidences.find((e) => e.id === f.evidenceId);
  return `<div class="find-card" data-level="${escape(f.severity)}">
  <div class="finding-title"><strong>${escape(f.category)}</strong><span>${escape(riskLabel(f.severity).split(' (')[0])}</span></div>
  <p>${explain(f.explanation)}</p>
  ${e ? `<button class="source-link" data-inspect="${escape(e.id)}">${icon(e.station, 18)}${escape(e.title)} ${icon('next', 16)}</button>` : '<small>Latihan mandiri · Tidak memengaruhi skor kasus</small>'}
 </div>`;
}
function sourceOptions(a) {
  const sources = a.evidences.filter((e) => e.analyzed).map((e) => ({ id: e.id, label: e.title }));
  if (a.interviewed) sources.push({ id: 'witness', label: 'Keterangan ' + actor(a.npc) });
  return sources;
}
async function compareWorkspace(a) {
  const sources = sourceOptions(a),
    host = $('comparison');
  if (!host || sources.length < 2) return;
  const options = sources
    .map((s) => `<option value="${escape(s.id)}">${escape(s.label)}</option>`)
    .join('');
  host.innerHTML = `<div class="compare-grid">${[0, 1].map((i) => `<section><label>Sumber ${i + 1}<select id="compare${i}">${options}</select></label><pre class="raw-evidence"></pre></section>`).join('')}</div><div id="links" role="status"></div>`;
  const selects = [...host.querySelectorAll('select')],
    panes = host.querySelectorAll('pre');
  selects[1].selectedIndex = 1;
  let turn = 0;
  async function source(id) {
    if (id !== 'witness') return (await api('inspect', { evidenceId: id })).raw;
    return a.testimony;
  }
  async function change(event) {
    const batch = ++turn;
    if (selects[0].value === selects[1].value) {
      const swap = selects[event?.target === selects[0] ? 1 : 0];
      swap.selectedIndex = (swap.selectedIndex + 1) % sources.length;
    }
    const links = host.querySelector('#links');
    links.textContent = 'Mencocokkan sumber…';
    panes.forEach((p) => (p.textContent = ''));
    try {
      const texts = await Promise.all(selects.map((s) => source(s.value)));
      // Pengguna dapat mengganti sumber lagi sebelum respons sebelumnya tiba.
      if (batch !== turn || !host.isConnected) return;
      const tokens = compareSources(...texts);
      function paint(token) {
        texts.forEach((t, i) => {
          const parts = t.split(
            /(\b(?:\d{1,3}(?:\.\d{1,3}){3}|(?:PC|S|K|P|AR)-\d+|[QA]\d+|\w+\.\w+(?:\.exe)?|[0-9]{4,}|[a-z]{3,})\b)/gi
          );
          panes[i].innerHTML = parts
            .map((p) => (p.toLowerCase() === token ? `<mark>${escape(p)}</mark>` : escape(p)))
            .join('');
        });
      }
      paint(null);
      links.innerHTML = tokens.length
        ? `<strong>Sorot jejak yang sama</strong><div class="token-row">${tokens.map((t) => `<button data-token="${escape(t)}">${escape(t)}</button>`).join('')}</div>`
        : 'Tidak ada istilah yang sama persis. Bandingkan izin, urutan waktu, dan perbedaan alamat.';
      links.onclick = (event) => {
        const b = event.target.closest('[data-token]');
        if (!b) return;
        const active = b.classList.contains('selected');
        links
          .querySelectorAll('button')
          .forEach((x) => x.classList.toggle('selected', !active && x === b));
        paint(active ? null : b.dataset.token);
      };
    } catch (err) {
      if (batch === turn && host.isConnected) links.textContent = err.message;
    }
  }
  selects.forEach((s) => (s.onchange = change));
  await change();
}
const notesKey = () => `draft-notes-${state.user.id}-${state.active.id}`;
function journal(tab) {
  if (!state) return;
  const a = state.active;
  if (!tab)
    tab =
      guidance().target === 'history'
        ? 'history'
        : state.active?.evidences.every((e) => e.analyzed)
          ? 'compare'
          : 'findings';
  const tabs = [
    ['findings', 'Temuan'],
    ['compare', 'Bandingkan'],
    ['wall', 'Papan'],
    ['talk', 'Saksi'],
    ['notes', 'Catatan'],
    ['history', 'Riwayat'],
  ];
  const nav = `<div class="notebook-tabs">${tabs.map(([k, label]) => `<button data-tab="${k}" class="${tab === k ? 'selected' : ''}" aria-pressed="${tab === k}">${label}</button>`).join('')}</div>`;
  let content = '';
  if (tab === 'wall') return a ? linkBoard() : missions();
  if (tab === 'talk' && a) {
    content =
      '<div class="witnesses">' +
      ['raka', 'sari', 'naya']
        .map(
          (id) =>
            '<button data-travel="' +
            id +
            '"><span class="face ' +
            id +
            '"></span>' +
            actor(id) +
            '</button>'
        )
        .join('') +
      '</div>' +
      (a.desk.turns
        .map(
          (t, i) =>
            '<div class="quote"><strong>' +
            escape(t.prompt) +
            '</strong><p>' +
            actor(t.npc) +
            ' • ' +
            explain(t.reply) +
            '</p><button class="link-action" data-hear="' +
            i +
            '">Dengar ' +
            actor(t.npc) +
            '</button></div>'
        )
        .join('') || '<p>Temui petugas untuk mencatat keterangan.</p>');
  } else if (tab === 'history') {
    content = state.history.length
      ? state.history
          .map(
            (r) =>
              `<div class="history-row"><span class="mint">#${r.id}</span><div><strong>${escape(state.cases.find((c) => c.id === r.case_id)?.title)}</strong><small>${escape(r.completed_at)} UTC · Skor ${r.score}/100</small></div><a class="button secondary" href="api/report?id=${r.id}" download>Laporan TXT ${icon('download', 18)}</a></div>`
          )
          .join('')
      : '<div class="empty-state">Selesaikan satu kasus untuk membuka laporan investigasimu.</div>';
  } else if (!a) {
    content = `<div class="empty-state">${icon('journal', 40)}<p>Belum ada kasus aktif.</p><button class="button primary" data-missions>Buka papan misi</button></div>`;
  } else if (tab === 'notes') {
    const draft = session(notesKey());
    content = `<label>Catatan investigasi<textarea id="notesInput" maxlength="4000" rows="7" placeholder="Tulis hal yang perlu dicocokkan atau pertanyaan untuk saksi…">${escape(draft ?? a.notes)}</textarea></label>
   <small class="muted" id="noteStatus" role="status">${draft !== null ? 'Draf di tab ini belum disimpan ke server.' : 'Simpan ke server agar catatan masuk ke laporan.'}</small>
   <div class="modal-actions"><button class="button primary" data-save-notes>${icon('save')} Simpan catatan</button></div>`;
  } else {
    const step = guidance();
    const next = `<div class="modal-actions">${
      step.target === 'journal'
        ? tab === 'compare'
          ? `<button class="button primary" data-reviewed>Ke Meja Keputusan ${icon('right')}</button>`
          : `<button class="button primary" data-tab="compare">Bandingkan bukti ${icon('right')}</button>`
        : `<button class="button primary" data-travel="${a ? step.target : 'story'}">${escape(a ? route(a, step) : goal(state, hasBox(), finished()))} ${icon('route')}</button>`
    }</div>`;
    if (tab === 'compare') {
      const scene = story(a);
      const quiz =
        scene.quiz && a.analyzedCount === a.evidences.length
          ? `<section class="quiz"><strong>${escape(scene.quiz)}</strong>
     <div>${scene.choices.map((t, i) => `<button data-quiz="${i}">${escape(t)}</button>`).join('')}</div>
     <span role="status" id="quizFeedback">Uji dugaanmu • tidak mengurangi nilai</span></section>`
          : '';
      content =
        `<p>${escape(scene.compare)} ${quiz ? '<button class="jumpQuiz" data-jump>Uji dugaan ↓</button>' : ''}</p>` +
        (sourceOptions(a).length >= 2
          ? '<div id="comparison"></div>'
          : '<div class="info-strip">Catat dua bukti, atau satu bukti dan satu keterangan saksi.</div>') +
        quiz +
        next;
    } else {
      const testimony = a.testimony;
      content = `<div class="spread"><section><div class="caseBookmark">${caseArt(
        state.cases.find((x) => x.id === a.caseId),
        ''
      )}</div><h3>${escape(a.title)}</h3><p>${explain(story(a).hook)}</p>
    ${a.interviewed ? `<details class="testimony"><summary>Keterangan ${actor(a.npc)}</summary>${testimony ? `<p>${explain(testimony)}</p>` : `<button class="button secondary" data-travel="${a.npc}">Temui saksi lagi</button>`}</details>` : ''}
    <button class="link-action" data-tab="wall">${icon('thread')} Buka papan hubungan</button>
    </section><section><p class="source-label">${a.analyzedCount} / ${a.evidences.length} bukti dianalisis</p>
    ${a.findings.map(findingCard).join('')}<p>${explain(step.text)}</p></section></div>${next}`;
    }
  }
  modal(
    'Jurnal kasus',
    a && tab !== 'history' ? a.title : 'Arsip investigasi',
    nav + content,
    ['compare', 'findings'].includes(tab)
  );
  $('modal').classList.add('notebook');
  mix.cue('journal');
  if (tab === 'compare' && a) {
    mix.compare(true);
    compareWorkspace(a);
    const scene = story(a);
    for (const el of document.querySelectorAll('[data-quiz]'))
      el.onclick = (e) => {
        e.stopPropagation();
        const ok = Number(el.dataset.quiz) === scene.correct;
        for (const item of document.querySelectorAll('[data-quiz]'))
          item.classList.remove('right', 'wrong');
        el.classList.add(ok ? 'right' : 'wrong');
        $('quizFeedback').textContent = (ok ? 'Tepat. ' : 'Coba lagi. ') + scene.why;
        mix.cue(ok ? 'clue' : 'retry');
        const dest = document.querySelector('[data-reviewed]') || $('quizFeedback');
        dest.scrollIntoView({ block: 'nearest', behavior: 'instant' });
      };
  }
  if ($('notesInput'))
    $('notesInput').oninput = (e) => {
      const unchanged = e.target.value === (a.notes ?? '');
      const saved = session(notesKey(), unchanged ? null : e.target.value);
      if (unchanged && saved) {
        $('noteStatus').textContent = 'Tidak ada perubahan.';
        return;
      }
      $('noteStatus').textContent = saved
        ? 'Draf di tab ini belum disimpan ke server.'
        : 'Simpan sebelum menutup jurnal.';
    };
}
// Pisahkan draf berdasarkan akun dan percobaan agar pengulangan dimulai bersih.
const draftKey = () => (state ? 'verdict-' + state.user.id + '-' + state.active?.id : '');
function verdict() {
  mix.cue('map');
  const a = state.active;
  if (a.analyzedCount < 2) {
    toast('Analisis minimal dua bukti untuk membuka meja keputusan.');
    return;
  }
  const draft = caseDraft(session(draftKey()), {});
  modal(
    'Susun kesimpulan',
    'MEJA KEPUTUSAN / ' + a.title,
    `
  <div class="info-strip"><strong>${escape(story(a).hook)}</strong><br>Pilih jawaban, centang bukti yang mendukungnya, lalu tentukan tindakanmu.</div>
  ${session(notesKey()) !== null ? '<div class="note-alert">Draf catatan akan ikut disimpan saat kamu mengirim keputusan. <button class="link-action" data-tab="notes">Buka catatan</button></div>' : ''}
  <form id="verdictForm">
    <label>Keputusan<select id="verdictSelect" required>
      <option value="">Pilih kesimpulan…</option>
      <option value="CONFIRMED">Terkonfirmasi — insiden terbukti</option>
      <option value="SUSPICIOUS">Mencurigakan — perlu pemeriksaan lanjutan</option>
      <option value="INSUFFICIENT_EVIDENCE">Bukti tidak cukup — indikasi belum jelas</option>
    </select></label>
    <div class="objective-label">BUKTI PENDUKUNG</div>
    ${a.evidences
      .filter((e) => e.analyzed)
      .map(
        (e, i) => `<div class="citation">
      <input type="checkbox" name="citation" id="citation-${i}" value="${escape(e.id)}" ${Array.isArray(draft.citations) && draft.citations.includes(e.id) ? 'checked' : ''}>
      <span><label for="citation-${i}">${escape(titleOf(e))}</label>
        <small>${explain(a.findings.find((f) => f.evidenceId === e.id)?.explanation)}</small></span></div>`
      )
      .join('')}
    <details><summary>Panduan menulis</summary>${conclusionGuide}</details>
    ${
      a.desk.links.some((l) => l.cite)
        ? '<div class="info-strip">Dugaan dari papan' +
          a.desk.links
            .filter((l) => l.cite)
            .map((l) => '<p>' + relationship(a.pins, l) + '</p>')
            .join('') +
          '</div>'
        : ''
    }
    ${a.actions?.length ? '<label>Tindakan<select id="decisionAction" required><option value="">Pilih tindak lanjut…</option>' + a.actions.map((t) => '<option>' + escape(t) + '</option>').join('') + '</select></label>' : ''}
    <label>Tulis alasanmu (30–2.000 karakter)<small>${escape(story(a).reason)}</small>
      <textarea id="reasonInput" aria-describedby="conclusionSteps" minlength="30" maxlength="2000" required rows="5" placeholder="Apa yang sudah terbukti? Apa yang masih perlu diperiksa?">${escape(draft.reason)}</textarea>
    </label>
    <details><summary>Cara menghitung skor</summary>
      <p>Analisis bukti: 30 poin. Rujukan: 15. Wawancara: 5. Keputusan: 35. Konsep dalam alasan: 15. Sistem menilai konsep berdasarkan kata kunci.</p>
    </details>
    <p class="muted">Setelah dikirim, keputusan ini tidak bisa diubah. Kamu bisa mengulang kasus dari Papan misi.</p>
    <div id="verdictError" class="form-error" role="alert"></div>
    <div class="modal-actions"><button class="button secondary" type="button" data-tab="findings">Tinjau jurnal</button>
      <button class="button primary" type="submit">Kirim keputusan →</button></div>
  </form>`
  );
  $('verdictSelect').value = draft.verdict || '';
  if ($('decisionAction')) $('decisionAction').value = draft.action || '';
  const saveDraft = () => {
    try {
      sessionStorage.setItem(
        draftKey(),
        JSON.stringify({
          ...attempt(a),
          action: $('decisionAction')?.value || '',
          verdict: $('verdictSelect').value,
          reason: $('reasonInput').value,
          citations: [...document.querySelectorAll('[name=citation]:checked')].map((e) => e.value),
        })
      );
    } catch {}
  };
  $('verdictForm').oninput = saveDraft;
  $('verdictForm').onchange = saveDraft;
  $('verdictForm').onsubmit = async (e) => {
    e.preventDefault();
    const form = e.target,
      btn = form.querySelector('[type=submit]');
    if (btn.disabled) return;
    const citations = [...form.querySelectorAll('[name=citation]:checked')].map((e) => e.value);
    const errorArea = $('verdictError');
    if (!citations.length) {
      errorArea.textContent = 'Centang setidaknya satu bukti pendukung.';
      return;
    }
    const decision = {
      ...attempt(a),
      action: $('decisionAction')?.value || '',
      verdict: $('verdictSelect').value,
      reason: $('reasonInput').value,
      citations,
    };
    const key = draftKey(),
      noteKey = notesKey(),
      notes = session(noteKey),
      view = currentView;
    btn.disabled = true;
    try {
      if (notes !== null) {
        const updated = await api('notes', { notes, runId: a.id });
        if (session(noteKey) === notes) session(noteKey, null);
        setState(updated);
        if (view !== currentView) return;
      }
      const before = state.cases;
      const current = chapterFor(state);
      const r = await api('submit', decision);
      session(key, null);
      session(noteKey, null);
      setState(r.state);
      result(r, before, decision.reason, current);
    } catch (e) {
      if (view === currentView) errorArea.textContent = e.message;
      else toast(e.message);
    } finally {
      btn.disabled = false;
    }
  };
}
function result(r, before, reason, current) {
  const v = r.result;
  const unlocked = state.cases.find(
    (c) => c.unlocked && before.some((x) => x.id === c.id && !x.unlocked)
  );
  const completed = state.cases.every((c) => c.bestScore >= state.passScore);
  const summary = !v.passed
    ? 'Perlu investigasi ulang'
    : unlocked
      ? 'Kasus berikutnya terbuka'
      : completed
        ? 'Semua kasus tuntas'
        : 'Investigasi lulus';
  mix.cue(r.firstFinish ? 'campaign' : v.passed ? 'passed' : 'failed');
  modal(
    r.firstFinish ? 'Lima laporan selesai' : v.passed ? 'Kasus selesai' : 'Perlu ditinjau',
    'Hasil investigasi #' + r.runId,
    `
  ${v.passed && (unlocked || r.firstFinish) ? chapterResult(unlocked, current, hasBox()) : ''}
  <div class="outcome"><div class="face player ${v.passed ? '' : 'react'}"></div><div><strong>${summary}</strong><p>${escape(r.ending)}</p></div></div>
   <details class="grading" ${v.passed ? '' : 'open'}><summary>Nilai ${v.score}/100 · Lihat ulasan</summary>${evaluationHtml(v, reason)}</details>
<p class="muted">${v.passed ? 'Laporan tersimpan di jurnal.' : 'Ulangi kasus dari papan misi.'} XP bertambah saat skor terbaik meningkat.</p>
  <div class="modal-actions">
   <a class="button secondary" href="api/report?id=${r.runId}" download>${icon('download')} Unduh laporan TXT</a>
   <button class="button primary" data-missions>Papan misi ${icon('right')}</button>
  </div>`,
    true
  );
}
function finale(page) {
  if (page === 'office') return closeModal();
  if (page === 'badges')
    return modal('Pencapaian', 'Profil • Unit Forensik Digital', achievements(state), true);
  if (page === 'recap' && state.campaign.complete) {
    modal('Seluruh kasus tuntas', 'CyberCase • Unit Forensik Digital', victory(state), true);
    countScore($('campaignScore'), state.campaign.total);
  }
}
function profile() {
  modal(
    'Identitas investigator',
    'Profil personel',
    (finished() ? '<div class="promotion">Ketua Operasi · Segel Merah</div>' : '') +
      personnel(state) +
      '<button class="button secondary" data-operation="story">Operasi Segel Merah →</button>'
  );
}
function tutorial(step = 1) {
  const page = tutorialPage(step, !!state.active);
  modal(page.title, `TUTORIAL · ${step} / 3`, page.html);
}
function help() {
  const a = state.active,
    step = guidance();
  modal(
    'Cara bermain',
    a ? a.title : 'Operasi Segel Merah',
    `
  <p>${escape(a ? story(a).hook : 'Uji tuduhan terhadap Sari. Kumpulkan lima laporan dan amankan surat di Peti 17.')}</p>
  <button class="button primary" data-travel="${step.target}">${escape(route(a, step))} →</button>
  <p><b>Jalan</b> · WASD atau klik lantai. <b>E</b> · Gunakan benda. <b>P</b> · Peta. <b>Esc</b> · Tutup.</p>
  <p>Klik monitor lalu pilih <b>Bukti kasus</b>. Untuk menyalakan CCTV, buka <b>Pasang kabel</b> di Terminal Jaringan.</p>
  <button class="button secondary" data-travel="rack">Pasang kabel →</button>
  <details><summary>Langkah investigasi</summary><ol class="guide-steps">
    <li><strong>Tanya saksi.</strong> Klik pertanyaan atau tekan nomor pilihan. Sesudah mendengar jawabannya, klik tombol kuning untuk melanjutkan.</li>
    <li><strong>Cari tiga bukti.</strong> Klik nama bukti. Coba pilih baris yang penting, lalu tekan <b>Analisis &amp; catat temuan</b>. Kamu boleh kembali ke saksi untuk menanyakan bukti itu.</li>
    <li><strong>Bandingkan.</strong> Baca dua catatan berdampingan. Apa yang sama? Apa yang berbeda? Papan hubungan dan latihan boleh dilewati.</li>
    <li><strong>Putuskan.</strong> Pilih kesimpulan, centang bukti, pilih tindakan dan tulis alasan. Skor ${state.passScore} membuka kasus berikutnya.</li>
  </ol>
  </details>
  <button class="button secondary" data-tour="1">Coba latihan singkat</button>
  <p>Lulus semua ${state.cases.length} kasus untuk membuka sertifikat di profil. Predikat mengikuti rata-rata nilai terbaik. Mulai 80 mendapat Sangat Baik, 90 Istimewa, dan 100 Sempurna.</p>
  <details><summary>Kamus forensik</summary>
  <div class="glossary">${Object.keys(glossary).map(explain).join(' ')}</div></details>
  <p class="muted">Semua kejadian kasus menggunakan waktu Jakarta (WIB). Latihan tidak mengubah skor kasus.</p>`
  );
}
$('modalContent').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || b.matches('[type=submit],#sampleData,[data-term],[data-token],[data-line]')) return;
  action(b, async () => {
    if (b.dataset.operation === 'rescue') return rescue();
    if (b.dataset.operation === 'finish') return finishStory();
    if (b.dataset.operation === 'story') return showStory();
    if (b.dataset.room) {
      closeModal();
      enterRoom(b.dataset.room);
      return;
    }
    if (
      b.dataset.travel === 'camera' &&
      world.roomId === 'studio' &&
      world.nearest()?.id === 'camera'
    ) {
      openCamera();
      return;
    }
    if (b.dataset.travel) {
      goTo(b.dataset.travel, b.hasAttribute('data-tech'));
      return;
    }
    if (b.dataset.start) {
      if (state.active?.caseId !== b.dataset.start)
        setState(await api('start', { caseId: b.dataset.start }));
      mix.cue('mission');
      goTo(guidance().target);
    } else if (b.dataset.finale) finale(b.dataset.finale);
    else if (b.hasAttribute('data-jump')) {
      document.querySelector('[data-quiz]').focus({ preventScroll: true });
      document.querySelector('.quiz').scrollIntoView({ block: 'center' });
    } else if (b.dataset.hear !== undefined) {
      const t = state.active.desk.turns[Number(b.dataset.hear)];
      if (b.dataset.playing === 'yes') {
        mix.stopVoice();
        b.dataset.playing = '';
        b.textContent = 'Dengar ' + actor(t.npc);
        return;
      }
      for (const el of document.querySelectorAll('[data-hear]')) {
        el.dataset.playing = '';
        el.textContent = 'Dengar ' + actor(state.active.desk.turns[Number(el.dataset.hear)].npc);
      }
      mix.speak(t.npc, t.reply, (msg) => {
        const playing = msg === 'Berbicara' || msg === 'Suara peramban';
        b.dataset.playing = playing ? 'yes' : '';
        b.textContent = playing ? 'Hentikan' : msg || 'Dengar ' + actor(t.npc);
      });
    } else if (b.dataset.tour) {
      const step = b.dataset.tour;
      if (step === 'exit') closeModal();
      else if (step === 'missions') missions();
      else if (step === 'retry')
        $('tourFeedback').textContent =
          'FAILED berarti percobaan masuk gagal. Coba pilih baris lainnya.';
      else tutorial(Number(step));
    } else if (b.hasAttribute('data-reviewed')) {
      reviewedRun = state.active.id;
      try {
        sessionStorage.setItem(reviewKey(), 'yes');
      } catch {}
      renderQuest();
      goTo('report');
    } else if (b.dataset.loginLab) loginLab();
    else if (b.dataset.practice) practiceForm(b.dataset.practice);
    else if (b.dataset.practiceInspect) await inspect(b.dataset.practiceInspect, true);
    else if (b.dataset.practiceAnalyze) {
      const output = $('analysis'),
        view = currentView;
      const findings = await api('practice/analyze', { evidenceId: b.dataset.practiceAnalyze });
      if (currentView !== view) return;
      output.innerHTML = findings.map(findingCard).join('');
      output.scrollIntoView({ block: 'nearest' });
    } else if (b.dataset.inspect) await inspect(b.dataset.inspect);
    else if (b.dataset.analyze) {
      const found = state.active.evidences.find((e) => e.id === b.dataset.analyze);
      if (!found.analyzed) {
        const indicators = [...$('modalContent').querySelectorAll('[name=indicator]:checked')].map(
          (el) => el.value
        );
        const view = currentView;
        setState(
          await api('analyze', { evidenceId: found.id, indicators, runId: state.active.id })
        );
        if (view === currentView) afterAnalysis(found);
        return;
      }
      journal();
    } else if (b.dataset.station) {
      // Kembali ke tab asal jika investigator masih di meja yang sama.
      if (world.nearest()?.id === b.dataset.station) station(b.dataset.station, b.dataset.return);
      else goTo(b.dataset.station);
    } else if (b.dataset.tab) journal(b.dataset.tab);
    else if (b.hasAttribute('data-save-notes')) {
      const field = $('notesInput'),
        value = field.value,
        key = notesKey();
      field.readOnly = true;
      try {
        setState(await api('notes', { notes: value, runId: state.active.id }));
        if (session(key) === value) session(key, null);
        if ($('noteStatus')) $('noteStatus').textContent = 'Tersimpan di server.';
        mix.cue('saved');
        toast('Catatan investigasi tersimpan.');
      } finally {
        field.readOnly = false;
      }
    } else if (b.hasAttribute('data-missions')) missions();
    else if (b.hasAttribute('data-logout')) {
      await savePosition();
      await api('logout', {});
      resetSession();
    }
  });
});
api('state')
  .then((s) => {
    if (!state) {
      setState(s, true);
      if (!local('intro-v2-' + s.user.id)) showStory();
    }
  })
  .catch((e) => {
    if (e.status !== 401) $('authError').textContent = e.message;
  });
