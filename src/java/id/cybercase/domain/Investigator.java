package id.cybercase.domain;

/** PIC Roby (F1). Model akun investigator untuk autentikasi dan sesi. */
public final class Investigator {
  private final long id;
  private final String username;
  private final String displayName;

  public Investigator(long id, String username, String displayName) {
    this.id = id;
    this.username = username;
    this.displayName = displayName;
  }

  public long getId() {
    return id;
  }

  public String getUsername() {
    return username;
  }

  public String getDisplayName() {
    return displayName;
  }
}
