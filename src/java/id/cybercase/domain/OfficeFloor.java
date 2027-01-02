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

  public record Foot(int halfWidth, int front, int back) {}
  public record Point(int x, int y) {}

  public boolean canStand(double x, double y) {
    if (!Double.isFinite(x) || !Double.isFinite(y)) return false;

    double left = x - foot.halfWidth();
    double right = x + foot.halfWidth();
    double top = y - foot.back();
    double bottom = y + foot.front();
    if (left < bounds.get(0) || top < bounds.get(1)
        || right > bounds.get(2) || bottom > bounds.get(3)) return false;

    // Menyentuh tepi diperbolehkan. Masuk ke dalam benda, walau sedikit, ditolak.
    for (List<Integer> box : obstacles.values()) {
      if (right > box.get(0) && left < box.get(2)
          && bottom > box.get(1) && top < box.get(3)) return false;
    }
    return true;
  }
}
