package id.cybercase.infra;

import com.fasterxml.jackson.databind.*;

/** PIC Edwardo (F6). Utilitas baca/tulis JSON bersama. */
public final class Json {
  public static final ObjectMapper MAPPER = new ObjectMapper();

  private Json() {}

  public static String write(Object o) {
    try {
      return MAPPER.writeValueAsString(o);
    } catch (com.fasterxml.jackson.core.JsonProcessingException e) {
      throw new IllegalStateException(e);
    }
  }

  public static JsonNode read(String s) {
    try {
      return MAPPER.readTree(s);
    } catch (com.fasterxml.jackson.core.JsonProcessingException e) {
      throw new IllegalArgumentException("JSON tidak valid.");
    }
  }
}
