import { useState } from "react";
import { ADA_TAB_LATIH } from "./config";
import Klasifikasi from "./pages/Klasifikasi";
import Riwayat from "./pages/Riwayat";
import LatihEvaluasi from "./pages/LatihEvaluasi";

// Tab Latih & Evaluasi hanya ada saat pengembangan (npm run dev), tidak di situs publik
const TAB = [
  { id: "klasifikasi", label: "Klasifikasi" },
  { id: "riwayat", label: "Riwayat" },
  ...(ADA_TAB_LATIH ? [{ id: "latih", label: "Latih & Evaluasi" }] : []),
];

export default function App() {
  const [tab, setTab] = useState("klasifikasi");
  // Bertambah setiap model dilatih/dihapus agar halaman Klasifikasi memuat ulang modelnya
  const [versiModel, setVersiModel] = useState(0);

  return (
    <div className="min-h-screen bg-white text-slate-800">
      <header className="bg-blue-600 px-4 pt-6 text-white">
        <div className="mx-auto max-w-5xl">
          <h1 className="text-xl font-bold sm:text-2xl">
            Sistem Klasifikasi Sampah Berbasis Citra
          </h1>
          <p className="mt-1 text-sm text-blue-100">
            Deteksi dan pemilahan jenis sampah dari foto atau kamera (SVM RBF)
          </p>
          <nav className="mt-4 flex gap-1 overflow-x-auto">
            {TAB.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`whitespace-nowrap rounded-t-lg px-4 py-2 text-sm font-medium ${
                  tab === t.id
                    ? "bg-white text-blue-700"
                    : "text-blue-100 hover:bg-blue-500"
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* Halaman tetap dirender (hanya disembunyikan) agar state-nya tidak hilang saat pindah tab */}
      <main className="mx-auto max-w-5xl p-4">
        <div className={tab === "klasifikasi" ? "" : "hidden"}>
          <Klasifikasi
            aktif={tab === "klasifikasi"}
            versiModel={versiModel}
            keTabLatih={ADA_TAB_LATIH ? () => setTab("latih") : undefined}
          />
        </div>
        <div className={tab === "riwayat" ? "" : "hidden"}>
          <Riwayat aktif={tab === "riwayat"} />
        </div>
        {ADA_TAB_LATIH && (
          <div className={tab === "latih" ? "" : "hidden"}>
            <LatihEvaluasi onModelBerubah={() => setVersiModel((v) => v + 1)} />
          </div>
        )}
      </main>
    </div>
  );
}
