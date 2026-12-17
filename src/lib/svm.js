// Pembungkus SVM (libsvm-js) dengan kernel RBF + normalisasi fitur z-score
import SVM from 'libsvm-js/asm'
import { KELAS } from './kelas'

// Normalisasi z-score: (x - rata-rata) / simpangan baku.
// Parameternya dihitung HANYA dari data latih, lalu dipakai juga untuk data uji.
export function hitungNormalisasi(X) {
  const n = X.length
  const d = X[0].length
  const mean = new Array(d).fill(0)
  const std = new Array(d).fill(0)
  for (const x of X) for (let i = 0; i < d; i++) mean[i] += x[i]
  for (let i = 0; i < d; i++) mean[i] /= n
  for (const x of X) for (let i = 0; i < d; i++) std[i] += (x[i] - mean[i]) ** 2
  for (let i = 0; i < d; i++) {
    std[i] = Math.sqrt(std[i] / n)
    if (std[i] < 1e-9) std[i] = 1 // fitur konstan: hindari pembagian nol
  }
  return { mean, std }
}

export function normalisasi(x, norm) {
  // Model lama memakai lebih sedikit fitur; fitur baru ada di belakang, jadi cukup dipotong.
  return x.slice(0, norm.mean.length).map((v, i) => (v - norm.mean[i]) / norm.std[i])
}

// Latih SVM RBF multi-kelas (C-SVC, one-vs-one).
//  C           : cost (semakin besar, semakin ketat terhadap kesalahan latih)
//  gamma       : lebar kernel RBF
//  seimbang    : beri bobot lebih pada kelas yang datanya sedikit
//  probabilitas: latih juga estimasi probabilitas (lebih lambat, dipakai untuk model akhir)
export function latih(X, y, { C = 10, gamma = 0.025, seimbang = false, probabilitas = false } = {}) {
  const norm = hitungNormalisasi(X)
  const Xn = X.map((x) => normalisasi(x, norm))

  const opsiSVM = {
    kernel: SVM.KERNEL_TYPES.RBF,
    type: SVM.SVM_TYPES.C_SVC,
    gamma,
    cost: C,
    probabilityEstimates: probabilitas,
    quiet: true,
  }
  if (seimbang) {
    const hitung = {}
    for (const label of y) hitung[label] = (hitung[label] || 0) + 1
    const jumlahKelas = Object.keys(hitung).length
    const bobot = {}
    for (const label of Object.keys(hitung)) bobot[label] = y.length / (jumlahKelas * hitung[label])
    opsiSVM.weight = bobot
  }

  const svm = new SVM(opsiSVM)
  svm.train(Xn, y)
  return { svm, norm, opsi: { C, gamma, seimbang, probabilitas } }
}

// Prediksi banyak sampel sekaligus -> array nomor kelas
export function prediksiBanyak(model, X) {
  return model.svm.predict(X.map((x) => normalisasi(x, model.norm)))
}

// Prediksi satu sampel. Jika model dilatih dengan probabilitas, ikut mengembalikan
// probabilitas tiap kelas (urutan sama dengan KELAS).
export function prediksiSatu(model, x) {
  const xn = normalisasi(x, model.norm)
  if (model.opsi.probabilitas) {
    const r = model.svm.predictOneProbability(xn)
    const p = new Array(KELAS.length).fill(0)
    for (const e of r.estimates) p[e.label] = e.probability
    return { label: r.prediction, probabilitas: p }
  }
  return { label: model.svm.predictOne(xn), probabilitas: null }
}

// Rata-rata probabilitas dari beberapa vektor fitur (test-time augmentation).
export function prediksiRata(model, daftarVektor) {
  const hasil = daftarVektor.map((v) => prediksiSatu(model, v))
  if (!model.opsi.probabilitas) return hasil[0]
  const p = new Array(KELAS.length).fill(0)
  for (const r of hasil) r.probabilitas.forEach((v, i) => (p[i] += v / hasil.length))
  return { label: p.indexOf(Math.max(...p)), probabilitas: p }
}

// Simpan/muat model sebagai objek JSON biasa
export function serialisasi(model) {
  return { norm: model.norm, opsi: model.opsi, svm: model.svm.serializeModel() }
}

export function muat(obj) {
  return { svm: SVM.load(obj.svm), norm: obj.norm, opsi: obj.opsi }
}

// Bebaskan memori model (wajib untuk model sementara, mis. grid search)
export function bebaskan(model) {
  try {
    model.svm.free()
  } catch {
    /* abaikan */
  }
}