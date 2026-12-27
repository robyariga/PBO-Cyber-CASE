import { chapters } from './operation.js?v=v2';
import { route, story, titleOf, contextNote } from './path.js?v=gerak5';
import { greetings } from './greetings.js?v=gerak5';
import { escape, explain, dialogueWords, wordDelay } from './guide.js?v=gerak5';
import { attempt } from './desk.js?v=gerak5';
import { icon } from './icons.js?v=gerak5';

const $ = (id) => document.getElementById(id);
const crew = { raka: 'Raka', sari: 'Sari', naya: 'Naya' };
const badges = {
  link: ['Benang merah', 'Hubungkan dua simpul di papan.'],
  crew: ['Tiga suara', 'Wawancarai ketiga petugas dalam satu kasus.'],
  report: ['Arsip utuh', 'Rujuk semua bukti dalam satu laporan.'],
};
export const rank = (lv) =>
  ['Kadet', 'Analis junior', 'Analis forensik', 'Investigator utama', 'Inspektur', 'Kepala unit'][
    lv - 1
  ] || 'Kepala unit ' + lv;
export const notifyAwards = (s, prev, mix, toast) => {
  if (!prev || s.user.id !== prev.user.id) return;
  const names = s.awards.filter((k) => !prev.awards.includes(k)).map((k) => badges[k][0]);
  if (s.progress.level > prev.progress.level) names.push(rank(s.progress.level));
  if (names.length)
    setTimeout(() => {
      mix.cue('rank');
      toast('Diraih • ' + names.join(' / '));
    }, 600);
};
export function personnel(s) {
  const p = s.progress,
    a = s.active;
  const counts = {
    link: [a?.desk.links.length || 0, 1],
    crew: [new Set(a?.desk.turns.map((t) => t.npc)).size, 3],
    report: [a?.analyzedCount || 0, a?.evidences.length || 0],
  };
  return `<div class="identity"><div class="face player"></div><div><h3>${escape(s.user.displayName)}</h3>
  <p>${rank(p.level)} • Level ${p.level} • ${p.xp} / ${s.maxXp} XP</p>
  <progress value="${p.xp}" max="${s.maxXp}"></progress>
  <div>${s.cases.filter((c) => c.bestScore >= s.passScore).length} dari ${s.cases.length} kasus lulus</div></div></div>
  ${Object.entries(badges)
    .map(([k, [name, desc]]) => {
      let done = s.awards.includes(k),
        [n, max] = counts[k];
      return `<div class="badge ${done ? 'earned' : ''}">${icon(done ? 'check' : 'lock', 26)}<div><strong>${name}</strong><p>${desc}</p></div><small>${done ? 'Diraih' : max ? (k === 'report' ? 'Diperiksa ' : '') + Math.min(n, max) + ' / ' + max : 'Belum aktif'}</small></div>`;
    })
    .join('')}
  <div class="modal-actions"><button class="button primary" data-finale="badges">Lencana & rekap belajar</button>${s.campaign.complete ? '<button class="button primary" data-finale="recap">Penghargaan & sertifikat</button>' : ''}<a class="button secondary" href="riwayat">Riwayat laporan</a><button class="button danger" data-logout>Keluar akun</button></div>`;
}

export function folders(state, modal, caseArt, epilogue = 'Buka segel merah') {
  let pick = state.cases.findIndex((c) =>
    state.active ? c.id === state.active.caseId : c.unlocked && c.bestScore < state.passScore
  );
  if (pick < 0) pick = 0;
  modal(
    'Segel Merah',
    'Lima bab • satu penyelidikan',
    `<button class="button secondary" data-operation="${state.campaign.complete ? 'finish' : 'story'}">${state.campaign.complete ? escape(epilogue) : 'Pesan tentang Sari'} →</button><div class="fileset"><div class="fileIndex">${state.cases
      .map(
        (c, i) =>
          `<button data-file="${i}"><small>${String(i + 1).padStart(2, '0')}</small>${escape(c.title)} ${icon(!c.unlocked ? 'lock' : c.bestScore >= state.passScore ? 'check' : 'right', 18)}</button>`
      )
      .join('')}</div><div id="folio"></div></div>`,
    true
  );
  const options = [...document.querySelectorAll('[data-file]')];
  function choose(i) {
    const c = state.cases[i],
      active = c.id === state.active?.caseId,
      disabled = !c.unlocked || (state.active && !active);
    options.forEach((el, n) => el.setAttribute('aria-pressed', String(i === n)));
    const caption = !c.unlocked
      ? 'Lulus “' +
        escape(state.cases[i - 1]?.title) +
        '” dengan ' +
        state.passScore +
        ' poin untuk membuka.'
      : active
        ? 'Penyelidikan sedang berjalan.'
        : state.active
          ? 'Tuntaskan kasus aktif terlebih dahulu.'
          : c.bestScore
            ? 'Skor terbaik ' + c.bestScore + ' / 100'
            : 'Raih ' + state.passScore + ' poin untuk lulus.';
    $('folio').innerHTML =
      `${caseArt(c, c.bestScore >= state.passScore ? 'LULUS' : '')}<div class="folderText">
   <small>${escape(c.subtitle)}</small><h3>${escape(c.title)}</h3><p>${escape(!c.unlocked ? 'Lanjutkan penyelidikan untuk membuka bab ini.' : c.bestScore >= state.passScore ? chapters[c.id].fact : chapters[c.id].lead)}</p>${c.id === 'case-2' ? `<small class="deviceInfo">${escape(contextNote(c.id))}</small>` : ''}
   <div><strong>${caption}</strong><button class="button primary" data-start="${escape(c.id)}" ${disabled ? 'disabled' : ''}>
   ${!c.unlocked ? 'Terkunci' : active ? 'Lanjutkan' : disabled ? 'Kasus lain aktif' : c.bestScore ? 'Ulangi kasus' : 'Mulai penyelidikan'} ${icon(disabled ? 'lock' : 'right')}</button></div></div>`;
  }
  options.forEach(
    (b, i) =>
      (b.onclick = (e) => {
        e.stopPropagation();
        choose(i);
      })
  );
  choose(pick);
}
// Pertanyaan mengikuti bukti dan dialog yang tercatat di server.
// Memutar ulang jawaban hanya mengganti teks dan suara di browser.
export function conversation({
  id,
  get,
  modal,
  close,
  api,
  update,
  mix,
  pref,
  toast,
  guidance,
  goTo,
}) {
  const a = get().active;
  const initials = a?.desk.turns.filter((t) => t.npc === id) || [];
  const welcome = !a ? 2 : !initials.length ? 0 : Object.keys(a.questions[id]).length ? 1 : 3;
  let current = greetings[id][welcome],
    reaction = false,
    timer,
    prompt = '';
  modal(
    crew[id],
    { raka: 'Administrator sistem', sari: 'Staf arsip', naya: 'Analis jaringan' }[id],
    '<div id="chat"></div>',
    true
  );
  const box = $('chat');
  $('modal').classList.add('speaking');
  function render(voice = true) {
    clearTimeout(timer);
    mix.stopVoice();
    const run = get().active,
      asked = run?.desk.turns.filter((t) => t.npc === id) || [];
    const options = run?.questions[id] || {};
    const line = asked.at(-1),
      step = guidance();
    const canGo = step.target !== id;
    function response(k, t, i) {
      const source = run?.evidences.find((e) => e.id === k);
      return `<button type="button" data-ask="${escape(k)}" aria-keyshortcuts="${i + 1}"><kbd>${i + 1}</kbd><span>${source ? '<small>Tunjukkan ' + escape(titleOf(source)) + '</small>' : ''}${escape(t)}</span>${icon('right', 20)}</button>`;
    }
    box.innerHTML = `<div class="conversation"><div class="face ${id} ${reaction ? 'react' : ''}"></div>
    <div class="subtitles"><small id="cueLine">${escape(prompt ? 'Kamu • ' + prompt : run ? story(run).hook : 'Belum ada kasus aktif')}</small><p id="sub" aria-label="${escape(current)}"></p>
    <div class="voiceControls">
     <button id="skip">Lewati</button>
     <button id="replay">Ulangi</button><button id="endTalk">Tutup</button></div>
    </div></div>
    ${
      Object.keys(options).length
        ? `<div class="respondLabel">${line ? 'Tanya lagi' : 'Giliranmu'} <span>· Klik pertanyaan atau tekan angkanya</span></div><div class="responses">${Object.entries(
            options
          )
            .map(([k, t], i) => response(k, t, i))
            .join('')}</div>`
        : ''
    }
    ${canGo ? `<div class="talkNext"><button type="button" id="continueCase" class="button primary">${escape(route(run, step))} ${icon('right', 18)}</button></div>` : ''}
    <span id="voiceStatus" role="status" hidden></span>
    ${line ? `<details><summary>Transkrip • ${asked.length} pertanyaan</summary>${asked.map((t, i) => `<button data-repeat="${i}" class="link-action">${escape(t.prompt)}</button><p>${explain(t.reply)}</p>`).join('')}</details>` : ''}`;
    const sub = $('sub');
    sub.innerHTML = dialogueWords(current);
    const words = Array.from(sub.querySelectorAll('.waiting'));
    let index = 0;
    function finish() {
      clearTimeout(timer);
      timer = null;
      for (const word of words) word.classList.remove('waiting');
      index = words.length;
    }
    function typeWord() {
      if (!sub.isConnected || $('modalBackdrop').hidden || index >= words.length) return;
      const word = words[index++];
      word.classList.remove('waiting');
      if (!mix.levels.dialog || index % 2 === 1) mix.cue('dialogue');
      if (index < words.length) timer = setTimeout(typeWord, wordDelay(word.textContent));
      else timer = null;
    }
    sub.onclick = finish;
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) finish();
    else typeWord();
    $('modal').onkeydown = (e) => {
      if (
        !box.isConnected ||
        $('modalBackdrop').hidden ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        e.repeat ||
        box.inert
      )
        return;
      if (/^[1-9]$/.test(e.key)) {
        const choice = box.querySelectorAll('[data-ask]')[Number(e.key) - 1];
        if (choice) {
          e.preventDefault();
          e.stopPropagation();
          choice.click();
        }
        return;
      }
      if (e.key.toLowerCase() !== 'e' || e.repeat) return;
      e.preventDefault();
      e.stopPropagation();
      if (index < words.length) finish();
      else close();
    };
    if (voice) {
      mix.speak(id, current, (msg) => {
        if (sub.isConnected) {
          $('voiceStatus').textContent = msg ? ' · ' + msg : '';
          box.classList.toggle('talking', msg === 'Berbicara');
        }
      });
    }
    $('skip').onclick = () => {
      finish();
      mix.stopVoice();
      $('voiceStatus').textContent = '';
      box.classList.remove('talking');
    };
    $('replay').onclick = () => render();
    $('endTalk').onclick = close;
    (box.querySelector('[data-ask=open]') || $('continueCase') || $('skip')).focus({
      preventScroll: true,
    });
    box.onclick = async (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      e.stopPropagation();
      if (b.id === 'continueCase') {
        goTo(step.target);
        return;
      }
      if (b.dataset.repeat !== undefined) {
        prompt = asked[b.dataset.repeat].prompt;
        current = asked[b.dataset.repeat].reply;
        reaction = false;
        render();
        return;
      }
      const question = b.dataset.ask;
      if (!question || box.inert) return;
      box.inert = true;
      mix.stopVoice();
      mix.cue('ask');
      try {
        const s = await api('talk', { ...attempt(run), npc: id, question });
        update(s);
        if (!box.isConnected || $('modalBackdrop').hidden) return;
        prompt = s.active.desk.turns.at(-1).prompt;
        current = s.active.desk.turns.at(-1).reply;
        reaction = question === 'dispute';
        render();
        $('modalContent').scrollTop = 0;
      } catch (err) {
        toast(err.message);
      } finally {
        box.inert = false;
        if (box.isConnected && !$('modalBackdrop').hidden)
          ($('continueCase') || $('skip'))?.focus({ preventScroll: true });
      }
    };
  }
  render();
}
export function audioPanel(mix, modal, settings) {
  modal(
    'Suara kantor',
    'Pengaturan',
    `<button id="master" class="button secondary"></button>
 <label>Musik dan suasana<select id="scoreStyle"><option value="sidik">Jejak malam · Detektif</option><option value="jaga">Giliran malam · Tenang</option><option value="classic">Investigasi · Ruang server</option></select></label>
 ${Object.entries({ music: 'Musik', effect: 'Efek', ambience: 'Suasana kantor', dialog: 'Dialog' })
   .map(
     ([k, v]) =>
       `<label>${v} <output>${mix.levels[k]}%</output><input type="range" data-volume="${k}" min="0" max="100" value="${mix.levels[k]}"></label>`
   )
   .join('')}
 <p id="speechInfo"></p><div class="responses">${Object.keys(crew)
   .map((id) => `<button data-demo="${id}">Dengar ${crew[id]}</button>`)
   .join('')}</div>`
  );
  $('scoreStyle').value = mix.style();
  $('scoreStyle').onchange = (e) => mix.choose(e.target.value);
  const paint = () => {
    if (!$('master')) return;
    $('master').textContent = mix.enabled() ? 'Matikan semua suara' : 'Aktifkan suara';
    $('speechInfo').textContent =
      'Suara karakter dibuat dengan AI dan diputar dari game. Klik nama untuk mendengar contoh.';
    for (const btn of document.querySelectorAll('[data-demo]')) {
      btn.disabled = !mix.enabled() || !mix.levels.dialog;
      btn.onclick = () => mix.speak(btn.dataset.demo, greetings[btn.dataset.demo][0]);
    }
  };
  paint();
  $('master').onclick = () => {
    mix.toggle();
    settings();
    paint();
    mix.cue('clue');
  };
  document.querySelectorAll('[data-volume]').forEach((b) => {
    b.oninput = () => {
      mix.set(b.dataset.volume, +b.value);
      b.previousElementSibling.value = b.value + '%';
      paint();
    };
    b.onchange = () => mix.cue('talk');
  });
}
