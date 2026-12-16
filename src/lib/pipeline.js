import {
  UKURAN,
  gambarKeImageData,
  keGrayscale,
  gaussianBlur,
  equalisasiHistogram,
} from './preprocessing'
import { fiturWarna, NAMA_FITUR_WARNA } from './fiturWarna'
import { fiturGLCM, NAMA_FITUR_GLCM } from './glcm'

export const NAMA_FITUR = [...NAMA_FITUR_WARNA, ...NAMA_FITUR_GLCM] // total 44 fitur

// Jalankan seluruh pipeline pada satu citra (elemen <img> atau <video>).
// Hasilnya berisi data tiap tahap (untuk visualisasi) dan vektor fitur (untuk SVM).
export function proses(sumber) {
  const imageData = gambarKeImageData(sumber, UKURAN) // 1) resize
  const gray = keGrayscale(imageData)                 // 2) grayscale
  const blur = gaussianBlur(gray, UKURAN, UKURAN)     // 3) pengurangan noise
  const eq = equalisasiHistogram(blur)                // 4) equalisasi histogram

  const warna = fiturWarna(imageData)                 // fitur warna dari citra RGB
  const tekstur = fiturGLCM(eq, UKURAN, UKURAN)       // fitur tekstur dari citra abu-abu

  return {
    imageData,
    gray,
    blur,
    eq,
    warna,
    tekstur,
    vektor: [...warna.vektor, ...tekstur.vektor],
    namaFitur: NAMA_FITUR,
  }
}