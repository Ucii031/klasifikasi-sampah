import {
  UKURAN,
  gambarKeImageData,
  keGrayscale,
  gaussianBlur,
  equalisasiHistogram,
} from './preprocessing'
import { fiturWarna, NAMA_FITUR_WARNA } from './fiturWarna'
import { fiturGLCM, NAMA_FITUR_GLCM } from './glcm'
import { fiturLanjut, NAMA_FITUR_LANJUT } from './teksturLanjut'

// Fitur baru SELALU ditambahkan di belakang, sehingga model lama (44 fitur pertama) tetap bisa dipakai.
export const NAMA_FITUR = [...NAMA_FITUR_WARNA, ...NAMA_FITUR_GLCM, ...NAMA_FITUR_LANJUT] // total 64 fitur

// Jalankan seluruh pipeline pada satu citra (elemen <img> atau <video>).
// Hasilnya berisi data tiap tahap (untuk visualisasi) dan vektor fitur (untuk SVM).
export function proses(sumber) {
  const imageData = gambarKeImageData(sumber, UKURAN) // 1) resize
  const gray = keGrayscale(imageData)                 // 2) grayscale
  const blur = gaussianBlur(gray, UKURAN, UKURAN)     // 3) pengurangan noise
  const eq = equalisasiHistogram(blur)                // 4) equalisasi histogram

  const warna = fiturWarna(imageData)                 // fitur warna dari citra RGB
  const tekstur = fiturGLCM(eq, UKURAN, UKURAN)       // fitur tekstur dari citra abu-abu
  const lanjut = fiturLanjut(eq, blur, UKURAN, UKURAN) // LBP + arah tepi

  return {
    imageData,
    gray,
    blur,
    eq,
    warna,
    tekstur,
    vektor: [...warna.vektor, ...tekstur.vektor, ...lanjut],
    namaFitur: NAMA_FITUR,
  }
}

// Versi citra yang dibalik (horizontal) untuk test-time augmentation.
export function balikHorizontal(sumber) {
  const w = sumber.videoWidth || sumber.naturalWidth || sumber.width
  const h = sumber.videoHeight || sumber.naturalHeight || sumber.height
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  ctx.translate(w, 0)
  ctx.scale(-1, 1)
  ctx.drawImage(sumber, 0, 0, w, h)
  return c
}
