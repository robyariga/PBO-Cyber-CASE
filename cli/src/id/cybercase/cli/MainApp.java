package id.cybercase.cli;

import id.cybercase.domain.Verdict;
import java.nio.file.*;
import java.util.*;

public final class MainApp {
  private final Scanner input = new Scanner(System.in);
  private final Path dir;

  MainApp(Path dir) { this.dir = dir; }

  private String ask(String prompt) {
    // Ant meneruskan keluaran per baris. Tampilkan pertanyaan sebelum menunggu input.
    System.out.println(prompt + " >");
    return input.nextLine().strip();
  }

  public static void main(String[] args) {
    Path dir = Path.of(args.length > 0 ? args[0] : "cli/data");
    try {
      Files.createDirectories(dir);
      try (var db = new SQLiteCaseRepository(dir.resolve("simulasi.db"))) {
        MainApp app = new MainApp(dir);
        app.login(db);
        app.menu(db);
      }
    } catch (NoSuchElementException end) {
      System.out.println("Input berakhir.");
    } catch (Exception e) {
      System.err.println("Penyimpanan tidak tersedia. " + e.getMessage());
    }
  }

  void login(SQLiteCaseRepository db) throws Exception {
    System.out.println("CyberCase | profil lokal demo");
    while (true) {
      if (db.verifier() == null) System.out.println("Pertama kali? Buat sandi lokal minimal 8 karakter.");
      String username = ask("Nama pengguna (demo)");
      String password = System.console() == null ? ask("Sandi simulasi (input terlihat)") :
          new String(System.console().readPassword("Sandi > "));
      try {
        if (AuthService.login(db, username, password)) return;
        System.out.println("Nama pengguna atau sandi salah.");
      } catch (IllegalArgumentException e) {
        System.out.println(e.getMessage());
      }
    }
  }

  void menu(CaseRepository db) throws Exception {
    var rows = db.list();
    for (boolean alert : List.of(true, false)) {
      var sample = CaseService.demo(alert);
      if (rows.stream().noneMatch(c -> c.id.equals(sample.id))) db.save(sample);
    }
    String selected = "CASE-001";
    System.out.println("Selamat datang, " + AuthService.DEMO.getDisplayName());
    while (true) {
      rows = db.list();
      CaseService active = null;
      for (var row : rows) if (row.id.equals(selected)) active = row;
      if (active == null) throw new IllegalStateException("Kasus tidak ditemukan.");
      System.out.println("\n" + selected + " | " + active.title + " | " + active.status);
      String cmd = ask("1 Buka  2 Buat  3 Bukti  4 Analisis  5 Catatan  6 Simpulan  7 Tutup  8 TXT  9 Detail  0 Keluar");
      try {
        switch (cmd) {
          case "0" -> { return; }
          case "1" -> {
            for (var row : rows) System.out.println(row.id + " | " + row.status + " | " + row.title);
            String id = ask("ID kasus");
            if (rows.stream().noneMatch(c -> c.id.equals(id))) throw new IllegalArgumentException("ID tidak ada.");
            selected = id;
            continue;
          }
          case "2" -> active = CaseService.create("CASE-" + UUID.randomUUID(),
              ask("Judul"), ask("Kategori"), ask("Deskripsi"));
          case "3" -> add(active);
          case "4" -> active.analyze();
          case "5" -> active.note(ask("Catatan"));
          case "6" -> {
            String choice = ask("1 Mencurigakan  2 Terkonfirmasi  3 Bukti belum cukup");
            Verdict verdict = switch (choice) {
              case "1" -> Verdict.SUSPICIOUS;
              case "2" -> Verdict.CONFIRMED;
              case "3" -> Verdict.INSUFFICIENT_EVIDENCE;
              default -> throw new IllegalArgumentException("Pilih 1 sampai 3.");
            };
            active.conclude(verdict, ask("Alasan"));
          }
          case "7" -> active.close();
          case "8" -> { System.out.println("Laporan " + ReportService.export(active, dir)); continue; }
          case "9" -> { System.out.println(ReportService.details(active)); continue; }
          default -> throw new IllegalArgumentException("Pilih angka 0 sampai 9.");
        }
        // Muat ulang pada iterasi berikutnya agar perubahan gagal tidak ikut tersimpan.
        db.save(active);
        selected = active.id;
        if (cmd.equals("4")) System.out.println(ReportService.details(active));
        System.out.println("Tersimpan.");
      } catch (NumberFormatException invalid) {
        System.out.println("Gunakan bilangan bulat.");
      } catch (IllegalArgumentException invalid) {
        System.out.println(invalid.getMessage());
      } catch (Exception failure) {
        System.out.println("Gagal menyimpan atau mengekspor. " + failure.getMessage());
      }
    }
  }

  private void add(CaseService entry) {
    if (entry.status == CaseStatus.CLOSED) throw new IllegalArgumentException("Kasus sudah ditutup.");
    String type = ask("1 Log  2 Jaringan  3 Berkas");
    if (!List.of("1","2","3").contains(type)) throw new IllegalArgumentException("Jenis tidak ada.");
    String id = ask("ID bukti"), source = ask("Sumber"), label = ask("Deskripsi");
    List<String> values = switch (type) {
      case "1" -> List.of(ask("IP sumber"), ask("Jumlah login gagal"));
      case "2" -> List.of(ask("IP sumber"), ask("IP tujuan"), ask("Port tujuan"), ask("Byte terkirim"));
      default -> List.of(ask("Nama berkas"), ask("SHA-256 (boleh kosong)"));
    };
    entry.add(id, source, label, type, values);
  }
}
