package id.cybercase.service;

import id.cybercase.domain.*;
import id.cybercase.domain.CaseDesk.*;
import id.cybercase.infra.Json;
import org.junit.Test;
import java.util.*;
import static org.junit.Assert.*;

public class DeskTest {
  final Map<String, Pin> pins = Map.of("a",new Pin("Bukti","A"),"b",new Pin("Bukti","B"),
      "h",new Pin("Dugaan","C"));
  final CaseDesk desk = new CaseDesk();
  final Link edge = new Link("a","b","sesi sama",true);

  @Test public void unknownSelfAndWrongLinksAreRejected() {
    for (Link l : List.of(new Link("a","a","mendukung",true),
        new Link("a","b","semuanya",true),new Link("a","x","mendukung",true),
        new Link("a","h","sesi sama",true)))
      assertThrows(IllegalArgumentException.class,()->desk.arrange(pins,Map.of(),List.of(l)));
    assertTrue(desk.links.isEmpty());
  }

  @Test public void duplicateOrReverseLinkDoesNotOverwritePriorState() {
    desk.arrange(pins,Map.of(),List.of(edge));
    for (Link other:List.of(edge,new Link("b","a","bertentangan",false)))
      assertThrows(IllegalArgumentException.class,()->desk.arrange(pins,Map.of(),List.of(edge,other)));
    assertEquals(List.of(edge),desk.links);
  }

  @Test public void dialoguePositionsAndCitationsRoundTrip() throws Exception {
    desk.turns.add(new Turn("raka","open","Apa?","Periksa waktunya."));
    desk.arrange(pins,Map.of("a",new Point(5,400)),List.of(edge));
    var loaded=Json.MAPPER.readValue(Json.write(desk),CaseDesk.class);
    assertTrue(loaded.asked("raka","open"));
    assertFalse(loaded.asked("sari","open"));
    assertEquals(desk.links,loaded.links);
    assertEquals(desk.positions,loaded.positions);
    assertThrows(IllegalArgumentException.class,()->desk.arrange(pins,Map.of("a",new Point(-1,900)),List.of()));
  }

  @Test public void sameSessionNeedsAnExactIdentifier() {
    assertTrue(DeskService.sessionInBoth("session=S-402","SESSION S-402 established"));
    assertTrue(DeskService.sessionInBoth("sesi A17","A17 PRINT"));
    assertFalse(DeskService.sessionInBoth("sesi A17","A179 PRINT"));
    assertFalse(DeskService.sessionInBoth("adalah dugaan","adalah dugaan"));
  }

  @Test public void predecessorUsesCatalogId() {
    var p=new PlayerProgress(425,1,Map.of("arsip",85,"case-1",65));
    assertTrue(p.isUnlocked(null));
    assertTrue(p.isUnlocked("arsip"));
    assertFalse(p.isUnlocked("case-1"));
    assertFalse(p.isUnlocked("halte"));
  }

  @Test public void negationsAndFragmentsAreNotEvidence() {
    for(String sentence:List.of("tidak berhasil","belum pernah berhasil","tidak ada bukti login berhasil",
        "berhasil hanya dugaan","tak terbukti berhasil"))
      assertFalse(sentence,CaseEvaluator.affirmed(sentence,"berhasil"));
    assertFalse(CaseEvaluator.affirmed("membaca arsip","ip"));
    assertTrue(CaseEvaluator.affirmed("belum berhasil, kemudian berhasil","berhasil"));
    assertTrue(CaseEvaluator.affirmed("akses diterima","diterima"));
  }
}