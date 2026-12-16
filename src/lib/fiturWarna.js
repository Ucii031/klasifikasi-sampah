// Ekstraksi fitur warna (RGB + HSV): 12 fitur statistik + 16 fitur histogram = 28 fitur

const BIN_H = 8
const BIN_S = 4
const BIN_V = 4
const KANAL = ['R', 'G', 'B', 'H', 'S', 'V']

export const NAMA_FITUR_WARNA = [
  ...KANAL.flatMap((k) => [`mean_${k}`, `std_${k}`]),
  ...Array.from({ length: BIN_H }, (_, i) => `histH_${i + 1}`),
  ...Array.from({ length: BIN_S }, (_, i) => `histS_${i + 1}`),
  ...Array.from({ length: BIN_V }, (_, i) => `histV_${i + 1}`),
]

// Konversi RGB (0-255) ke HSV: H 0-360, S 0-1, V 0-1
export function rgbKeHsv(r, g, b) {
  r /= 255
  g /= 255
  b /= 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min
  let h = 0
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h *= 60
    if (h < 0) h += 360
  }
  const s = max === 0 ? 0 : d / max
  return [h, s, max]
}

function meanStd(arr) {
  const n = arr.length
  let m = 0
  for (const v of arr) m += v
  m /= n
  let s = 0
  for (const v of arr) s += (v - m) ** 2
  return [m, Math.sqrt(s / n)]
}

// Histogram ternormalisasi (jumlah = 1) untuk nilai 0..1
function histogram(arr, bins) {
  const h = new Array(bins).fill(0)
  for (const v of arr) h[Math.min(bins - 1, Math.floor(v * bins))]++
  return h.map((c) => c / arr.length)
}

export function fiturWarna(imageData) {
  const { data } = imageData
  const n = data.length / 4
  const kanal = KANAL.map(() => new Float32Array(n)) // semua dinormalisasi 0..1

  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const [h, s, v] = rgbKeHsv(data[i], data[i + 1], data[i + 2])
    kanal[0][p] = data[i] / 255
    kanal[1][p] = data[i + 1] / 255
    kanal[2][p] = data[i + 2] / 255
    kanal[3][p] = h / 360
    kanal[4][p] = s
    kanal[5][p] = v
  }

  const vektor = []
  for (const arr of kanal) vektor.push(...meanStd(arr)) // mean & std tiap kanal

  const histH = histogram(kanal[3], BIN_H)
  const histS = histogram(kanal[4], BIN_S)
  const histV = histogram(kanal[5], BIN_V)
  vektor.push(...histH, ...histS, ...histV)

  // Peta kanal H, S, V (skala 0-255) untuk visualisasi
  const ke255 = (arr) => Uint8ClampedArray.from(arr, (v) => v * 255)
  const peta = { h: ke255(kanal[3]), s: ke255(kanal[4]), v: ke255(kanal[5]) }

  return { vektor, histH, histS, histV, peta }
}