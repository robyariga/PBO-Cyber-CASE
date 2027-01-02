package id.cybercase.service;

import id.cybercase.domain.Investigator;
import id.cybercase.infra.CaseRepository;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.util.*;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;

/** PIC Roby (F1). Registrasi, autentikasi, dan manajemen sesi investigator. */
public final class AuthService {
  private final CaseRepository db;
  private final SecureRandom random = new SecureRandom();

  public AuthService(CaseRepository db) {
    this.db = db;
  }

  public Investigator register(String username, String display, String password) {
    if (!username.matches("[A-Za-z0-9_]{3,24}"))
      throw new ApiException(400, "Masukkan nama pengguna sepanjang 3–24 karakter. Gunakan huruf A–Z, angka, atau garis bawah (_).");
    if (display.isBlank() || display.length() > 40)
      throw new ApiException(400, "Nama investigator harus 1–40 karakter.");
    if (password.length() < 8 || password.length() > 128)
      throw new ApiException(400, "Kata sandi harus terdiri dari 8–128 karakter.");
    String hash = hashPassword(password);
    return db.transaction(
        () -> {
          if (db.findCredentials(username).isPresent())
            throw new ApiException(409, "Nama pengguna ini sudah dipakai. Pilih nama lain atau masuk ke akunmu.");
          return db.createInvestigator(username, display, hash);
        });
  }

  public Investigator authenticate(String username, String password) {
    Optional<CaseRepository.Credentials> account = db.findCredentials(username);
    // A dummy hash keeps unknown users on the same expensive password path.
    String stored =
        account
            .map(CaseRepository.Credentials::getPasswordHash)
            .orElse("210000:AAAAAAAAAAAAAAAAAAAAAA==:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=");
    if (!verify(password, stored) || account.isEmpty())
      throw new ApiException(401, "Nama pengguna atau kata sandi salah. Periksa kembali keduanya.");
    return account.orElseThrow().getInvestigator();
  }

  public String createSession(Investigator user) {
    byte[] token = new byte[32];
    random.nextBytes(token);
    String value = Base64.getUrlEncoder().withoutPadding().encodeToString(token);
    long now = System.currentTimeMillis();
    db.deleteExpiredSessions(now);
    db.saveSession(digest(value), user.getId(), now + 604800000L);
    return value;
  }

  public Investigator require(String token) {
    if (token == null || token.length() > 200)
      throw new ApiException(401, "Silakan masuk terlebih dahulu.");
    return db.findSessionInvestigator(digest(token), System.currentTimeMillis())
        .orElseThrow(() -> new ApiException(401, "Sesimu berakhir. Silakan masuk kembali."));
  }

  public void logout(String token) {
    if (token != null) db.deleteSession(digest(token));
  }

  private String hashPassword(String password) {
    byte[] salt = new byte[16];
    random.nextBytes(salt);
    return "210000:"
        + Base64.getEncoder().encodeToString(salt)
        + ":"
        + Base64.getEncoder().encodeToString(derive(password, salt, 210000));
  }

  private byte[] derive(String password, byte[] salt, int rounds) {
    try {
      PBEKeySpec spec = new PBEKeySpec(password.toCharArray(), salt, rounds, 256);
      try {
        return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256")
            .generateSecret(spec)
            .getEncoded();
      } finally {
        spec.clearPassword();
      }
    } catch (java.security.GeneralSecurityException e) {
      throw new IllegalStateException(e);
    }
  }

  private boolean verify(String password, String stored) {
    String[] parts = stored.split(":");
    return MessageDigest.isEqual(
        derive(password, Base64.getDecoder().decode(parts[1]), Integer.parseInt(parts[0])),
        Base64.getDecoder().decode(parts[2]));
  }

  private String digest(String token) {
    try {
      return HexFormat.of()
          .formatHex(
              MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8)));
    } catch (java.security.NoSuchAlgorithmException e) {
      throw new IllegalStateException(e);
    }
  }
}
