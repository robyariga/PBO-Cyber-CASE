package id.cybercase.service;

/** PIC Roby (F1). Exception API dengan kode status HTTP. */
public final class ApiException extends RuntimeException {
  private final int status;

  public ApiException(int status, String message) {
    super(message);
    this.status = status;
  }

  public int getStatus() {
    return status;
  }
}
