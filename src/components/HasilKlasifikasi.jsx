import { KELAS, NAMA_ID } from "../lib/kelas";
import { REKOMENDASI } from "../lib/rekomendasi";

// Kartu hasil: jenis sampah, persentase tiap kelas, dan (jika tidak ringkas) rekomendasi penanganan
export default function HasilKlasifikasi({
  label,
  probabilitas,
  ringkas = false,
}) {
  const nama = KELAS[label];
  const rek = REKOMENDASI[nama];
  const yakin = probabilitas ? probabilitas[label] : null;
  const urut = probabilitas
    ? probabilitas.map((p, i) => [i, p]).sort((a, b) => b[1] - a[1])
    : [];

  return (
    <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
      <p className="text-sm text-slate-500">Jenis sampah terdeteksi</p>
      <p className="text-2xl font-bold text-blue-700">
        {NAMA_ID[nama]}
        {yakin !== null && (
          <span className="ml-2 text-base font-medium text-slate-500">
            {Math.round(yakin * 100)}%
          </span>
        )}
      </p>

      {yakin !== null && yakin < 0.5 && (
        <p className="mt-1 text-xs text-amber-600">
          Keyakinan rendah. Coba foto lebih dekat dengan latar polos dan cahaya
          yang cukup.
        </p>
      )}

      {urut.length > 0 && (
        <div className="mt-3 space-y-2">
          {urut.map(([i, p]) => (
            <div key={i}>
              <div className="flex justify-between text-xs">
                <span>{NAMA_ID[KELAS[i]]}</span>
                <span>{Math.round(p * 100)}%</span>
              </div>
              <div className="h-2 rounded-full bg-white">
                <div
                  className="h-2 rounded-full bg-blue-500"
                  style={{ width: `${p * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {!ringkas && rek && (
        <div className="mt-4 border-t border-blue-100 pt-3">
          <p className="text-sm font-semibold text-blue-700">
            Rekomendasi penanganan
          </p>
          <p className="mt-1 text-sm">
            Buang ke: <b>{rek.tempat}</b>
          </p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-slate-600">
            {rek.tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
