// Efek pendek memakai Web Audio. Dialog adalah klip lokal agar tidak perlu API saat bermain.
let context,
  music,
  current,
  generation = 0;
export let enabled = localStorage.getItem('sesi-sound') !== 'off';
export function unlock() {
  if (!enabled) return;
  context ??= new AudioContext();
  if (context.state === 'suspended') context.resume();
  if (!music) {
    music = new Audio('audio/jaga.ogg');
    music.loop = true;
    music.volume = 0.13;
  }
  if (music.paused && !document.hidden) music.play().catch(() => {});
}
export function stopVoice() {
  generation++;
  current?.pause();
  current = null;
  document.querySelectorAll('.talking').forEach((el) => el.classList.remove('talking'));
  if (music) music.volume = 0.13;
}
export function toggle() {
  enabled = !enabled;
  localStorage.setItem('sesi-sound', enabled ? 'on' : 'off');
  if (enabled) {
    unlock();
    cue('plug');
  } else {
    stopVoice();
    music?.pause();
    context?.close();
    context = null;
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    music?.pause();
    current?.pause();
    context?.suspend();
  } else if (context && enabled) {
    unlock();
    const clip = current;
    clip?.play().catch(() => {
      if (current === clip) stopVoice();
    });
  }
});
export function speak(panel, only) {
  stopVoice();
  if (!enabled || !context || document.hidden) return;
  const turn = generation,
    queue = only ? [only] : Array.from(panel.querySelectorAll('[data-voice]'));
  function next() {
    if (turn !== generation) return;
    panel.querySelectorAll('.talking').forEach((row) => row.classList.remove('talking'));
    const el = queue.shift();
    if (!el) return stopVoice();
    const id = el.dataset.voice;
    if (!/^(sari[1-8]|player[1-8]|raka[1-7]|naya[12])$/.test(id)) return next();
    music.volume = 0.035;
    current = new Audio('audio/scene/' + id + '.ogg');
    el.classList.add('talking');
    current.onended = next;
    current.onerror = () => {
      if (turn === generation) stopVoice();
    };
    current.play().catch(() => {
      if (turn === generation && !document.hidden) stopVoice();
    });
  }
  next();
}
function tone(frequency, delay, duration, level, type = 'sine') {
  const osc = context.createOscillator(),
    v = context.createGain(),
    start = context.currentTime + delay;
  osc.type = type;
  osc.frequency.value = frequency;
  v.gain.setValueAtTime(0.0001, start);
  v.gain.exponentialRampToValueAtTime(level, start + 0.012);
  v.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(v).connect(context.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}
export function cue(name, delay = 0) {
  if (!enabled || !context) return;
  if (name === 'one' || name === 'alert') {
    tone(988, delay, 0.24, 0.23);
    if (name === 'alert') tone(988, delay + 0.27, 0.24, 0.23);
    return;
  }
  if (name === 'lift') {
    tone(196, 0, 0.75, 0.16, 'triangle');
    tone(659, 0.49, 0.38, 0.14);
    tone(523, 0.63, 0.48, 0.17);
    return;
  }
  if (name === 'miss') {
    tone(247, 0, 0.18, 0.12);
    tone(196, 0.11, 0.2, 0.1);
    return;
  }
  if (name === 'step') {
    tone(108, 0, 0.092, 0.06, 'triangle');
    return;
  }
  const major = name === 'chapter';
  const melody = major
    ? [392, 523, 659, 784, 1047, 988, 1175, 1568]
    : name === 'plug'
      ? [659, 988, 1319]
      : [523, 659, 784, 1047];
  melody.forEach((hz, i) => {
    const t = i * (major ? 0.095 : 0.074);
    tone(hz, t, 0.44, 0.16);
    tone(hz * 2, t, 0.25, 0.048, 'triangle');
    if (i % 2 === 0) tone(hz / 4, t, 0.42, 0.18, 'triangle');
  });
  if (major) [523, 659, 784, 1047].forEach((hz) => tone(hz, 0.8, 1.3, 0.098, 'triangle'));
}
