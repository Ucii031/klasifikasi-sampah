// Tahap pra-pemrosesan: resize -> grayscale -> Gaussian blur -> equalisasi histogram

export const UKURAN = 128 // citra diubah ke 128x128 piksel (diregangkan menjadi persegi)

// 1) Resize: gambar/video digambar ke canvas lalu pikselnya diambil
export function gambarKeImageData(sumber, ukuran = UKURAN) {
  const canvas = document.createElement('canvas')
  canvas.width = ukuran
  canvas.height = ukuran
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(sumber, 0, 0, ukuran, ukuran)
  return ctx.getImageData(0, 0, ukuran, ukuran)
}

// 2) Grayscale: Y = 0.299 R + 0.587 G + 0.114 B
export function keGrayscale(imageData) {
  const { data, width, height } = imageData
  const gray = new Uint8ClampedArray(width * height)
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    gray[p] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
  }
  return gray
}

// 3) Gaussian blur 3x3 untuk mengurangi noise (tepi gambar memakai piksel terdekat)
export function gaussianBlur(gray, w, h) {
  const kernel = [1, 2, 1, 2, 4, 2, 1, 2, 1] // jumlah = 16
  const out = new Uint8ClampedArray(gray.length)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let jumlah = 0
      let k = 0
      for (let dy = -1; dy <= 1; dy++) {
        const yy = Math.min(h - 1, Math.max(0, y + dy))
        for (let dx = -1; dx <= 1; dx++) {
          const xx = Math.min(w - 1, Math.max(0, x + dx))
          jumlah += gray[yy * w + xx] * kernel[k++]
        }
      }
      out[y * w + x] = jumlah / 16
    }
  }
  return out
}

// 4) Equalisasi histogram: meratakan kontras agar tekstur lebih terlihat
export function equalisasiHistogram(gray) {
  const hist = new Array(256).fill(0)
  for (const v of gray) hist[v]++
  const cdf = []
  let total = 0
  for (let i = 0; i < 256; i++) {
    total += hist[i]
    cdf[i] = total
  }
  const cdfMin = cdf.find((v) => v > 0)
  const n = gray.length
  if (cdfMin === n) return gray.slice() // citra seragam, tidak perlu diubah
  const out = new Uint8ClampedArray(n)
  for (let p = 0; p < n; p++) {
    out[p] = ((cdf[gray[p]] - cdfMin) / (n - cdfMin)) * 255
  }
  return out
}

// --- Helper untuk menampilkan hasil tiap tahap sebagai gambar ---
export function imageDataKeUrl(imageData) {
  const c = document.createElement('canvas')
  c.width = imageData.width
  c.height = imageData.height
  c.getContext('2d').putImageData(imageData, 0, 0)
  return c.toDataURL()
}

export function grayKeUrl(gray, w, h) {
  const img = new ImageData(w, h)
  for (let p = 0; p < gray.length; p++) {
    const v = gray[p]
    img.data[p * 4] = v
    img.data[p * 4 + 1] = v
    img.data[p * 4 + 2] = v
    img.data[p * 4 + 3] = 255
  }
  return imageDataKeUrl(img)
}