import { useEffect, useState } from "react";
import { KELAS, NAMA_ID } from "../lib/kelas";
import { REKOMENDASI } from "../lib/rekomendasi";
import {
  muatRiwayat,
  hapusItemRiwayat,
  hapusSemuaRiwayat,
} from "../lib/riwayat";

const NAMA_SUMBER = { unggah: "Unggah", kamera: "Kamera" };

// Riwayat klasifikasi, dipisahkan per jenis sampah
export default function Riwayat({ aktif }) {
  const [items, setItems] = useState(() => muatRiwayat());
  const [filter, setFilter] = useState(-1); // -1 = semua jenis

  // Segarkan setiap kali tab Riwayat dibuka
  useEffect(() => {
    if (aktif) setItems(muatRiwayat());
  }, [aktif]);

  const jumlah = KELAS.map((_, c) => items.filter((i) => i.label === c).length);
  const tampil = KELAS.map((_, c) => c).filter(
    (c) => (filter === -1 || filter === c) && jumlah[c] > 0,
  );

  function hapusItem(id) {
    hapusItemRiwayat(id);
    setItems(muatRiwayat());
  }

  function hapusSemua() {
    if (!confirm("Hapus seluruh riwayat?")) return;
    hapusSemuaRiwayat();
    setItems([]);
  }

  if (items.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-blue-200 p-6 text-center text-sm text-blue-400">
        Belum ada riwayat. Hasil klasifikasi dari unggahan dan kamera akan
        muncul di sini.
      </p>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <button
          onClick={() => setFilter(-1)}
          className={`rounded-full px-3 py-1 ${
            filter === -1
              ? "bg-blue-600 text-white"
              : "bg-blue-50 text-blue-700"
          }`}
        >
          Semua ({items.length})
        </button>
        {KELAS.map((k, c) => (
          <button
            key={k}
            onClick={() => setFilter(c)}
            disabled={jumlah[c] === 0}
            className={`rounded-full px-3 py-1 disabled:opacity-40 ${
              filter === c
                ? "bg-blue-600 text-white"
                : "bg-blue-50 text-blue-700"
            }`}
          >
            {NAMA_ID[k]} ({jumlah[c]})
          </button>
        ))}
        <button
          onClick={hapusSemua}
          className="ml-auto text-xs text-slate-400 underline"
        >
          Hapus semua riwayat
        </button>
      </div>

      {tampil.map((c) => {
        const rek = REKOMENDASI[KELAS[c]];
        return (
          <section key={c}>
            <div className="mb-2 flex flex-wrap items-baseline gap-2">
              <h2
                className={`rounded-full px-3 py-1 text-sm font-semibold ${rek.warna}`}
              >
                {NAMA_ID[KELAS[c]]} ({jumlah[c]})
              </h2>
              <p className="text-xs text-slate-500">{rek.tempat}</p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {items
                .filter((i) => i.label === c)
                .map((i) => (
                  <figure
                    key={i.id}
                    className="relative rounded-lg border border-blue-100 p-2"
                  >
                    <img
                      src={i.gambar}
                      alt={NAMA_ID[KELAS[c]]}
                      className="aspect-square w-full rounded object-cover"
                    />
                    <figcaption className="mt-1 text-xs text-slate-500">
                      {i.probabilitas
                        ? `${Math.round(i.probabilitas[c] * 100)}% · `
                        : ""}
                      {NAMA_SUMBER[i.sumber] || i.sumber}
                      <br />
                      <span className="text-slate-400">
                        {new Date(i.waktu).toLocaleString("id-ID")}
                      </span>
                    </figcaption>
                    <button
                      onClick={() => hapusItem(i.id)}
                      aria-label="Hapus"
                      className="absolute right-1 top-1 rounded-full bg-white/90 px-2 text-sm text-slate-500 hover:text-red-600"
                    >
                      ×
                    </button>
                  </figure>
                ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
