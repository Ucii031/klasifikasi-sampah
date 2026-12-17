// Alur pelatihan: split data -> (opsional) grid search -> latih model akhir -> evaluasi
import { latih, prediksiBanyak, bebaskan } from './svm'
import { bagiStratified, matriksKonfusi, hitungMetrik } from './evaluasi'
import { KELAS } from './kelas'

// Beri kesempatan browser menggambar ulang UI (agar progress tidak membeku)
const jeda = () => new Promise((r) => setTimeout(r, 0))
const ambil = (arr, indeks) => indeks.map((i) => arr[i])

export const GRID_C = [1, 10, 100, 1000]
export const GRID_GAMMA = [0.005, 0.01, 0.025, 0.05]

// Grid search: uji semua kombinasi (C, gamma) pada data VALIDASI yang diambil dari
// data latih (data uji tidak disentuh sama sekali), pilih akurasi tertinggi.
// Untuk kecepatan, grid search hanya memakai foto asli (tanpa hasil augmentasi).
async function cariParameter(X, y, idxLatih, seimbang, onProgress) {
  const [idxTr, idxVal] = bagiStratified(idxLatih, y, 0.25, 7)
  const Xtr = ambil(X, idxTr)
  const ytr = ambil(y, idxTr)
  const Xval = ambil(X, idxVal)
  const yval = ambil(y, idxVal)

  const hasil = []
  const total = GRID_C.length * GRID_GAMMA.length
  let ke = 0
  for (const C of GRID_C) {
    for (const gamma of GRID_GAMMA) {
      ke++
      onProgress(`Grid search ${ke}/${total} (C=${C}, gamma=${gamma})`)
      await jeda()
      const model = latih(Xtr, ytr, { C, gamma, seimbang })
      const pred = prediksiBanyak(model, Xval)
      bebaskan(model)
      const m = hitungMetrik(matriksKonfusi(yval, pred, KELAS.length))
      hasil.push({ C, gamma, akurasi: m.akurasi, macroF1: m.macroF1 })
    }
  }
  const terbaik = hasil.reduce((a, b) => (b.akurasi > a.akurasi ? b : a))
  return { C: terbaik.C, gamma: terbaik.gamma, hasil }
}

// opsi: { rasioUji, C, gamma, gridSearch, seimbang }
// data = { X, y, grup, aug }. Pembagian latih/uji dilakukan pada foto ASLI; hasil augmentasi
// ikut foto asalnya ke data latih saja, sehingga data uji tetap murni (tanpa kebocoran).
export async function latihDanEvaluasi(data, opsi, onProgress = () => {}) {
  const { X, y } = data
  const grup = data.grup ?? X.map((_, i) => i)
  const aug = data.aug ?? X.map(() => false)
  const asli = X.map((_, i) => i).filter((i) => !aug[i])
  const [idxAsliLatih, idxUji] = bagiStratified(asli, y, opsi.rasioUji, 42)
  const grupLatih = new Set(idxAsliLatih.map((i) => grup[i]))
  const idxLatih = X.map((_, i) => i).filter((i) => grupLatih.has(grup[i]))

  let { C, gamma } = opsi
  let grid = null
  if (opsi.gridSearch) {
    const r = await cariParameter(X, y, idxAsliLatih, opsi.seimbang, onProgress)
    C = r.C
    gamma = r.gamma
    grid = r.hasil
  }

  onProgress('Melatih model akhir (dengan estimasi probabilitas)...')
  await jeda()
  const Xlatih = ambil(X, idxLatih)
  const ylatih = ambil(y, idxLatih)
  const t0 = performance.now()
  const model = latih(Xlatih, ylatih, { C, gamma, seimbang: opsi.seimbang, probabilitas: opsi.probabilitas !== false })
  const waktuLatih = (performance.now() - t0) / 1000

  onProgress('Mengevaluasi pada data uji...')
  await jeda()
  const yuji = ambil(y, idxUji)
  const predUji = prediksiBanyak(model, ambil(X, idxUji))
  const cm = matriksKonfusi(yuji, predUji, KELAS.length)
  const metrik = hitungMetrik(cm)

  const asliLatih = idxLatih.filter((i) => !aug[i])
  const predLatih = prediksiBanyak(model, ambil(X, asliLatih))
  const akurasiLatih = predLatih.filter((p, i) => p === y[asliLatih[i]]).length / asliLatih.length

  return {
    model,
    C,
    gamma,
    grid,
    cm,
    metrik,
    akurasiLatih,
    jumlahLatih: idxLatih.length,
    jumlahLatihAsli: idxAsliLatih.length,
    jumlahFitur: X[0].length,
    jumlahUji: idxUji.length,
    waktuLatih,
  }
}