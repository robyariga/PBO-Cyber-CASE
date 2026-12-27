// Peta lama juga menjadi atlas untuk perabot dan ubin. Susun satu kali
// saat aset siap agar setiap frame cukup menyalin latar yang sudah jadi.
export function paintExpandedOffice(ctx, art) {
  ctx.save();
  // Koordinat sumber di bawah memakai piksel asli atlas 1672 × 941.
  ctx.resetTransform();
  const layer = (outline, dy = 0) => {
    ctx.save();
    ctx.translate(0, dy);
    ctx.clip(new Path2D(outline));
    ctx.drawImage(art, 0, 0);
    ctx.restore();
  };
  // Cerminkan ubin pada sambungan supaya bayangan lampu tetap menyambung.
  for (let y = 508, row = 0; y < 1176; y += 154, row++) {
    for (let x = -110, col = 0; x < 1672; x += 171, col++) {
      ctx.save();
      ctx.translate(x + (col % 2) * 171, y + (row % 2) * 154);
      ctx.scale(col % 2 ? -1 : 1, row % 2 ? -1 : 1);
      ctx.drawImage(art, 916, 662, 171, 154, 0, 0, 171, 154);
      ctx.restore();
    }
  }
  // Sambung dinding di bagian polos, di atas lukisan dan lampu.
  ctx.drawImage(art, 0, 574, 71, 42, 0, 560, 71, 218);
  ctx.drawImage(art, 1434, 392, 119, 11, 1434, 395, 119, 204);
  ctx.drawImage(art, 1553, 399, 119, 14, 1553, 395, 119, 204);
  // Bayangan tepat di bawah perabot mengikat kaki meja dengan ubin.
  const shadow = (x, y, w, h) => {
    const shade = ctx.createLinearGradient(0, y, 0, y + h);
    shade.addColorStop(0, '#0b0b29a0');
    shade.addColorStop(1, '#0b0b2900');
    ctx.fillStyle = shade;
    ctx.fillRect(x, y, w, h);
  };
  shadow(68, 580, 560, 80);
  shadow(856, 598, 370, 82);
  shadow(124, 965, 628, 86);
  layer('M0 0 H1672 V400 H1434 V589 H1225 V637 H1102 V651 H970 V611 H675 V618 H496 V626 H125 V620 H0Z');
  // Pertahankan pantulan lampu di lorong tengah. Pudarkan ke ubin baru
  // sebelum mencapai lemari, tanpa menggandakan perabot.
  for (let dy = 0; dy < 96; dy++) {
    ctx.globalAlpha = 1 - dy / 96;
    ctx.drawImage(art, 699, 611 + dy, 156, 1, 699, 611 + dy, 156, 1);
  }
  ctx.globalAlpha = 1;
  // Meja berkas turun 96 satuan permainan. Sisakan lantai di depan roda kursi.
  layer(
    'M0 622 H124 V653 H202 V628 H484 V620 H590 V656 H689 V742 H753 V862 H598 V878 H438 V877 H396 V897 H296 V877 H258 V880 H191 L135 843 L0 778Z',
    128
  );
  layer('M0 763 L70 772 L109 811 L178 862 V940 H0Z', 128);
  ctx.drawImage(art, 0, 919, 175, 22, 0, 1067, 175, 109);
  // Geser area tamu 128 satuan agar lorong di bawah laci jaringan terbuka.
  layer('M1125 677 H1218 V592 H1434 V400 H1672 V941 H1514 V872 H1145Z', 171);
  ctx.drawImage(art, 1515, 919, 157, 22, 1515, 1111, 157, 65);
  layer('M172 881 H257 V897 H442 V878 H651 V911 H995 V876 H1518 V941 H172Z', 235);
  shadow(0, 1022, 171, 155);
  ctx.restore();
}
