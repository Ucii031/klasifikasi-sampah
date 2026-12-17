// Fitur tekstur tambahan untuk membedakan bahan: LBP (pola mikro permukaan) dan
// histogram arah tepi (bentuk/lipatan/garis). Total 20 fitur.

const BIN_LBP = 10 // LBP rotation-invariant uniform (P=8, R=1): 9 pola seragam + 1 lainnya
const BIN_ARAH = 8
const AMBANG_TEPI = 80 // magnitudo Sobel (maks ~1020) yang dihitung sebagai "tepi"

export const NAMA_FITUR_LANJUT = [
  ...Array.from({ length: BIN_LBP }, (_, i) => `lbp_${i}`),
  ...Array.from({ length: BIN_ARAH }, (_, i) => `arahTepi_${i + 1}`),
  'rataTepi',
  'fraksiTepi',
]

const TETANGGA = [
  [-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0],
] // searah jarum jam

function fiturLBP(gray, w, h) {
  const hist = new Array(BIN_LBP).fill(0)
  let n = 0
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const c = gray[y * w + x]
      const bit = TETANGGA.map(([dx, dy]) => (gray[(y + dy) * w + x + dx] >= c ? 1 : 0))
      let transisi = 0
      for (let k = 0; k < 8; k++) if (bit[k] !== bit[(k + 1) % 8]) transisi++
      const label = transisi <= 2 ? bit.reduce((a, b) => a + b, 0) : 9
      hist[label]++
      n++
    }
  }
  return hist.map((v) => v / n)
}

function fiturTepi(gray, w, h) {
  const hist = new Array(BIN_ARAH).fill(0)
  let jumlahMag = 0
  let tepi = 0
  let n = 0
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x
      const gx =
        -gray[i - w - 1] + gray[i - w + 1] - 2 * gray[i - 1] + 2 * gray[i + 1] - gray[i + w - 1] + gray[i + w + 1]
      const gy =
        -gray[i - w - 1] - 2 * gray[i - w] - gray[i - w + 1] + gray[i + w - 1] + 2 * gray[i + w] + gray[i + w + 1]
      const mag = Math.hypot(gx, gy)
      let sudut = Math.atan2(gy, gx) // arah tanpa tanda: 0..pi
      if (sudut < 0) sudut += Math.PI
      hist[Math.min(BIN_ARAH - 1, Math.floor((sudut / Math.PI) * BIN_ARAH))] += mag
      jumlahMag += mag
      if (mag > AMBANG_TEPI) tepi++
      n++
    }
  }
  const arah = hist.map((v) => (jumlahMag > 0 ? v / jumlahMag : 0))
  return [...arah, jumlahMag / n / 1020, tepi / n]
}

// grayLBP: citra abu-abu (setelah equalisasi); grayTepi: citra abu-abu yang sudah di-blur
export function fiturLanjut(grayLBP, grayTepi, w, h) {
  return [...fiturLBP(grayLBP, w, h), ...fiturTepi(grayTepi, w, h)]
}
