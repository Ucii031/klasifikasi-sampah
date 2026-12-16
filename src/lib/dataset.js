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

// Jalankan pipeline (pra-pemrosesan + fitur warna + GLCM) pada semua foto.
// Hasil: X (vektor fitur tiap foto) dan y (indeks kelas).
export async function ekstrakFiturDataset(kelompok, onProgres) {
  const total = kelompok.reduce((a, k) => a + k.length, 0);
  const X = [];
  const y = [];
  let selesai = 0;
  let gagal = 0;

  for (let c = 0; c < kelompok.length; c++) {
    for (const file of kelompok[c]) {
      try {
        const bmp = await createImageBitmap(file); // decode foto tanpa memasukkannya ke halaman
        X.push(proses(bmp).vektor);
        y.push(c);
        bmp.close();
      } catch {
        gagal++; // foto rusak dilewati
      }
      selesai++;
      if (selesai % 10 === 0) {
        onProgres?.(selesai, total);
        await jeda();
      }
    }
  }
  onProgres?.(total, total);
  return { X, y, gagal };
}
