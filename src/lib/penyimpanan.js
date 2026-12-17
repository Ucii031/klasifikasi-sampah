// Penyimpanan di localStorage browser: fitur dataset dan model SVM terakhir.
// Semua fungsi aman dipanggil walau penyimpanan penuh/dimatikan (mengembalikan false/null).
// Fitur dataset (bisa puluhan ribu vektor) disimpan di IndexedDB karena melebihi batas localStorage.
const KUNCI_MODEL = 'model-svm-v2'

function bukaDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('trashnet-fitur', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('fitur')
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function dbOperasi(mode, fn) {
  const db = await bukaDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('fitur', mode)
    const req = fn(tx.objectStore('fitur'))
    tx.oncomplete = () => {
      db.close()
      resolve(req.result)
    }
    tx.onerror = () => reject(tx.error)
  })
}

export async function simpanFitur(data) {
  try {
    await dbOperasi('readwrite', (st) => st.put({ ...data, waktu: new Date().toISOString() }, 'v3'))
    return true
  } catch {
    return false
  }
}

export async function muatFitur() {
  try {
    return (await dbOperasi('readonly', (st) => st.get('v3'))) ?? null
  } catch {
    return null
  }
}

export async function hapusFitur() {
  try {
    await dbOperasi('readwrite', (st) => st.delete('v3'))
  } catch {
    /* abaikan */
  }
}

// laporan = hasil latihDanEvaluasi() tanpa objek model; model berupa hasil serialisasi()
export function simpanModel(laporan) {
  try {
    localStorage.setItem(KUNCI_MODEL, JSON.stringify({ ...laporan, waktu: new Date().toISOString() }))
    return true
  } catch {
    return false
  }
}

export function muatModelTersimpan() {
  try {
    const mentah = localStorage.getItem(KUNCI_MODEL)
    return mentah ? JSON.parse(mentah) : null
  } catch {
    return null
  }
}

export function hapusModel() {
  localStorage.removeItem(KUNCI_MODEL)
}