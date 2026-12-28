import { World, OBJECTS } from '../world.js?v=03';
import { W, H, createFloor } from '../navigation.js?v=v2';
import layout from '../office.json?v=office5' with { type: 'json' };
import { marker } from '../office.js?v=v2';
import { follow } from '../camera.js?v=v2';
import { icon, decorate } from '../icons.js';
import { chapters, scenes, locations, locationOf, canVisit, clues, labels } from './story.js';
import { view, transition } from './scenes.js';
import * as audio from './audio.js';
import { bindPuzzle } from './puzzles.js';

const $ = (id) => document.getElementById(id),
  panel = $('panel'),
  form = $('authForm');
let state,
  register = false,
  busy = false,
  traveling = false,
  toastTimer,
  lastFoot = 0,
  alreadyStarted = false;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const scene = () => scenes[state.step];
const target = () => scene()[0];
const rank = () =>
  state.step === 'end'
    ? 'Analis Respons Insiden'
    : state.chapter >= 4
      ? 'Analis Insiden'
      : 'Analis Junior';
const objective = () =>
  `<small>${state.chapter ? 'Chapter ' + state.chapter : 'Prolog'}　 /　 ${locations[locationOf(target())]}</small><strong>${labels[target()]}</strong>　${scene()[2]} →`;
const chapterHeading = () =>
  state.chapter ? 'Chapter ' + state.chapter + ' · ' + chapters[state.chapter] : 'Prolog';
const proceed = '<button data-nav="next" class="go">Ke tujuan　→</button>';
function toast(text) {
  $('toast').textContent = text;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($('toast').hidden = true), 3100);
}

async function api(route, data) {
  const res = await fetch(
    'api/' + route,
    data
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        }
      : { cache: 'no-store' },
  );
  const value = await res.json();
  if (!res.ok) throw Object.assign(Error(value.error), { status: res.status });
  return value;
}
decorate();
const world = new World($('world'), {
  blocked: () => panel.open || busy || traveling || !state,
  interact: use,
  toast,
  room() {},
  move: drawPlayer,
  hint(o) {
    const hint = $('interactHint');
    hint.hidden = !o || panel.open;
    if (hint.dataset.target === (o?.id || '')) return;
    hint.dataset.target = o?.id || '';
    if (o) hint.querySelector('span').textContent = labels[o.id];
    $('mobileInteract').textContent = o ? labels[o.id] : 'Interaksi';
    for (const el of $('markers').children)
      el.classList.toggle('in-reach', el.dataset.go === o?.id);
  },
});
// Raka dan Naya menjaga ruang masing-masing. Hilangkan pula penghalang lama mereka.
const officeTeam = OBJECTS.filter((o) => !['raka', 'naya'].includes(o.id));
const quietOffice = officeTeam.filter((o) => o.id !== 'sari');
const { raka, naya, ...obstacles } = layout.obstacles;
const staffedFloor = createFloor({ ...layout, obstacles });
const { sari, ...emptySpace } = obstacles;
const quietFloor = createFloor({ ...layout, obstacles: emptySpace });
world.speed = 1.6;
const camera = follow($('office'), world.player);
function drawPlayer(p) {
  camera.move();
  const pin = $('playerPin');
  pin.style.left = (100 * p.x) / W + '%';
  pin.style.top = (100 * (p.y - 101)) / H + '%';
  for (const el of $('markers').children) {
    const pos = marker(world.objects.find((o) => o.id === el.dataset.go));
    el.classList.toggle(
      'behind-player',
      Math.abs(pos.x - p.x) < 78 && Math.abs(pos.y - p.y + 39) < 56,
    );
  }
  if (p.moving && performance.now() - lastFoot > 235) {
    lastFoot = performance.now();
    audio.cue('step');
  }
}
function refresh() {
  // Sari sedang mencari kopi saat alarm pertama berbunyi.
  const away = state.index < 5;
  world.officeObjects = away ? quietOffice : officeTeam;
  world.officeFloor = away ? quietFloor : staffedFloor;
  world.quest = locationOf(target()) === world.roomId ? target() : 'lift';
  world.modules = new Set(state.index >= 20 ? ['rack'] : []);
  world.completed = state.step === 'end';
  $('clock').textContent = scene()[1];
  $('playerName').textContent = state.name;
  $('playerRank').textContent = rank();
  $('order').innerHTML = objective();
  $('markers').innerHTML = world.objects
    .map((o) => {
      const { x, y } = marker(o);
      const ic = o.icon ?? (o.kind === 'lift' ? 'route' : o.kind === 'npc' ? 'npc' : o.id);
      return `<button class="map-pin ${o.kind} ${world.quest === o.id ? 'destination' : ''}" data-go="${o.id}" style="left:${(100 * x) / W}%;top:${(100 * y) / H}%" aria-label="Menuju ${labels[o.id]}">${icon(ic, 17)}<span>${labels[o.id]}</span></button>`;
    })
    .join('');
  drawPlayer(world.player);
  world.draw();
}
function close() {
  if (busy) return;
  audio.stopVoice();
  panel.close();
  world.stop();
  $('world').focus({ preventScroll: true });
}
function modal(tag, title, html, cls = '') {
  world.stop();
  $('toast').hidden = true;
  $('interactHint').hidden = true;
  panel.className = 'scene ' + cls;
  panel.innerHTML = `<header><div><small>${tag}</small><h2 id="sceneTitle">${title}</h2></div><button data-nav="exit" aria-label="Kembali ke ruangan">${icon('close')}</button></header><div class="inside">${html}<div id="feedback" role="status"></div></div>`;
  if (!panel.open) panel.showModal();
  if (panel.querySelector('[data-voice]') && audio.enabled) {
    panel
      .querySelector('header button')
      .insertAdjacentHTML(
        'beforebegin',
        '<button data-nav="repeat" aria-label="Putar ulang dialog" title="Putar ulang dialog">' +
          icon('sound', 18) +
          '</button>',
      );
  }
  panel.scrollTop = 0;
  audio.speak(panel);
}
panel.oncancel = (e) => {
  e.preventDefault();
  close();
};
function hint(text) {
  $('feedback').textContent = text;
  $('feedback').scrollIntoView({ block: 'nearest' });
  audio.cue('miss');
}
function play() {
  const [station, time, goal] = scene();
  const chapter = chapterHeading();
  modal(
    `${chapter} · ${time}　 /　 ${labels[station]}`,
    state.step === 'night' ? 'Sesi Kedua' : state.step === 'end' ? 'Piket selesai' : goal,
    view(state),
    state.step,
  );
  bindPuzzle(panel, state, answer, hint);
}
async function travel(id, goAfter = false) {
  if (traveling || busy || !canVisit(id, state.index)) return;
  close();
  traveling = true;
  audio.cue('lift');
  $('transit').innerHTML =
    `<small>UNIVERSITAS ARUNIKA　 /　 LIFT</small><b>${locations[id]}</b><i></i>`;
  $('transit').hidden = false;
  await wait(360);
  world.enter(id);
  refresh();
  await wait(580);
  traveling = false;
  $('transit').hidden = true;
  if (goAfter) go(target());
}
function go(id) {
  if (busy || traveling || !state) return;
  close();
  if (id === target() && locationOf(id) !== world.roomId) return travel(locationOf(id), true);
  const obj = world.objects.find((o) => o.id === id);
  if (!obj) return;
  world.go(obj.x, obj.y, obj);
}
function use(o) {
  if (o.id === 'lift') return lift();
  if (o.id === 'board') return journal();
  if (o.id === target()) return play();
  const info = {
    logs: 'Riwayat masuk lab tersimpan di sini. Keyboard ada di depan monitor.',
    files: 'Meja ini membandingkan versi berkas dan kolom yang berubah.',
    network: 'Peta jaringan memperlihatkan server kampus dan gerbang bank.',
    report: 'Tim keuangan memeriksa perubahan resmi di sini sebelum portal dibuka.',
    sari:
      state.index < 5
        ? 'Aku mengurus beasiswa di loket. Ada peringatan dari lab?'
        : 'Aku jaga loket. Kabari aku kalau butuh tanda terima.',
    naya: 'Aku pantau kamera ruang rak. Radio di kiri terhubung langsung ke Raka.',
    raka: 'Aku jaga server lama tetap terpisah. Rak di tengah untuk pemulihan.',
    radio: 'Sambungan suara ke Raka di ruang server.',
    camera: 'Pantauan kamera ruang server.',
    manifest: 'Waktu penyimpanan kedua arsip.',
    backup: 'Pembaca salinan terpisah.',
    history: 'Jurnal perubahan yang diselamatkan dari server.',
    rack: 'Panel kabel server pengganti.',
  };
  modal(
    locations[world.roomId],
    labels[o.id],
    `<p>${info[o.id]}</p><div class="next">${objective()}</div>${proceed}`,
  );
}
function journal() {
  const entries = clues.filter(([i]) => i <= state.index).reverse();
  modal(
    'Bukti tersimpan　 /　 ' + entries.length,
    'Jurnal insiden',
    `<div class="next">${objective()}</div>${proceed}` +
      (entries
        .map(
          ([, time, title, text]) =>
            `<article><small>${time}</small><b>${title}</b><p>${text}</p></article>`,
        )
        .join('') || '<p>Temuan pertama akan tercatat di sini.</p>'),
  );
}
function board() {
  modal(
    'Universitas Arunika　 /　 ' + rank(),
    'Sesi Kedua',
    chapters
      .map((title, i) => {
        const locked = i > state.chapter,
          active = i === state.chapter && state.step !== 'end';
        return `<div class="record ${active ? 'focus' : ''}">${icon(locked ? 'lock' : active ? 'target' : 'check')}<b>${i ? 'Chapter ' + i : 'Prolog'}</b>${locked ? 'Terkunci' : title}</div>`;
      })
      .join('') + `<div class="next">${objective()}</div>${proceed}`,
  );
}
function lift() {
  modal(
    'Lift　 /　 ' + locations[world.roomId],
    'Pilih ruangan',
    Object.entries(locations)
      .map(([id, name]) => {
        const open = canVisit(id, state.index);
        return `<button class="row" data-room="${id}" ${!open || world.roomId === id ? 'disabled' : ''}>${icon(open ? 'route' : 'lock')} ${name}<small>${!open ? (id === 'studio' ? 'Setelah isolasi' : 'Setelah memilih salinan') : id === world.roomId ? 'Di sini' : locationOf(target()) === id ? 'Tujuan saat ini' : 'Masuk'}</small></button>`;
      })
      .join('') + proceed,
  );
}
function options() {
  modal(
    'Piket malam　 /　 ' + rank(),
    'Pengaturan',
    `<button class="row" data-nav="audio">${icon(audio.enabled ? 'sound' : 'mute')} Suara ${audio.enabled ? 'aktif' : 'mati'}</button><button class="row" data-nav="speed">${icon('speed')} Jalan ${world.speed === 1 ? 'biasa' : 'cepat'}</button><button class="row" data-nav="logout">${icon('back')} Keluar akun</button><p>Setiap langkah yang benar tersimpan otomatis.</p>`,
  );
}
function help() {
  modal(
    'Kendali',
    'Cara bermain',
    `<p>Klik tujuan kuning untuk berjalan dan membuka perangkat. Atau gunakan WASD dan tekan E saat nama perangkat muncul.</p><p>J membuka jurnal. P membuka lift. Esc kembali ke ruangan.</p><div class="next">${objective()}</div>${proceed}`,
  );
}
function toggle() {
  audio.toggle();
  soundIcon();
}
function soundIcon() {
  $('quickSound').innerHTML = icon(audio.enabled ? 'sound' : 'mute');
  $('quickSound').setAttribute('aria-pressed', audio.enabled);
  $('quickSound').setAttribute('aria-label', audio.enabled ? 'Matikan suara' : 'Aktifkan suara');
}
async function answer(action) {
  if (busy || traveling || !panel.open) return;
  const previous = state;
  busy = true;
  panel.setAttribute('aria-busy', 'true');
  try {
    const { score, step } = state;
    state = await api('incident', { score, step, action });
    refresh();
    const change = transition(previous.step),
      chapterDone = state.chapter > previous.chapter && previous.chapter > 0;
    const victory = chapterDone || ['switch', 'dawn', 'restore'].includes(step);
    audio.cue(
      step === 'night'
        ? 'one'
        : step === 'paper'
          ? 'alert'
          : victory
            ? 'chapter'
            : step === 'inputs' || step === 'outputs'
              ? 'plug'
              : 'win',
    );
    if (step === 'restore') setTimeout(() => audio.cue('one'), 1550);
    if (change) {
      const [title, what, quote = ''] = change;
      const start =
        previous.chapter !== state.chapter
          ? '<b class="chapterName">' + chapterHeading() + '</b>'
          : '';
      const tag = chapterDone
        ? `Chapter ${previous.chapter} selesai　 ✓`
        : step === 'paper'
          ? 'Peringatan　 /　 LAB-07'
          : step === 'switch'
            ? 'Chapter 5 selesai　 ✓'
            : 'Jurnal diperbarui　 ✓';
      modal(
        tag,
        title,
        `<p>${what}</p>${quote}${start}<div class="next">${objective()}</div>${proceed}`,
        victory ? 'victory' : '',
      );
    } else if (target() === scenes[previous.step][0] || previous.step === 'night') play();
    else {
      busy = false;
      close();
      toast('Tersimpan　 ✓　 ' + labels[target()] + ' → ' + scene()[2]);
    }
  } catch (err) {
    if (err.status === 401) return loginScreen();
    if (err.status === 409) {
      try {
        state = await api('incident');
      } catch (refreshError) {
        hint('Periksa koneksi, lalu muat ulang halaman.');
        return;
      }
      refresh();
      modal(
        'Titik simpan',
        'Progres sudah berubah',
        `<div class="next">${objective()}</div>${proceed}`,
      );
    } else hint(err.message || 'Belum tersimpan. Coba lagi.');
  } finally {
    busy = false;
    panel.removeAttribute('aria-busy');
  }
}

panel.addEventListener('click', async (e) => {
  const button = e.target.closest('button');
  if (!button || busy) return;
  if (button.dataset.room) return travel(button.dataset.room);
  switch (button.dataset.nav) {
    case 'exit':
      close();
      break;
    case 'repeat':
      audio.unlock();
      audio.speak(panel);
      break;
    case 'begin':
      audio.unlock();
      play();
      break;
    case 'next':
      go(target());
      break;
    case 'audio':
      toggle();
      options();
      break;
    case 'speed':
      world.speed = world.speed === 1 ? 1.6 : 1;
      options();
      break;
    case 'logout':
      try {
        await api('logout', {});
        location.reload();
      } catch {
        hint('Belum bisa keluar. Periksa koneksi.');
      }
      break;
  }
});
$('markers').onclick = (e) => {
  const b = e.target.closest('[data-go]');
  if (b) go(b.dataset.go);
};
$('order').onclick = () => go(target());
$('fold').onclick = () => {
  $('order').hidden = !$('order').hidden;
  $('fold').textContent = $('order').hidden ? '+' : '−';
  $('fold').setAttribute('aria-expanded', !$('order').hidden);
};
$('interactHint').onclick = $('mobileInteract').onclick = () => world.interact();
$('missionBtn').onclick = board;
$('journalBtn').onclick = journal;
$('howTo').onclick = help;
$('more').onclick = $('profileBtn').onclick = options;
$('mapBtn').onclick = lift;
$('quickSound').onclick = toggle;
$('zoomBtn').onclick = () => camera.toggle();
$('fullBtn').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    toast('Layar penuh tidak tersedia.');
  }
};
window.addEventListener('keydown', (e) => {
  if (!state || panel.open || traveling || busy || e.repeat || e.ctrlKey || e.metaKey || e.altKey)
    return;
  ({ j: journal, m: board, p: lift, t: () => go(target()), escape: options })[
    e.key.toLowerCase()
  ]?.();
});
function enableAudio() {
  if (alreadyStarted || !state || !audio.enabled) return;
  alreadyStarted = true;
  audio.unlock();
  if (panel.open) audio.speak(panel);
}
for (const evt of ['pointerdown', 'keydown']) window.addEventListener(evt, enableAudio, true);

function loginScreen() {
  panel.close();
  audio.stopVoice();
  state = null;
  world.enabled = false;
  world.stop();
  $('gameShell').hidden = true;
  $('authScreen').hidden = false;
  form.reset();
}
async function resume() {
  state = await api('incident');
  $('authScreen').hidden = true;
  $('gameShell').hidden = false;
  world.enabled = true;
  world.enter(locationOf(target()), state.chapter === 0 ? { x: 232, y: 480 } : undefined);
  refresh();
  soundIcon();
  if (state.step === 'night' && !alreadyStarted && audio.enabled) {
    modal(
      'CyberCase　 /　 Universitas Arunika',
      'Sesi Kedua',
      `<div class="sky"><b>01:58</b><small>Piket malam pertama</small></div><p>Sebelum pukul 06.00, pastikan daftar beasiswa 1.200 mahasiswa aman dikirim ke bank.</p><button class="go" data-nav="begin">${icon('sound')} Mulai cerita</button><small>Dengan dialog suara dan teks · Tanpa batas waktu</small>`,
      'startScreen',
    );
  } else if (state.chapter === 0 || ['end', 'dawn'].includes(state.step)) play();
  else
    modal(
      'Lanjut piket　 /　 ' + scene()[1],
      chapters[state.chapter],
      `<div class="next">${objective()}</div>${proceed}`,
    );
}
$('authToggle').onclick = () => {
  register = !register;
  $('displayLabel').hidden = !register;
  form.elements.displayName.required = register;
  $('authTitle').textContent = register ? 'Mulai piket pertama' : 'Masuk ke kantor';
  $('authSubtitle').textContent = register
    ? 'Buat akun analis Universitas Arunika.'
    : 'Lanjut dari titik simpan terakhir.';
  $('authSubmit').textContent = register ? 'Daftar dan mulai' : 'Masuk';
  $('authToggle').textContent = register ? 'Masuk' : 'Daftar investigator';
  $('authSwitchText').textContent = register ? 'Sudah punya akun?' : 'Belum punya akun?';
  $('authError').textContent = '';
  $('pass').autocomplete = register ? 'new-password' : 'current-password';
};
$('revealPass').onclick = () => {
  $('pass').type = $('pass').type === 'password' ? 'text' : 'password';
};
form.onsubmit = async (e) => {
  e.preventDefault();
  audio.unlock();
  alreadyStarted = true;
  $('authSubmit').disabled = true;
  $('authError').textContent = '';
  try {
    await api(register ? 'register' : 'login', Object.fromEntries(new FormData(form)));
    form.reset();
    await resume();
  } catch (err) {
    $('authError').textContent = err.message;
  } finally {
    $('authSubmit').disabled = false;
  }
};
resume().catch((e) => {
  loginScreen();
  if (e.status !== 401) $('authError').textContent = e.message;
});
