package id.cybercase.service;

import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import javax.imageio.ImageIO;

/** PIC Edwardo (F6). One landscape A4 page, drawn locally so no player data leaves the server. */
public final class CertificatePdf {
  private static final Color INK = new Color(0x15243c), TEAL = new Color(0x13665f),
      GOLD = new Color(0xac8038), PAPER = new Color(0xfffcf3);

  private CertificatePdf() {}

  public static byte[] render(String name, CampaignSummary campaign) throws IOException {
    BufferedImage image = new BufferedImage(2526, 1785, BufferedImage.TYPE_INT_RGB);
    Graphics2D g = image.createGraphics();
    try {
      g.scale(3, 3);
      g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
      g.setColor(INK);
      g.fillRect(0, 0, 842, 595);
      g.setColor(PAPER);
      g.fillRect(17, 17, 808, 561);
      g.setColor(GOLD);
      g.drawRect(25, 25, 792, 545);
      g.drawLine(64, 102, 778, 102);
      g.drawLine(64, 497, 778, 497);
      g.setColor(INK);
      g.fillRoundRect(64, 47, 36, 36, 6, 6);
      g.setColor(new Color(0x81efda));
      g.setFont(new Font("SansSerif", Font.BOLD, 22));
      g.drawString("C·", 70, 73);
      g.setColor(INK);
      g.setFont(new Font("SansSerif", Font.BOLD, 16));
      g.drawString("CYBERCASE", 110, 64);
      g.setFont(new Font("SansSerif", Font.PLAIN, 10));
      g.drawString("UNIT FORENSIK DIGITAL", 110, 79);
      String number = "No. " + campaign.certificate();
      g.drawString(number, 778 - g.getFontMetrics().stringWidth(number), 68);
      center(g, "Sertifikat Penyelesaian", 161, 36, INK, true);
      center(g, "Diberikan kepada", 204, 14, TEAL, false);
      center(g, name, 254, 34, TEAL, true);
      center(g, "atas keberhasilan menyelesaikan seluruh investigasi dalam simulasi CyberCase.",
          297, 15, INK, false);
      center(g, campaign.passed() + " kasus   /   " + campaign.total() + " dari "
          + campaign.passed() * 100 + " poin   /   " + campaign.grade(), 345, 21, INK, true);
      center(g, "KOMPETENSI YANG DIPELAJARI", 393, 12, TEAL, true);
      for (int i = 0; i < campaign.skills().size(); i += 3) {
        center(g, String.join("   ·   ", campaign.skills().stream().skip(i).limit(3)
            .map(CampaignSummary.Skill::name).toList()), 421 + i * 8, 14, INK, false);
      }
      center(g, "Pertama kali tuntas pada " + campaign.completedAt() + " UTC", 523, 12, INK, true);
      center(g, "Penghargaan simulasi edukatif CyberCase. Tidak berlaku sebagai sertifikasi profesi.",
          547, 11, TEAL, false);
    } finally {
      g.dispose();
    }
    var jpeg = new ByteArrayOutputStream();
    if (!ImageIO.write(image, "jpg", jpeg)) throw new IOException("Format JPEG tidak tersedia.");
    return page(jpeg.toByteArray(), image.getWidth(), image.getHeight());
  }

  private static void center(Graphics2D g, String text, int y, int size, Color ink, boolean bold) {
    g.setColor(ink);
    do {
      g.setFont(new Font("SansSerif", bold ? Font.BOLD : Font.PLAIN, size--));
    } while (size > 6 && g.getFontMetrics().stringWidth(text) > 715);
    g.drawString(text, (842 - g.getFontMetrics().stringWidth(text)) / 2, y);
  }

  // The five PDF objects contain only fixed instructions and image bytes.
  private static byte[] page(byte[] jpeg, int width, int height) {
    var out = new ByteArrayOutputStream();
    String draw = "q 842 0 0 595 0 0 cm /PageImage Do Q\n";
    String[] objects = {
        "<< /Type /Catalog /Pages 2 0 R >>",
        "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] "
            + "/Resources << /XObject << /PageImage 5 0 R >> >> /Contents 4 0 R >>",
        "<< /Length " + draw.length() + " >>\nstream\n" + draw + "endstream",
        "<< /Type /XObject /Subtype /Image /Width " + width + " /Height " + height
            + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length "
            + jpeg.length + " >>\nstream\n"
    };
    var ascii = StandardCharsets.US_ASCII;
    out.writeBytes("%PDF-1.4\n".getBytes(ascii));
    var xref = new StringBuilder("xref\n0 6\n0000000000 65535 f \n");
    for (int i = 0; i < objects.length; i++) {
      xref.append(String.format(Locale.ROOT, "%010d 00000 n \n", out.size()));
      out.writeBytes(((i + 1) + " 0 obj\n" + objects[i]).getBytes(ascii));
      if (i == 4) {
        out.writeBytes(jpeg);
        out.writeBytes("\nendstream".getBytes(ascii));
      }
      out.writeBytes("\nendobj\n".getBytes(ascii));
    }
    xref.append("trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n").append(out.size()).append("\n%%EOF\n");
    out.writeBytes(xref.toString().getBytes(ascii));
    return out.toByteArray();
  }
}
