import { KELAS, NAMA_ID } from '../lib/kelas'

// Confusion matrix: baris = kelas asli, kolom = kelas prediksi.
// Diagonal (benar) berwarna biru, di luar diagonal (salah) berwarna merah;
// semakin pekat = semakin besar proporsinya terhadap jumlah data kelas aslinya.
export default function ConfusionMatrix({ cm }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[420px] border-collapse text-center text-xs sm:text-sm">
        <thead>
          <tr>
            <th className="p-1 text-left text-xs font-normal text-slate-400">Asli ↓ / Prediksi →</th>
            {KELAS.map((k) => (
              <th key={k} className="p-1 font-medium text-blue-700">
                {NAMA_ID[k]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {cm.map((baris, i) => {
            const total = baris.reduce((a, b) => a + b, 0)
            return (
              <tr key={i}>
                <th className="p-1 text-left font-medium text-blue-700">{NAMA_ID[KELAS[i]]}</th>
                {baris.map((n, j) => {
                  const frac = total ? n / total : 0
                  const warna = i === j ? '37,99,235' : '220,38,38'
                  return (
                    <td
                      key={j}
                      className={`border border-white p-2 ${i === j ? 'font-semibold' : ''}`}
                      style={{
                        backgroundColor: `rgba(${warna},${frac * 0.9})`,
                        color: frac > 0.5 ? '#fff' : '#1e293b',
                      }}
                      title={`${NAMA_ID[KELAS[i]]} diprediksi ${NAMA_ID[KELAS[j]]}: ${n} (${(frac * 100).toFixed(1)}%)`}
                    >
                      {n}
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}