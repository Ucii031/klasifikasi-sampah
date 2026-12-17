import { KELAS } from "./kelas";
import { proses } from "./pipeline";

const EKSTENSI_GAMBAR = /\.(jpe?g|png|webp|bmp)$/i;
const jeda = () => new Promise((r) => setTimeout(r, 0)); // beri kesempatan UI memperbarui progres

// Cari nama kelas dari path file, mis. "dataset/glass/glass12.jpg" -> indeks kelas 'glass'.
// Folder pembungkus (mis. "dataset-resized/") tidak masalah.
function kelasDariPath(path) {
  const bagian = path.toLowerCase().split("/");
  for (let i = bagian.length - 2; i >= 0; i--) {
    const idx = KELAS.indexOf(bagian[i]);
    if (idx !== -1) return idx;
  }
  return -1;
}

// Kelompokkan file hasil <input webkitdirectory> per kelas.
// maksPerKelas = 0 berarti semua foto dipakai (isi angka kecil untuk uji coba cepat).
export function kelompokkanFile(daftarFile, maksPerKelas = 0) {
  const kelompok = KELAS.map(() => []);
  for (const f of daftarFile) {
    if (!EKSTENSI_GAMBAR.test(f.name)) continue;
    const path = f.webkitRelativePath || f.name;
    // Lewati file bayangan macOS (mis. "._cardboard9.jpg" di folder __MACOSX) yang bukan gambar asli
    if (f.name.startsWith(".") || path.includes("__MACOSX")) continue;
    const idx = kelasDariPath(path);
    if (idx !== -1) kelompok[idx].push(f);
  }
  return maksPerKelas > 0
    ? kelompok.map((k) => k.slice(0, maksPerKelas))
    : kelompok;
}

// Variasi citra untuk augmentasi data latih: tiap foto asli menghasilkan beberapa
// "foto baru" (dibalik / diputar / diubah kecerahannya) agar dataset yang kecil lebih bervariasi.
export const VARIASI = [
  { balikX: true },
  { balikY: true },
  { putar: Math.PI / 2 },
  { putar: -Math.PI / 2, kecerahan: 1.2 },
  { balikX: true, kecerahan: 0.8 },
];
export const JUMLAH_VARIASI = VARIASI.length;

export function buatVariasi(bmp, { balikX, balikY, putar = 0, kecerahan = 1 }) {
  const c = document.createElement("canvas");
  c.width = bmp.width;
  c.height = bmp.height;
  const ctx = c.getContext("2d");
  if (kecerahan !== 1) ctx.filter = `brightness(${kecerahan})`;
  ctx.translate(c.width / 2, c.height / 2);
  ctx.rotate(putar);
  ctx.scale(balikX ? -1 : 1, balikY ? -1 : 1);
  // Setelah diputar 90 derajat, citra tetap digambar utuh lalu diregangkan ke 128x128 oleh pipeline
  ctx.drawImage(bmp, -bmp.width / 2, -bmp.height / 2);
  return c;
}

// Jalankan pipeline (pra-pemrosesan + semua fitur) pada semua foto.
// Hasil: X (vektor fitur), y (indeks kelas), grup (nomor foto asal), aug (true = hasil augmentasi).
// Hasil augmentasi hanya boleh dipakai sebagai data latih, dan harus ikut foto asalnya (grup)
// agar tidak bocor ke data uji.
export async function ekstrakFiturDataset(kelompok, onProgres, augmentasi = true) {
  const total = kelompok.reduce((a, k) => a + k.length, 0);
  const X = [];
  const y = [];
  const grup = [];
  const aug = [];
  let selesai = 0;
  let gagal = 0;
  let nomor = 0;

  for (let c = 0; c < kelompok.length; c++) {
    for (const file of kelompok[c]) {
      try {
        const bmp = await createImageBitmap(file); // decode foto tanpa memasukkannya ke halaman
        const vektor = [proses(bmp).vektor];
        if (augmentasi) for (const v of VARIASI) vektor.push(proses(buatVariasi(bmp, v)).vektor);
        bmp.close();
        vektor.forEach((v, k) => {
          X.push(v);
          y.push(c);
          grup.push(nomor);
          aug.push(k > 0);
        });
        nomor++;
      } catch {
        gagal++; // foto rusak dilewati
      }
      selesai++;
      if (selesai % 5 === 0) {
        onProgres?.(selesai, total);
        await jeda();
      }
    }
  }
  onProgres?.(total, total);
  return { X, y, grup, aug, gagal };
}
