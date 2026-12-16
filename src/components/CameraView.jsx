import { useEffect, useRef, useState } from "react";

const JEDA_LIVE_MS = 700; // deteksi langsung: klasifikasi satu frame tiap 0,7 detik

function pesanError(e) {
  if (e?.name === "NotAllowedError")
    return "Izin kamera ditolak. Klik ikon gembok di address bar browser, izinkan kamera, lalu coba lagi.";
  if (e?.name === "NotFoundError")
    return "Kamera tidak ditemukan di perangkat ini.";
  if (e?.name === "NotReadableError")
    return "Kamera sedang dipakai aplikasi lain.";
  return "Tidak bisa mengakses kamera.";
}

// Tampilan kamera. Props:
//  aktif      : false -> kamera otomatis dimatikan (mis. saat pindah tab)
//  onAmbil    : dipanggil dengan <canvas> berisi foto saat tombol "Ambil foto" ditekan
//  onFrame    : dipanggil dengan <video> tiap JEDA_LIVE_MS saat deteksi langsung aktif
//  onLiveMati : dipanggil saat deteksi langsung berhenti (agar hasil live dibersihkan)
export default function CameraView({ aktif, onAmbil, onFrame, onLiveMati }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const onFrameRef = useRef(onFrame);
  const [nyala, setNyala] = useState(false);
  const [live, setLive] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    onFrameRef.current = onFrame;
  });

  async function nyalakan() {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      return setError(
        "Browser tidak mendukung kamera, atau halaman tidak dibuka lewat localhost/HTTPS.",
      );
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } }, // utamakan kamera belakang di HP
        audio: false,
      });
      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      setNyala(true);
    } catch (e) {
      setError(pesanError(e));
    }
  }

  function matikan() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setNyala(false);
    setLive(false);
    onLiveMati?.();
  }

  // Matikan kamera saat tab tidak aktif dan saat komponen dilepas
  useEffect(() => {
    if (!aktif && streamRef.current) matikan();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aktif]);
  useEffect(
    () => () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    },
    [],
  );

  // Loop deteksi langsung
  useEffect(() => {
    if (!live || !nyala) return;
    const id = setInterval(() => {
      const v = videoRef.current;
      if (v && v.readyState >= 2 && v.videoWidth > 0) onFrameRef.current?.(v);
    }, JEDA_LIVE_MS);
    return () => clearInterval(id);
  }, [live, nyala]);

  function ubahLive(nilai) {
    setLive(nilai);
    if (!nilai) onLiveMati?.();
  }

  function ambil() {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d").drawImage(v, 0, 0);
    onAmbil(c);
  }

  return (
    <div>
      <div className="relative overflow-hidden rounded-xl bg-slate-900">
        <video
          ref={videoRef}
          playsInline
          muted
          className={`aspect-[4/3] w-full object-contain ${nyala ? "" : "invisible"}`}
        />
        {!nyala && (
          <p className="absolute inset-0 flex items-center justify-center px-4 text-center text-sm text-slate-400">
            Kamera belum menyala
          </p>
        )}
      </div>

      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

      {!nyala ? (
        <button
          onClick={nyalakan}
          className="mt-3 w-full rounded-lg bg-blue-600 px-4 py-3 font-medium text-white hover:bg-blue-700"
        >
          Nyalakan kamera
        </button>
      ) : (
        <div className="mt-3 space-y-3">
          <button
            onClick={ambil}
            className="w-full rounded-lg bg-blue-600 px-4 py-3 font-medium text-white hover:bg-blue-700"
          >
            Ambil foto &amp; klasifikasi
          </button>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={live}
              onChange={(e) => ubahLive(e.target.checked)}
            />
            Deteksi langsung (otomatis tiap 0,7 detik, tidak masuk riwayat)
          </label>
          <button
            onClick={matikan}
            className="text-xs text-slate-400 underline"
          >
            Matikan kamera
          </button>
        </div>
      )}
    </div>
  );
}
