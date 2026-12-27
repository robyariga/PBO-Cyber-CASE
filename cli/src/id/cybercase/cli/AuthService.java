package id.cybercase.cli;

import id.cybercase.domain.Investigator;
import java.security.*;
import java.sql.SQLException;
import java.util.*;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;

/** Satu profil simulasi lokal. Basis data ini terpisah dari akun web. */
final class AuthService {
  static final Investigator DEMO = new Investigator(1, "demo", "Investigator Demo");

  static boolean login(SQLiteCaseRepository db, String user, String password)
      throws GeneralSecurityException, SQLException {
    if (!user.equals(DEMO.getUsername()) || password.isBlank()) return false;
    String stored = db.verifier();
    byte[] salt = new byte[16];
    if (stored == null) {
      if (password.length() < 8) throw new IllegalArgumentException("Gunakan minimal 8 karakter.");
      new SecureRandom().nextBytes(salt);
    } else {
      salt = Base64.getDecoder().decode(stored.split(":")[0]);
    }
    var key = new PBEKeySpec(password.toCharArray(), salt, 210000, 256);
    try {
      byte[] derived = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(key).getEncoded();
      if (stored != null) {
        return MessageDigest.isEqual(derived, Base64.getDecoder().decode(stored.split(":")[1]));
      }
      var base = Base64.getEncoder();
      db.register(base.encodeToString(salt) + ":" + base.encodeToString(derived));
      return true;
    } finally {
      key.clearPassword();
    }
  }
}
