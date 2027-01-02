package id.cybercase.domain;

import java.util.List;
import java.util.Map;

/**
 * Peta bersama Java dan browser dari web/office.json.
 * Setiap persegi panjang menyimpan [kiri, atas, kanan, bawah].
 * Titik (x, y) adalah pusat telapak kaki investigator pada kanvas logis.
 * PIC Fijar (F2). Validasi posisi berdiri pada peta kantor.
 */
public record OfficeFloor(
    List<Integer> bounds, Foot foot, Point spawn, Map<String, List<Integer>> obstacles) {

  /** Dimensi kotak telapak kaki karakter dari titik pusat (x, y): setengah lebar, depan, belakang. */
  public record Foot(int halfWidth, int front, int back) {}

  /** Koordinat titik acuan (misalnya titik spawn awal investigator). */
  public record Point(int x, int y) {}

  /**
   * Memvalidasi apakah investigator boleh berdiri di koordinat (x, y) pada lantai kantor.
   *
   * <p>Menggunakan pengecekan kotak pembatas (AABB) yang identik dengan logika di browser
   * agar pemain tidak dapat berjalan keluar batas ruangan atau menembus meja/perabot.
   */
  public boolean canStand(double x, double y) {
    // 1. Tolak nilai koordinat tidak valid (NaN atau Infinity).
    if (!Double.isFinite(x) || !Double.isFinite(y)) return false;

    // 2. Hitung keempat sisi kotak telapak kaki karakter berdasarkan titik pusat (x, y).
    double left = x - foot.halfWidth();
    double right = x + foot.halfWidth();
    double top = y - foot.back();
    double bottom = y + foot.front();

    // 3. Pastikan seluruh kotak telapak kaki berada di dalam batas lantai ruangan.
    if (left < bounds.get(0) || top < bounds.get(1)
        || right > bounds.get(2) || bottom > bounds.get(3)) return false;

    // 4. Cek benturan terhadap setiap perabot/dinding (obstacle).
    // Menyentuh tepi diperbolehkan. Masuk ke dalam benda, walau sedikit, ditolak.
    for (List<Integer> box : obstacles.values()) {
      if (right > box.get(0) && left < box.get(2)
          && bottom > box.get(1) && top < box.get(3)) return false;
    }
    return true;
  }
}
