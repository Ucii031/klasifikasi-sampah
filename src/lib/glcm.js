// Ekstraksi fitur tekstur GLCM (Gray Level Co-occurrence Matrix)
// 4 sudut x 4 sifat = 16 fitur

export const LEVEL = 16 // citra 256 level abu-abu dikuantisasi menjadi 16 level
const SUDUT = [
  { nama: '0°', dx: 1, dy: 0 },
  { nama: '45°', dx: 1, dy: -1 },
  { nama: '90°', dx: 0, dy: -1 },
  { nama: '135°', dx: -1, dy: -1 },
] // jarak antar piksel = 1
const SIFAT = ['contrast', 'correlation', 'energy', 'homogeneity']

export const NAMA_FITUR_GLCM = SUDUT.flatMap((s) => SIFAT.map((p) => `${p}_${s.nama}`))

function kuantisasi(gray) {
  const q = new Uint8Array(gray.length)
  for (let i = 0; i < gray.length; i++) q[i] = Math.floor((gray[i] * LEVEL) / 256)
  return q
}

// Hitung GLCM simetris untuk satu arah, lalu dinormalisasi (jumlah = 1)
function hitungGLCM(q, w, h, dx, dy) {
  const P = new Float64Array(LEVEL * LEVEL)
  let total = 0
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const x2 = x + dx
      const y2 = y + dy
      if (x2 < 0 || x2 >= w || y2 < 0 || y2 >= h) continue
      const i = q[y * w + x]
      const j = q[y2 * w + x2]
      P[i * LEVEL + j]++
      P[j * LEVEL + i]++ // simetris
      total += 2
    }
  }
  for (let k = 0; k < P.length; k++) P[k] /= total
  return P
}

// Hitung 4 sifat tekstur dari satu matriks GLCM
function hitungSifat(P) {
  let mean = 0
  for (let i = 0; i < LEVEL; i++) for (let j = 0; j < LEVEL; j++) mean += i * P[i * LEVEL + j]
  let variansi = 0
  let contrast = 0
  let energy = 0
  let homogeneity = 0
  let korelasi = 0
  for (let i = 0; i < LEVEL; i++) {
    for (let j = 0; j < LEVEL; j++) {
      const p = P[i * LEVEL + j]
      variansi += (i - mean) ** 2 * p
      contrast += (i - j) ** 2 * p
      energy += p * p
      homogeneity += p / (1 + Math.abs(i - j))
      korelasi += (i - mean) * (j - mean) * p
    }
  }
  // Citra yang seragam punya variansi 0, korelasi diset 0
  korelasi = variansi > 1e-12 ? korelasi / variansi : 0
  return [contrast, korelasi, energy, homogeneity]
}

export function fiturGLCM(gray, w, h) {
  const q = kuantisasi(gray)
  const vektor = []
  const rata = new Float64Array(LEVEL * LEVEL) // rata-rata 4 GLCM, untuk ditampilkan
  for (const { dx, dy } of SUDUT) {
    const P = hitungGLCM(q, w, h, dx, dy)
    vektor.push(...hitungSifat(P))
    for (let k = 0; k < P.length; k++) rata[k] += P[k] / SUDUT.length
  }
  return { vektor, matriks: rata }
}