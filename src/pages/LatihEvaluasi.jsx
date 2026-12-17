import { useEffect, useState } from "react";
import ConfusionMatrix from "../components/ConfusionMatrix";
import { KELAS, NAMA_ID } from "../lib/kelas";
import { kelompokkanFile, ekstrakFiturDataset, JUMLAH_VARIASI } from "../lib/dataset";
import { latihDanEvaluasi, GRID_C, GRID_GAMMA } from "../lib/pelatihan";
import { serialisasi, bebaskan } from "../lib/svm";
import {
  simpanFitur,
  muatFitur,
  simpanModel,
  muatModelTersimpan,
  hapusFitur,
  hapusModel,
} from "../lib/penyimpanan";

const persen = (v) => `${(v * 100).toFixed(1)}%`;

function Kartu({ judul, children }) {
  return (
    <section className="rounded-xl border border-blue-100 p-4">
      <h2 className="mb-3 font-semibold text-blue-700">{judul}</h2>
      {children}
    </section>
  );
}

function Angka({ label, nilai }) {
  return (
    <div className="rounded-lg bg-blue-50 p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-lg font-bold text-blue-700">{nilai}</p>
    </div>
  );
}

export default function LatihEvaluasi({ onModelBerubah }) {
  // Fitur dataset & model terakhir dipulihkan dari localStorage jika ada
  const [fitur, setFitur] = useState(null);
  useEffect(() => {
    muatFitur().then((f) => f && setFitur(f));
  }, []);
  const [hasil, setHasil] = useState(() => muatModelTersimpan());
  const [progres, setProgres] = useState(null); // { selesai, total } saat ekstraksi fitur
  const [status, setStatus] = useState("");
  const [pesan, setPesan] = useState("");
  const [sibuk, setSibuk] = useState(false);

  // Pengaturan
  const [maksPerKelas, setMaksPerKelas] = useState(0);
  const [rasioUji, setRasioUji] = useState(20);
  const [gridSearch, setGridSearch] = useState(true);
  const [seimbang, setSeimbang] = useState(true);
  const [augmentasi, setAugmentasi] = useState(true);
  const [C, setC] = useState(10);
  const [gamma, setGamma] = useState(0.025);

  // ---- 1. Pilih folder dataset -> ekstraksi fitur ----
  async function pilihFolder(e) {
    const berkas = Array.from(e.target.files || []);
    e.target.value = ""; // agar memilih folder yang sama lagi tetap memicu event
    if (berkas.length === 0) return;

    const kelompok = kelompokkanFile(berkas, Number(maksPerKelas) || 0);
    const jumlah = kelompok.reduce((a, k) => a + k.length, 0);
    if (jumlah === 0) {
      setPesan(
        "Tidak ditemukan foto di folder kelas. Pastikan folder yang dipilih berisi subfolder: " +
          KELAS.join(", ") +
          ".",
      );
      return;
    }

    setSibuk(true);
    setPesan("");
    setStatus("Mengekstraksi fitur dari foto...");
    setProgres({ selesai: 0, total: jumlah });
    try {
      const { X, y, grup, aug, gagal } = await ekstrakFiturDataset(
        kelompok,
        (selesai, total) => setProgres({ selesai, total }),
        augmentasi,
      );
      const data = { X, y, grup, aug };
      const tersimpan = await simpanFitur(data);
      setFitur({ ...data, waktu: new Date().toISOString() });
      const asli = aug.filter((a) => !a).length;
      setPesan(
        `Selesai: ${asli} foto diproses${augmentasi ? ` (+${X.length - asli} hasil augmentasi)` : ""}${gagal ? `, ${gagal} gagal dibaca` : ""}.` +
          (tersimpan
            ? ""
            : " Fitur tidak bisa disimpan di browser (penyimpanan penuh)."),
      );
    } catch (err) {
      console.error(err);
      setPesan("Terjadi kesalahan saat mengekstraksi fitur.");
    } finally {
      setSibuk(false);
      setProgres(null);
      setStatus("");
    }
  }

  // ---- 2. Latih SVM & evaluasi ----
  async function latih() {
    const c = Number(C);
    const g = Number(gamma);
    if (!(c > 0) || !(g > 0))
      return setPesan("Nilai C dan gamma harus lebih besar dari 0.");
    if (new Set(fitur.y).size < 2)
      return setPesan("Dataset harus berisi minimal 2 kelas.");

    setSibuk(true);
    setPesan("");
    try {
      const r = await latihDanEvaluasi(
        fitur,
        {
          rasioUji: Number(rasioUji) / 100,
          C: c,
          gamma: g,
          gridSearch,
          seimbang,
        },
        setStatus,
      );
      const { model, ...laporan } = r;
      const lengkap = { ...laporan, seimbang, model: serialisasi(model) };
      bebaskan(model); // lepaskan memori model; versi teksnya yang disimpan
      const ok = simpanModel(lengkap);
      setHasil({ ...lengkap, waktu: new Date().toISOString() });
      if (!ok)
        setPesan("Model tidak bisa disimpan di browser (penyimpanan penuh).");
      setHasil({ ...lengkap, waktu: new Date().toISOString() });
      onModelBerubah?.(); // beri tahu halaman Klasifikasi agar memuat model baru
      if (!ok)
        setPesan("Model tidak bisa disimpan di browser (penyimpanan penuh).");
    } catch (err) {
      console.error(err);
      setPesan("Terjadi kesalahan saat melatih model. Lihat Console (F12).");
    } finally {
      setSibuk(false);
      setStatus("");
    }
  }

  async function hapusSemua() {
    if (!confirm("Hapus fitur dan model yang tersimpan?")) return;
    await hapusFitur();
    hapusModel();
    setFitur(null);
    setHasil(null);
    onModelBerubah?.();
    setPesan("Data tersimpan dihapus.");
  }

  // Unduh model sebagai file; taruh di folder public/ agar dimuat otomatis (mis. di HP / setelah deploy)
  function unduhModel() {
    const blob = new Blob([JSON.stringify(hasil)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "model.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  const perKelas = fitur
    ? KELAS.map((_, c) => fitur.y.filter((v, i) => v === c && !fitur.aug?.[i]).length)
    : [];
  const persenProgres = progres
    ? Math.round((progres.selesai / progres.total) * 100)
    : 0;

  return (
    <div className="space-y-4">
      {/* ===== 1. Dataset ===== */}
      <Kartu judul="1. Dataset (folder TrashNet)">
        <p className="mb-3 text-xs text-slate-500">
          Pilih folder yang langsung berisi subfolder{" "}
          <code>{KELAS.join(", ")}</code>. Foto dibaca di komputermu (tidak
          diunggah ke mana pun). Disarankan memakai Chrome atau Edge.
        </p>

        <div className="mb-3 flex flex-wrap items-center gap-3 text-sm">
          <label className="flex items-center gap-2">
            Batas foto per kelas
            <input
              type="number"
              min="0"
              value={maksPerKelas}
              onChange={(e) => setMaksPerKelas(e.target.value)}
              className="w-20 rounded border border-blue-200 px-2 py-1"
            />
            <span className="text-xs text-slate-400">
              (0 = semua; isi 30 untuk uji coba cepat)
            </span>
          </label>
        </div>

        <label className="mb-3 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={augmentasi}
            onChange={(e) => setAugmentasi(e.target.checked)}
          />
          Augmentasi data latih (balik, putar, ubah kecerahan: tiap foto jadi{" "}
          {JUMLAH_VARIASI + 1}×)
        </label>

        <label
          className={`block rounded-lg bg-blue-600 px-4 py-3 text-center font-medium text-white ${
            sibuk ? "opacity-40" : "cursor-pointer hover:bg-blue-700"
          }`}
        >
          Pilih Folder Dataset
          <input
            type="file"
            webkitdirectory=""
            directory=""
            multiple
            disabled={sibuk}
            onChange={pilihFolder}
            className="hidden"
          />
        </label>

        {progres && (
          <div className="mt-3">
            <div className="h-2 rounded-full bg-blue-50">
              <div
                className="h-2 rounded-full bg-blue-500"
                style={{ width: `${persenProgres}%` }}
              />
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {progres.selesai} / {progres.total} foto ({persenProgres}%)
            </p>
          </div>
        )}

        {fitur && (
          <div className="mt-3">
            <p className="text-sm">
              Fitur tersedia untuk <b>{fitur.aug ? fitur.aug.filter((a) => !a).length : fitur.y.length}</b> foto
              {fitur.aug && fitur.aug.some(Boolean) && ` (+${fitur.aug.filter(Boolean).length} hasil augmentasi)`}
              {fitur.waktu && (
                <span className="text-xs text-slate-400">
                  {" "}
                  (diekstraksi {new Date(fitur.waktu).toLocaleString("id-ID")})
                </span>
              )}
            </p>
            <ul className="mt-2 flex flex-wrap gap-2 text-xs">
              {KELAS.map((k, i) => (
                <li
                  key={k}
                  className="rounded-full bg-blue-50 px-3 py-1 text-blue-700"
                >
                  {NAMA_ID[k]}: {perKelas[i]}
                </li>
              ))}
            </ul>
          </div>
        )}
      </Kartu>

      {/* ===== 2. Pengaturan & latih ===== */}
      <Kartu judul="2. Latih Model SVM (kernel RBF)">
        <div className="grid gap-3 text-sm sm:grid-cols-2">
          <label className="flex items-center justify-between gap-2">
            Data uji (%)
            <input
              type="number"
              min="10"
              max="40"
              value={rasioUji}
              onChange={(e) => setRasioUji(e.target.value)}
              className="w-24 rounded border border-blue-200 px-2 py-1"
            />
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={seimbang}
              onChange={(e) => setSeimbang(e.target.checked)}
            />
            Seimbangkan bobot kelas
          </label>
          <label className="flex items-center gap-2 sm:col-span-2">
            <input
              type="checkbox"
              checked={gridSearch}
              onChange={(e) => setGridSearch(e.target.checked)}
            />
            Cari C dan gamma otomatis (grid search {GRID_C.length}×
            {GRID_GAMMA.length})
          </label>
          <label className="flex items-center justify-between gap-2">
            C
            <input
              type="number"
              step="any"
              value={C}
              disabled={gridSearch}
              onChange={(e) => setC(e.target.value)}
              className="w-24 rounded border border-blue-200 px-2 py-1 disabled:bg-slate-100"
            />
          </label>
          <label className="flex items-center justify-between gap-2">
            gamma
            <input
              type="number"
              step="any"
              value={gamma}
              disabled={gridSearch}
              onChange={(e) => setGamma(e.target.value)}
              className="w-24 rounded border border-blue-200 px-2 py-1 disabled:bg-slate-100"
            />
          </label>
        </div>

        <button
          onClick={latih}
          disabled={!fitur || sibuk}
          className="mt-4 w-full rounded-lg bg-blue-600 px-4 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-40"
        >
          {sibuk && !progres ? "Memproses..." : "Latih & Evaluasi"}
        </button>
        {status && <p className="mt-2 text-sm text-blue-700">{status}</p>}
        {!fitur && (
          <p className="mt-2 text-xs text-slate-400">
            Ekstraksi fitur dataset dulu (langkah 1).
          </p>
        )}
      </Kartu>

      {pesan && <p className="text-sm text-blue-700">{pesan}</p>}

      {/* ===== 3. Hasil ===== */}
      {hasil && (
        <>
          <Kartu judul="3. Hasil Evaluasi (data uji)">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Angka label="Akurasi uji" nilai={persen(hasil.metrik.akurasi)} />
              <Angka label="Macro-F1" nilai={persen(hasil.metrik.macroF1)} />
              <Angka label="Akurasi latih" nilai={persen(hasil.akurasiLatih)} />
              <Angka
                label="Waktu latih"
                nilai={`${hasil.waktuLatih.toFixed(1)} dtk`}
              />
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Data latih {hasil.jumlahLatih}, data uji {hasil.jumlahUji}.
              Parameter: C = {hasil.C}, gamma = {hasil.gamma}
              {hasil.seimbang ? ", bobot kelas seimbang" : ""}.
            </p>

            <button
              onClick={unduhModel}
              className="mt-3 text-sm font-medium text-blue-600 underline"
            >
              Unduh model (model.json)
            </button>
            <p className="text-xs text-slate-400">
              Taruh file ini di folder <code>public/</code> agar halaman
              Klasifikasi memuatnya otomatis di perangkat lain.
            </p>

            {hasil.akurasiLatih - hasil.metrik.akurasi > 0.15 && (
              <p className="mt-2 text-xs text-amber-600">
                Akurasi latih jauh di atas akurasi uji, tanda model cenderung
                overfitting. Coba C lebih kecil atau gamma lebih kecil.
              </p>
            )}
          </Kartu>

          {hasil.grid && (
            <Kartu judul="Hasil Grid Search (akurasi pada data validasi)">
              <div className="overflow-x-auto">
                <table className="w-full text-center text-sm">
                  <thead>
                    <tr>
                      <th className="p-1 text-left text-xs font-normal text-slate-400">
                        C \ gamma
                      </th>
                      {GRID_GAMMA.map((g) => (
                        <th key={g} className="p-1 font-medium text-blue-700">
                          {g}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {GRID_C.map((c) => (
                      <tr key={c}>
                        <th className="p-1 text-left font-medium text-blue-700">
                          {c}
                        </th>
                        {GRID_GAMMA.map((g) => {
                          const e = hasil.grid.find(
                            (x) => x.C === c && x.gamma === g,
                          );
                          const terbaik = c === hasil.C && g === hasil.gamma;
                          return (
                            <td
                              key={g}
                              className={`border border-white p-2 ${
                                terbaik
                                  ? "bg-blue-600 font-semibold text-white"
                                  : "bg-blue-50"
                              }`}
                            >
                              {e ? persen(e.akurasi) : "-"}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Kartu>
          )}

          <Kartu judul="Confusion Matrix">
            <ConfusionMatrix cm={hasil.cm} />
            <p className="mt-2 text-xs text-slate-500">
              Biru = prediksi benar, merah = salah. Angka adalah jumlah foto
              uji.
            </p>
          </Kartu>

          <Kartu judul="Metrik per Kelas">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-slate-500">
                    <th className="p-1">Kelas</th>
                    <th className="p-1 text-right">Jumlah uji</th>
                    <th className="p-1 text-right">Precision</th>
                    <th className="p-1 text-right">Recall</th>
                    <th className="p-1 text-right">F1</th>
                  </tr>
                </thead>
                <tbody>
                  {hasil.metrik.perKelas.map((m, i) => (
                    <tr key={i} className="border-t border-blue-50">
                      <td className="p-1 font-medium text-blue-700">
                        {NAMA_ID[KELAS[i]]}
                      </td>
                      <td className="p-1 text-right">{m.support}</td>
                      <td className="p-1 text-right">{persen(m.precision)}</td>
                      <td className="p-1 text-right">{persen(m.recall)}</td>
                      <td className="p-1 text-right">{persen(m.f1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Kartu>
        </>
      )}

      {(fitur || hasil) && (
        <button
          onClick={hapusSemua}
          className="text-xs text-slate-400 underline"
        >
          Hapus fitur dan model tersimpan
        </button>
      )}
    </div>
  );
}
