import { icon } from '../icons.js';

// Pemain baru dan pemain yang kembali sebelum pukul dua mendapat pengarahan yang sama.
export function opening(soundOn) {
  return `<div class="titleArt" aria-hidden="true"></div>
    <div class="mast"><span>CYBER<em>CASE</em></span><button data-nav="introSound" aria-label="${soundOn ? 'Matikan' : 'Aktifkan'} suara">${icon(soundOn ? 'sound' : 'mute', 20)} Suara ${soundOn ? 'aktif' : 'mati'}</button></div>
    <section class="overture">
      <div class="place"><i></i> UNIVERSITAS ARUNIKA　 /　 01.58 WIB</div>
      <h1>Akses <span>02.14</span></h1>
      <p>Ini piket pertamamu sebagai <strong>analis keamanan kampus.</strong></p>
      <p>Pukul <strong>06.00</strong>, kampus akan mengirim daftar rekening <strong>1.200 penerima beasiswa</strong> ke bank. Satu nomor saja berubah, uang bisa masuk ke orang yang salah.</p>
      <p>Malam ini, tugasmu menjaga daftar itu. Raka, petugas ruang server, sudah menunggu di terminal.</p>
      <div class="introActions"><button class="go" data-nav="begin">Temui Raka ${icon('right')}</button><span>Tanpa batas waktu</span></div>
    </section>`;
}

export function briefing() {
  return `<div class="briefTime">01.58　 /　 TERMINAL LOG</div>
 <div class="mentor">
 <div class="face raka"></div>
 <div><small>RAKA　 /　 Petugas ruang server</small>
 <p data-voice="raka1">“Satu bunyi untuk kegiatan rutin. Dua bunyi, kita periksa. Jam dua nanti akan ada bunyi. Coba tebak apa.”</p></div>
 </div>
 <div class="signals"><div><i></i> Satu bunyi <strong>Rutin</strong></div><div><i></i><i></i> Dua bunyi <strong>Periksa</strong></div></div>
 <button data-act="start" class="go">Dengarkan terminal ${icon('sound', 20)}</button>`;
}

export function alarm() {
  return `<div class="alarmHead">${icon('alert', 27)} <b>LAB-07</b> <span>02.14</span></div>
 <p>Lab komputer tutup sejak pukul 18.00. Lalu kenapa ada yang mencoba masuk dari sana sekarang?</p>
 <p>Di <strong>Terminal Log</strong>, bandingkan catatan masuk tiga malam. Cari percobaan yang berhasil.</p>`;
}
