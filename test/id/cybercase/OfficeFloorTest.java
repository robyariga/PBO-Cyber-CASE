package id.cybercase;

import static org.junit.Assert.*;
import id.cybercase.domain.OfficeFloor;
import id.cybercase.infra.Json;
import java.io.File;
import java.io.IOException;
import org.junit.BeforeClass;
import org.junit.Test;

/** PIC Fijar (F2). Pengujian peta kantor (web/office.json) dan batas posisi berdiri investigator. */
public class OfficeFloorTest {
  private static OfficeFloor floor;

  @BeforeClass
  public static void loadMap() throws IOException {
    floor = Json.MAPPER.readValue(new File("web/office.json"), OfficeFloor.class);
  }

  // Memastikan titik spawn dan tepi meja/lorong diizinkan, sedangkan masuk 0.01 px ke obstacle ditolak.
  @Test
  public void officeAndDeskEdges() {
    assertTrue(floor.canStand(floor.spawn().x(), floor.spawn().y()));
    assertTrue(floor.canStand(344, 628));
    assertFalse(floor.canStand(344, 628.01));
    assertTrue(floor.canStand(344, 784));
    assertTrue(floor.canStand(238, 775));
    assertFalse(floor.canStand(238, 774.99));
    assertFalse(floor.canStand(344, 826));
    for (int x = 785; x <= 973; x++) assertTrue(floor.canStand(x, 512));
    assertTrue(floor.canStand(762, 462));
    assertFalse(floor.canStand(762, 461.99));
    assertTrue(floor.canStand(640, 336));
    assertFalse(floor.canStand(180, 370));
  }

  // Memastikan titik tengah setiap obstacle, area luar dinding, serta nilai NaN/Infinity selalu ditolak.
  @Test
  public void furnitureAndWalls() {
    for (var box : floor.obstacles().values()) {
      assertFalse(floor.canStand((box.get(0) + box.get(2)) / 2.0, (box.get(1) + box.get(3)) / 2.0));
    }
    assertFalse(floor.canStand(990, 370));
    assertFalse(floor.canStand(Double.NaN, 400));
    assertFalse(floor.canStand(540, Double.POSITIVE_INFINITY));
  }
}
