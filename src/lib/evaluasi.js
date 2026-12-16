// Pembagian data dan metrik evaluasi

// Pengacak dengan seed tetap agar pembagian data bisa diulang (reproducible)
function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Bagi indeks menjadi dua bagian secara stratified (proporsi kelas dijaga).
// Mengembalikan [bagian1, bagian2]; bagian2 berisi sekitar `rasio` dari tiap kelas.
export function bagiStratified(indeks, y, rasio, seed = 42) {
  const acak = mulberry32(seed)
  const perKelas = new Map()
  for (const i of indeks) {
    if (!perKelas.has(y[i])) perKelas.set(y[i], [])
    perKelas.get(y[i]).push(i)
  }
  const bagian1 = []
  const bagian2 = []
  for (const daftar of perKelas.values()) {
    for (let i = daftar.length - 1; i > 0; i--) {
      const j = Math.floor(acak() * (i + 1))
      ;[daftar[i], daftar[j]] = [daftar[j], daftar[i]]
    }
    let n2 = Math.round(daftar.length * rasio)
    if (daftar.length > 1) n2 = Math.min(daftar.length - 1, Math.max(1, n2))
    bagian2.push(...daftar.slice(0, n2))
    bagian1.push(...daftar.slice(n2))
  }
  return [bagian1, bagian2]
}

// Confusion matrix k x k: baris = kelas asli, kolom = kelas prediksi
export function matriksKonfusi(yAsli, yPred, k) {
  const cm = Array.from({ length: k }, () => new Array(k).fill(0))
  for (let i = 0; i < yAsli.length; i++) cm[yAsli[i]][yPred[i]]++
  return cm
}

// Akurasi, precision, recall, F1 per kelas, dan macro-F1
export function hitungMetrik(cm) {
  const k = cm.length
  let benar = 0
  let total = 0
  const perKelas = []
  for (let c = 0; c < k; c++) {
    const tp = cm[c][c]
    let baris = 0
    let kolom = 0
    for (let j = 0; j < k; j++) {
      baris += cm[c][j]
      kolom += cm[j][c]
    }
    benar += tp
    total += baris
    const precision = kolom > 0 ? tp / kolom : 0
    const recall = baris > 0 ? tp / baris : 0
    const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0
    perKelas.push({ precision, recall, f1, support: baris })
  }
  const macroF1 = perKelas.reduce((s, m) => s + m.f1, 0) / k
  return { akurasi: total > 0 ? benar / total : 0, macroF1, perKelas }
}