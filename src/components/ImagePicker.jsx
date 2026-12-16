import { useRef, useState } from 'react'

// Komponen untuk memilih file / memotret (di HP akan membuka kamera belakang)
export default function ImagePicker({ onChange }) {
  const [url, setUrl] = useState(null)
  const imgRef = useRef(null)

  function saatPilih(e) {
    const file = e.target.files?.[0]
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
            onLoad={() => onChange(imgRef.current)} // kirim elemen <img> ke parent
          />
        ) : (
          <p className="px-4 text-center text-sm text-blue-400">
            Belum ada foto. Foto satu objek dengan latar belakang bersih.
          </p>
        )}
      </div>

      <label className="mt-3 block cursor-pointer rounded-lg bg-blue-600 px-4 py-3 text-center font-medium text-white hover:bg-blue-700">
        Ambil / Pilih Foto
        <input
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={saatPilih}
        />
      </label>
    </div>
  )
}