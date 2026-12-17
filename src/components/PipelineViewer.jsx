import { useMemo } from 'react'
import { UKURAN, imageDataKeUrl, grayKeUrl } from '../lib/preprocessing'
import { LEVEL } from '../lib/glcm'

function Kartu({ judul, keterangan, children }) {
  return (
    <section className="rounded-xl border border-blue-100 p-4">
      <h3 className="font-semibold text-blue-700">{judul}</h3>
      {keterangan && <p className="mb-3 text-xs text-slate-500">{keterangan}</p>}
      {children}
    </section>
  )
}

function Gambar({ src, label }) {
  return (
    <figure>
      <img
        src={src}
        alt={label}
        className="w-full rounded-lg border border-blue-100"
        style={{ imageRendering: 'pixelated' }}
      />
      <figcaption className="mt-1 text-center text-xs text-slate-500">{label}</figcaption>
    </figure>
  )
}

function Histogram({ judul, data }) {
  const maks = Math.max(...data, 1e-9)
  return (
    <div>
      <p className="mb-1 text-xs text-slate-500">{judul}</p>
      <div className="flex h-16 items-end gap-0.5">
        {data.map((v, i) => (
          <div
            key={i}
            className="flex-1 rounded-t bg-blue-500"
            style={{ height: `${(v / maks) * 100}%` }}
            title={v.toFixed(3)}
          />
        ))}
      </div>
    </div>
  )
}

export default function PipelineViewer({ hasil }) {
  // Ubah data tiap tahap menjadi gambar (dihitung ulang hanya jika hasil berubah)
  const img = useMemo(
    () => ({
      resize: imageDataKeUrl(hasil.imageData),
      gray: grayKeUrl(hasil.gray, UKURAN, UKURAN),
      blur: grayKeUrl(hasil.blur, UKURAN, UKURAN),
      eq: grayKeUrl(hasil.eq, UKURAN, UKURAN),
      h: grayKeUrl(hasil.warna.peta.h, UKURAN, UKURAN),
      s: grayKeUrl(hasil.warna.peta.s, UKURAN, UKURAN),
      v: grayKeUrl(hasil.warna.peta.v, UKURAN, UKURAN),
    }),
    [hasil],
  )

  const { matriks } = hasil.tekstur
  const maksGlcm = Math.max(...matriks)

  return (
    <div className="space-y-4">
      <Kartu
        judul="A. Pra-pemrosesan"
        keterangan={`Resize ${UKURAN}×${UKURAN} → grayscale → Gaussian blur 3×3 → equalisasi histogram`}
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Gambar src={img.resize} label="1. Resize" />
          <Gambar src={img.gray} label="2. Grayscale" />
          <Gambar src={img.blur} label="3. Gaussian blur" />
          <Gambar src={img.eq} label="4. Equalisasi" />
        </div>
      </Kartu>

      <Kartu
        judul="B. Fitur Warna (HSV)"
        keterangan="Kanal Hue, Saturation, Value (terang = nilai tinggi) dan histogramnya"
      >
        <div className="grid grid-cols-3 gap-3">
          <Gambar src={img.h} label="Hue" />
          <Gambar src={img.s} label="Saturation" />
          <Gambar src={img.v} label="Value" />
        </div>
        <div className="mt-4 grid grid-cols-3 gap-3">
          <Histogram judul="Histogram H (8 bin)" data={hasil.warna.histH} />
          <Histogram judul="Histogram S (4 bin)" data={hasil.warna.histS} />
          <Histogram judul="Histogram V (4 bin)" data={hasil.warna.histV} />
        </div>
      </Kartu>

      <Kartu
        judul="C. Fitur Tekstur (GLCM)"
        keterangan={`Matriks ko-okurensi ${LEVEL}×${LEVEL} (rata-rata 4 sudut). Biru pekat = pasangan abu-abu sering muncul.`}
      >
        <div
          className="grid w-full max-w-xs border border-blue-100"
          style={{ gridTemplateColumns: `repeat(${LEVEL}, 1fr)`, aspectRatio: '1 / 1' }}
        >
          {Array.from(matriks, (v, i) => (
            <div
              key={i}
              style={{ backgroundColor: `rgba(37,99,235,${Math.sqrt(v / maksGlcm)})` }}
              title={`(${Math.floor(i / LEVEL)}, ${i % LEVEL}): ${v.toFixed(4)}`}
            />
          ))}
        </div>
      </Kartu>

      <Kartu
        judul="D. Vektor Fitur"
        keterangan={`${hasil.vektor.length} fitur (28 warna + 16 GLCM + 20 LBP/tepi), ini yang nanti masuk ke SVM`}
      >
        <details>
          <summary className="cursor-pointer text-sm text-blue-600">Tampilkan semua nilai</summary>
          <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-3">
            {hasil.namaFitur.map((nama, i) => (
              <div key={nama} className="flex justify-between border-b border-blue-50">
                <span className="text-slate-500">{nama}</span>
                <span className="font-mono">{hasil.vektor[i].toFixed(4)}</span>
              </div>
            ))}
          </div>
        </details>
      </Kartu>
    </div>
  )
}