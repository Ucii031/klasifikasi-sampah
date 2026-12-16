// Riwayat klasifikasi (disimpan di localStorage browser).
// Tiap entri: { id, waktu, sumber: 'unggah' | 'kamera', label, probabilitas, gambar (thumbnail) }
const KUNCI = "riwayat-sampah-v1";
const MAKS_ENTRI = 60; // entri terlama dibuang otomatis agar penyimpanan tidak penuh

export function muatRiwayat() {
  try {
    const mentah = localStorage.getItem(KUNCI);
    return mentah ? JSON.parse(mentah) : [];
  } catch {
    return [];
  }
}

// Tambah entri paling baru di depan. Mengembalikan false jika penyimpanan penuh.
export function tambahRiwayat(entri) {
  const daftar = [entri, ...muatRiwayat()].slice(0, MAKS_ENTRI);
  while (daftar.length > 0) {
    try {
      localStorage.setItem(KUNCI, JSON.stringify(daftar));
      return daftar[0] === entri;
    } catch {
      if (daftar.length === 1) return false;
      daftar.pop(); // buang entri terlama lalu coba lagi
    }
  }
  return false;
}

export function hapusItemRiwayat(id) {
  try {
    localStorage.setItem(
      KUNCI,
      JSON.stringify(muatRiwayat().filter((e) => e.id !== id)),
    );
  } catch {
    /* abaikan */
  }
}

export function hapusSemuaRiwayat() {
  localStorage.removeItem(KUNCI);
}

export function buatId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

// Thumbnail JPEG kecil dari <img>, <canvas>, atau <video> (agar riwayat hemat penyimpanan)
export function buatThumbnail(sumber, sisiMaks = 160) {
  const w = sumber.naturalWidth || sumber.videoWidth || sumber.width;
  const h = sumber.naturalHeight || sumber.videoHeight || sumber.height;
  const skala = Math.min(1, sisiMaks / Math.max(w, h));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w * skala));
  c.height = Math.max(1, Math.round(h * skala));
  c.getContext("2d").drawImage(sumber, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.7);
}
