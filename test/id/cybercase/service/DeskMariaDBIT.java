package id.cybercase.service;

import id.cybercase.domain.*;
import id.cybercase.infra.*;
import static org.junit.Assert.*;
import org.junit.Test;
import java.util.*;

/** Tes integrasi eksplisit, khusus instance uji kosong. Bukan bagian dari Run biasa. */
public class DeskMariaDBIT {
  @Test public void freshCatalogOwnershipAwardsAndReplay() throws java.io.IOException {
    assertEquals("jdbc:mariadb://127.0.0.1:14306/cybercase", System.getProperty("CYBERCASE_DB_URL"));
    MariaDBCaseRepository db = new MariaDBCaseRepository();
    assertTrue(db.listCaseContents().isEmpty());
    db.seedCases();
    db.seedCases();
    var catalog=new CaseService(db);
    assertEquals(5,catalog.list().size());
    AuthService auth=new AuthService(db);
    var a=auth.register("test_a","Dimas",UUID.randomUUID().toString());
    var b=auth.register("test_b","Maya",UUID.randomUUID().toString());
    OfficeFloor floor = Json.MAPPER.readValue(new java.io.File("web/office.json"), OfficeFloor.class);
    GameSession game = new GameSession(db, catalog, floor);
    assertThrows(ApiException.class,()->game.start(a,"arsip"));
    game.start(a,"case-1");
    game.start(b,"case-1");
    long id=db.findActiveRun(a.getId()).orElseThrow().getId();
    assertThrows(ApiException.class,()->game.edit(b,id,0,"raka","open",null,null));
    assertThrows(ApiException.class,()->game.edit(a,id,0,"raka","session-log",null,null));
    game.edit(a,id,0,"raka","open",null,null);
    assertThrows(ApiException.class,()->game.edit(a,id,1,"raka","open",null,null));
    var refs=Set.of("auth-log","session-log","shift-file");
    for(var ref:refs)game.analyze(a,ref);
    game.edit(a,id,1,"raka","session-log",null,null);
    var pins=Map.of("auth-log",new CaseDesk.Point(33,120));
    var links=List.of(new CaseDesk.Link("auth-log","session-log","sesi sama",true));
    game.edit(a,id,2,null,null,pins,links);
    assertThrows(ApiException.class,()->game.edit(a,id,2,null,null,Map.of(),List.of()));
    assertThrows(ApiException.class,()->game.edit(b,id,3,null,null,pins,links));
    var loaded=new MariaDBCaseRepository().desk(id,a.getId());
    assertEquals(pins,loaded.positions);
    assertEquals(links,loaded.links);
    assertEquals(2,loaded.turns.size());
    String reason="Banyak penolakan, lalu akses diterima dari alamat luar.";
    String action=catalog.answerKey("case-1").path("safeAction").asText();
    game.submit(a,Verdict.CONFIRMED,reason,refs,action,id,3);
    assertEquals(500,game.progress(a).getXp());
    assertThrows(ApiException.class,()->game.submit(a,Verdict.CONFIRMED,reason,refs,action,id,3));
    assertThrows(ApiException.class,()->game.report(b,id));
    String report=game.report(a,id);
    assertTrue(report.contains("sesi sama"));
    assertTrue(report.contains(db.desk(id,a.getId()).ending));
    assertTrue(report.contains(catalog.answerKey("case-1").path("resolution").asText()));
    game.start(a,"case-1");
    long next=db.findActiveRun(a.getId()).orElseThrow().getId();
    assertTrue(db.desk(next,a.getId()).links.isEmpty());
    for(var ref:refs) game.analyze(a,ref);
    game.edit(a,next,0,"raka","open",null,null);
    game.edit(a,next,1,null,null,pins,links);
    var again=game.submit(a,Verdict.CONFIRMED,reason,refs,action,next,2);
    assertEquals(0,((EvaluationResult)again.get("result")).getXpEarned());
    assertEquals(Set.of("report","link"),db.awards(a.getId()));
    assertTrue(db.desk(next,a.getId()).awards.isEmpty());
    assertEquals(report,game.report(a,id));
    assertEquals(0,game.progress(b).getXp());
    assertNotNull(game.start(a,"case-2"));
  }
}