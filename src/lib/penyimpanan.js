// Penyimpanan di localStorage browser: fitur dataset dan model SVM terakhir.
// Semua fungsi aman dipanggil walau penyimpanan penuh/dimatikan (mengembalikan false/null).
const KUNCI_FITUR = 'fitur-trashnet-v1'
const KUNCI_MODEL = 'model-svm-v2'

const bulatkan = (v) => Math.round(v * 1e5) / 1e5 // 5 desimal agar ukuran lebih kecil

export function simpanFitur(X, y) {
  try {
    localStorage.setItem(
      KUNCI_FITUR,
      JSON.stringify({ X: X.map((x) => x.map(bulatkan)), y, waktu: new Date().toISOString() }),
    )
    return true
  } catch {
    return false
  }
}

export function muatFitur() {
  try {
    const mentah = localStorage.getItem(KUNCI_FITUR)
    return mentah ? JSON.parse(mentah) : null
  } catch {
    return null
  }
}

// laporan = hasil latihDanEvaluasi() tanpa objek model; model berupa hasil serialisasi()
export function simpanModel(laporan) {
  try {
    localStorage.setItem(KUNCI_MODEL, JSON.stringify({ ...laporan, waktu: new Date().toISOString() }))
    return true
  } catch {
    return false
  }
}

export function muatModelTersimpan() {
  try {
    const mentah = localStorage.getItem(KUNCI_MODEL)
    return mentah ? JSON.parse(mentah) : null
  } catch {
    return null
  }
}

export function hapusFitur() {
  localStorage.removeItem(KUNCI_FITUR)
}

export function hapusModel() {
  localStorage.removeItem(KUNCI_MODEL)
}