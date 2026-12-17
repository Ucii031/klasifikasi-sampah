import { useCallback, useEffect, useRef, useState } from "react";
import ImagePicker from "../components/ImagePicker";
import CameraView from "../components/CameraView";
import HasilKlasifikasi from "../components/HasilKlasifikasi";
import PipelineViewer from "../components/PipelineViewer";
import { proses, balikHorizontal } from "../lib/pipeline";
import { muat, prediksiSatu, prediksiRata, bebaskan } from "../lib/svm";
import { muatModelTersimpan } from "../lib/penyimpanan";
import { tambahRiwayat, buatId, buatThumbnail } from "../lib/riwayat";
import { ADA_TAB_LATIH } from "../config";

export default function Klasifikasi({ aktif, versiModel, keTabLatih }) {
  const [mode, setMode] = useState("unggah"); // 'unggah' | 'kamera'
  const [model, setModel] = useState(null);
  const [infoModel, setInfoModel] = useState(null);
  const [hasil, setHasil] = useState(null); // hasil klasifikasi foto (unggah / ambil foto)
  const [live, setLive] = useState(null); // hasil deteksi langsung
  const [bukaPipeline, setBukaPipeline] = useState(false);
  const [pesan, setPesan] = useState("");
  const modelRef = useRef(null);

  // Muat model. Situs publik selalu memakai public/model.json (model resmi).
  // Saat pengembangan (localhost), model hasil latih di browser dipakai lebih dulu.
  // Dimuat ulang tiap versiModel berubah.
  useEffect(() => {
    let batal = false;
    let dimuat = null;

    async function siapkan() {
      let data = ADA_TAB_LATIH ? muatModelTersimpan() : null;
      if (!data?.model) {
        try {
          const r = await fetch(`${import.meta.env.BASE_URL}model.json`);
          if (r.ok) data = await r.json();
        } catch {
          /* tidak ada model bawaan */
        }
      }
      if (batal) return;
      if (!data?.model) {
        modelRef.current = null;
        setModel(null);
        setInfoModel(null);
        return;
      }
      try {
        dimuat = muat(data.model);
        modelRef.current = dimuat;
        setModel(dimuat);
        setInfoModel({ akurasi: data.metrik?.akurasi });
        setPesan("");
      } catch (e) {
        console.error(e);
        setPesan(
          ADA_TAB_LATIH
            ? "Model tersimpan tidak bisa dimuat. Latih ulang di tab Latih & Evaluasi."
            : "Model tidak bisa dimuat. Coba muat ulang halaman.",
        );
      }
    }
    siapkan();

    return () => {
      batal = true;
      if (dimuat) bebaskan(dimuat);
    };
  }, [versiModel]);

  // Klasifikasi satu foto (dari unggahan atau kamera), lalu simpan ke riwayat
  function klasifikasiFoto(sumber, jenis) {
    if (!model) {
      return setPesan(
        ADA_TAB_LATIH
          ? "Model belum tersedia. Latih dulu di tab Latih & Evaluasi."
          : "Model belum tersedia. Coba muat ulang halaman.",
      );
    }
    try {
      const pipeline = proses(sumber);
      // Test-time augmentation: rata-ratakan prediksi citra asli dan citra yang dibalik
      const { label, probabilitas } = prediksiRata(model, [
        pipeline.vektor,
        proses(balikHorizontal(sumber)).vektor,
      ]);
      const entri = {
        id: buatId(),
        waktu: new Date().toISOString(),
        sumber: jenis,
        label,
        probabilitas,
        gambar: buatThumbnail(sumber),
      };
      const tersimpan = tambahRiwayat(entri);
      setHasil({ ...entri, pipeline });
      setPesan(
        tersimpan
          ? ""
          : "Hasil tidak bisa disimpan ke riwayat (penyimpanan browser penuh).",
      );
    } catch (e) {
      console.error(e);
      setPesan("Gagal memproses citra. Coba foto lain.");
    }
  }

  // Deteksi langsung: hanya prediksi, tidak disimpan ke riwayat
  const saatFrame = useCallback((video) => {
    const m = modelRef.current;
    if (!m) return;
    try {
      setLive(prediksiSatu(m, proses(video).vektor));
    } catch (e) {
      console.error(e);
    }
  }, []);

  return (
    <div className="space-y-4">
      {!model && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          {ADA_TAB_LATIH ? (
            <>
              Model klasifikasi belum ada. Latih dulu di tab{" "}
              <b>Latih &amp; Evaluasi</b> (pilih dataset, lalu klik Latih).{" "}
              <button onClick={keTabLatih} className="font-medium underline">
                Ke tab Latih &amp; Evaluasi
              </button>
            </>
          ) : (
            <>
              Model klasifikasi belum tersedia. Coba muat ulang halaman, atau
              hubungi pengelola situs.
            </>
          )}
        </div>
      )}
      {model && infoModel?.akurasi != null && (
        <p className="text-xs text-slate-500">
          Model siap (akurasi uji {(infoModel.akurasi * 100).toFixed(1)}%).
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        {/* ===== Masukan ===== */}
        <section>
          <div className="mb-3 flex gap-1 rounded-lg bg-blue-50 p-1 text-sm font-medium">
            {[
              ["unggah", "Unggah Foto"],
              ["kamera", "Kamera"],
            ].map(([id, label]) => (
              <button
                key={id}
                onClick={() => setMode(id)}
                className={`flex-1 rounded-md px-3 py-2 ${
                  mode === id
                    ? "bg-white text-blue-700 shadow-sm"
                    : "text-slate-500"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {mode === "unggah" ? (
            <ImagePicker
              onChange={(el) => el && klasifikasiFoto(el, "unggah")}
            />
          ) : (
            <CameraView
              aktif={aktif && mode === "kamera"}
              onAmbil={(canvas) => klasifikasiFoto(canvas, "kamera")}
              onFrame={saatFrame}
              onLiveMati={() => setLive(null)}
            />
          )}

          {live && (
            <div className="mt-3">
              <p className="mb-1 text-xs text-slate-400">Deteksi langsung</p>
              <HasilKlasifikasi
                label={live.label}
                probabilitas={live.probabilitas}
                ringkas
              />
            </div>
          )}
          <p className="mt-3 text-xs text-slate-400">
            Foto satu objek dengan latar polos dan cahaya cukup agar hasilnya
            akurat.
          </p>
        </section>

        {/* ===== Hasil ===== */}
        <section className="space-y-4">
          <h2 className="font-semibold text-blue-700">Hasil Klasifikasi</h2>
          {pesan && <p className="text-sm text-red-600">{pesan}</p>}
          {hasil ? (
            <>
              <div className="flex items-start gap-3">
                <img
                  src={hasil.gambar}
                  alt="Foto yang diklasifikasikan"
                  className="h-24 w-24 rounded-lg border border-blue-100 object-cover"
                />
                <div className="flex-1">
                  <HasilKlasifikasi
                    label={hasil.label}
                    probabilitas={hasil.probabilitas}
                  />
                </div>
              </div>
              <p className="text-xs text-slate-400">
                Tersimpan di tab Riwayat.
              </p>

              <details onToggle={(e) => setBukaPipeline(e.currentTarget.open)}>
                <summary className="cursor-pointer text-sm font-medium text-blue-600">
                  Lihat tahapan pengolahan citra
                </summary>
                <div className="mt-3">
                  {bukaPipeline && <PipelineViewer hasil={hasil.pipeline} />}
                </div>
              </details>
            </>
          ) : (
            <p className="rounded-xl border border-dashed border-blue-200 p-6 text-center text-sm text-blue-400">
              Unggah foto atau ambil foto dengan kamera untuk melihat jenis
              sampahnya.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
