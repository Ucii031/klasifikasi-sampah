// Rekomendasi tempat sampah dan tips penanganan per jenis sampah.
// Isi bebas disesuaikan dengan kebijakan kampus/daerahmu (warna & nama tong sampah berbeda-beda).
export const REKOMENDASI = {
  cardboard: {
    tempat: "Tempat sampah kertas/karton (anorganik daur ulang)",
    tips: [
      "Pipihkan dan lipat kardus agar hemat ruang.",
      "Jaga tetap kering, lepaskan lakban dan plastik pembungkusnya.",
      "Kardus yang basah atau berminyak sulit didaur ulang, buang ke residu.",
    ],
    warna: "bg-amber-100 text-amber-800",
  },
  glass: {
    tempat: "Tempat sampah kaca (anorganik daur ulang)",
    tips: [
      'Bungkus pecahan kaca dengan kertas tebal atau kain, beri tanda "pecahan kaca".',
      "Botol/toples utuh: kosongkan dan bilas sebelum dibuang.",
      "Jangan campur dengan cermin, keramik, atau lampu karena bahannya berbeda.",
    ],
    warna: "bg-emerald-100 text-emerald-800",
  },
  metal: {
    tempat: "Tempat sampah logam/anorganik daur ulang",
    tips: [
      "Kosongkan dan bilas kaleng, lalu pipihkan jika memungkinkan.",
      "Hati-hati dengan tepi yang tajam.",
      "Kaleng aerosol dan baterai termasuk limbah B3, buang ke tempat khusus.",
    ],
    warna: "bg-slate-200 text-slate-700",
  },
  paper: {
    tempat: "Tempat sampah kertas (anorganik daur ulang)",
    tips: [
      "Pastikan kertas kering dan bersih.",
      "Kertas bekas makanan berminyak dan tisu bekas masuk ke residu.",
      "Lepaskan staples atau klip jika mudah dilepas.",
    ],
    warna: "bg-sky-100 text-sky-800",
  },
  plastic: {
    tempat: "Tempat sampah plastik (anorganik daur ulang)",
    tips: [
      "Kosongkan dan bilas wadah, pipihkan botol untuk menghemat ruang.",
      "Pisahkan tutup atau label jika mudah dilepas.",
      "Plastik kemasan yang kotor atau berminyak sulit didaur ulang, buang ke residu.",
    ],
    warna: "bg-orange-100 text-orange-800",
  },
  trash: {
    tempat: "Tempat sampah residu (umum)",
    tips: [
      "Untuk sampah yang tidak bisa didaur ulang atau dikomposkan.",
      "Bungkus rapat agar tidak berceceran.",
      "Pisahkan limbah B3 (baterai, lampu, elektronik) ke tempat pengumpulan khusus.",
    ],
    warna: "bg-rose-100 text-rose-800",
  },
};
