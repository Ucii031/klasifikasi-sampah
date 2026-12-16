// true hanya saat `npm run dev` (localhost). Pada hasil build yang dideploy nilainya false,
// sehingga tab Latih & Evaluasi tidak tampil di situs publik.
export const ADA_TAB_LATIH = import.meta.env.DEV;
