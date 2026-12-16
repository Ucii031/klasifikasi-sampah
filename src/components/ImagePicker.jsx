import { useRef, useState } from 'react'

// Pemilih foto dengan dua tombol terpisah:
//  - "Galeri / File": membuka galeri atau pemilih file (TANPA atribut capture)
//  - "Ambil Foto": langsung membuka kamera bawaan HP/tablet (dengan atribut capture)
export default function ImagePicker({ onChange }) {
  const [url, setUrl] = useState(null)
  const imgRef = useRef(null)

  function saatPilih(e) {
    const file = e.target.files?.[0]
    e.target.value = '' // agar memilih file yang sama lagi tetap memicu event
    if (!file) return
    if (url) URL.revokeObjectURL(url)
    onChange(null) // kosongkan dulu sampai gambar selesai dimuat
    setUrl(URL.createObjectURL(file))
  }

  return (
    <div>
      <div className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-blue-200 bg-blue-50">
        {url ? (
          <img
            ref={imgRef}
            src={url}
            alt="Foto sampah"
            className="h-full w-full object-contain"
            onLoad={() => onChange(imgRef.current)}
          />
        ) : (
          <p className="px-4 text-center text-sm text-blue-400">
            Belum ada foto. Foto satu objek dengan latar belakang bersih.
          </p>
        )}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <label className="cursor-pointer rounded-lg bg-blue-600 px-3 py-3 text-center text-sm font-medium text-white hover:bg-blue-700">
          Galeri / File
          <input type="file" accept="image/*" className="hidden" onChange={saatPilih} />
        </label>
        <label className="cursor-pointer rounded-lg border border-blue-600 px-3 py-3 text-center text-sm font-medium text-blue-600 hover:bg-blue-50">
          Ambil Foto
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={saatPilih}
          />
        </label>
      </div>
    </div>
  )
}