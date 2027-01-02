package id.cybercase.service;

import id.cybercase.domain.Investigator;
import id.cybercase.infra.MariaDBCaseRepository;
import java.util.Map;
import java.util.List;

/** Satu insiden, satu urutan bukti. Klien mengirim tindakan, bukan chapter tujuan. */
public final class IncidentService {
    private final MariaDBCaseRepository repository;

    public IncidentService(MariaDBCaseRepository repository) {
        this.repository = repository;
    }

    record Step(int chapter, String id, String answer) {
        boolean usesCables() {
            return id.equals("inputs") || id.equals("outputs");
        }
    }
    static final List<Step> STEPS = List.of(
        new Step(0, "night", "start"),
        new Step(0, "beep", "backup"),
        new Step(0, "paper", "hide"),
        new Step(1, "timeline", "0214-thu"),
        new Step(1, "pin", "R-17"),
        new Step(2, "coffee", "LOKET-02"),
        new Step(2, "sender", "R-17"),
        new Step(2, "revoke", "save-revoke"),
        new Step(3, "diff", "account"),
        new Step(3, "trace", "lab-server-bank"),
        new Step(3, "malware", "save-log"),
        new Step(4, "outage", "02.22"),
        new Step(4, "isolate", "old"),
        new Step(4, "naya", "call"),
        new Step(4, "radio", "twice"),
        new Step(4, "live", "cam-2"),
        new Step(4, "copy", "A"),
        new Step(5, "raka", "standby"),
        new Step(5, "inputs", "archive log monitor"),
        new Step(5, "outputs", "test compare result"),
        new Step(5, "print", "7C-41"),
        new Step(5, "sandbox", "scan"),
        new Step(5, "restore", "load-A"),
        new Step(5, "delta", "87"),
        new Step(5, "receipt", "B-014"),
        new Step(5, "match", "014-nara-3816"),
        new Step(5, "decision", "only-014"),
        new Step(5, "verify", "all-green"),
        new Step(5, "switch", "open"),
        new Step(5, "dawn", "finish"),
        new Step(5, "end", "")
    );

    // Di setiap rak, tiga bit menyimpan tiga sambungan dalam urutan bebas.
    // Nilai 7 (semuanya terpasang) langsung menjadi awal tahap berikutnya.
    static int start(int index) {
        int value = 0;
        for (int i = 0; i < index; i++) value += STEPS.get(i).usesCables() ? 7 : 1;
        return value;
    }

    static int index(int score) {
        if (score < 0 || score > start(STEPS.size() - 1)) throw stale();
        int i = 0;
        while (i + 1 < STEPS.size() && start(i + 1) <= score) i++;
        return i;
    }

    static int resolve(int score, String step, String action) {
        int i = index(score);
        Step expected = STEPS.get(i);
        if (!expected.id().equals(step) || i == STEPS.size() - 1) throw stale();
        if (expected.usesCables()) {
            String[] cables = expected.answer().split(" ");
            int mask = score - start(i);
            for (int j = 0; j < cables.length; j++) {
                int bit = 1 << j;
                if (action.equals(cables[j] + "-" + cables[j]) && (mask & bit) == 0)
                    return score + bit;
            }
        } else if (expected.answer().equals(action)) {
            return start(i + 1);
        }
        throw new ApiException(422, "Coba periksa petunjuk dan bukti sekali lagi.");
    }

    private static ApiException stale() {
        return new ApiException(409, "Progres berubah. Lanjut dari titik simpan terbaru.");
    }

    private Map<String,Object> snapshot(Investigator user, int score) {
        int i = index(score);
        Step active = STEPS.get(i);
        return Map.of("name", user.getDisplayName(), "score", score, "step", active.id(),
                "chapter", active.chapter(), "mask", score - start(i), "index", i);
    }

    public Map<String,Object> state(Investigator user) {
        return snapshot(user, repository.storyScore(user.getId()));
    }

    public Map<String,Object> play(Investigator user, int score, String step, String action) {
        int next = resolve(score, step, action);
        if (!repository.advanceStory(user.getId(), score, next)) throw stale();
        return snapshot(user, next);
    }

    public String report(Investigator user) {
        if (index(repository.storyScore(user.getId())) != STEPS.size()-1)
            throw new ApiException(409, "Tuntaskan pemulihan untuk mengunduh laporan.");
        return """
            CYBERCASE  /  AKSES 02.14
            Universitas Arunika • Laporan insiden beasiswa
            Analis Respons Insiden • %s

            01  AKSES • LAB-07
            Selasa dan Rabu 02.14 ditolak. Kamis 02.14 sesi R-17 berhasil masuk.
            02  AKUN • SARI UTAMI
            Pesan 02.16 berasal dari R-17, bukan loket L-03. Jejak disimpan,
            sesi asing dicabut, pengiriman ditahan. Identitas pelaku belum diketahui.
            03  INTEGRITAS • REVISI_014
            Paket 02.15 mengubah 86 rekening dan menjalankan malware.
            Nama dan nominal tetap. Jurnal diselamatkan sebelum portal padam.
            04  DAMPAK • SERVER UTAMA
            Kerusakan basis data 02.22. Portal gagal membaca data 02.23.
            Server diisolasi untuk pemeriksaan. Salinan B dibuat setelah insiden.
            05  PEMULIHAN • SERVER PENGGANTI
            Sidik salinan A 02.00 cocok. Pengujian terpisah lulus.
            Dari 87 perubahan hanya B-014 sah. Persetujuan keuangan 02.05
            dan tanda terima loket 02.06 cocok untuk Nara ••••3816.
            Data, keamanan dan layanan lulus. Portal dialihkan, server lama tetap terpisah.
            Kesimpulan • Pengambilalihan akun dan manipulasi data terkonfirmasi.
            Alasan • Sesi lab mengirim pesan saat Sari menggunakan loket. Paket
            dari sesi itu mengubah rekening tanpa persetujuan. Hanya B-014 sah.
            06.00 • Daftar 1.200 penerima dikirim sesuai jadwal.
            Tindak lanjut • Selidiki asal penggunaan R-17 bersama tim keamanan.
            """.formatted(user.getDisplayName());
    }
}
