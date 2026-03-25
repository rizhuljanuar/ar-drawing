// =============================================================
// AR Drawing — Logika Utama (Hand Tracking + Menggambar)
// Aesthetic: Neon glow lines + dark overlay + hand landmark viz
// Kontrol: Tahan D = gambar, SPACE = hapus
// =============================================================

// --- Impor library MediaPipe ---
import { Hands, HAND_CONNECTIONS } from '@mediapipe/hands';
import { Camera } from '@mediapipe/camera_utils';

// =============================================================
// 1. AMBIL REFERENSI ELEMEN DOM
// =============================================================

// Elemen video tersembunyi untuk stream webcam
const videoElement = document.getElementById('webcamVideo');

// Canvas utama — menampilkan SEMUA: webcam + overlay + landmark + garis
const mainCanvas = document.getElementById('mainCanvas');
const ctx = mainCanvas.getContext('2d');

// Overlay loading saat model AI sedang dimuat
const loadingOverlay = document.getElementById('loadingOverlay');

// Status badge di pojok kiri atas
const statusBadge = document.getElementById('statusBadge');
const statusText = document.getElementById('statusText');

// =============================================================
// 2. VARIABEL STATE
// =============================================================

// --- State menggambar ---
// Posisi "pen" saat ini (setelah smoothing/lerp)
let smoothX = null;
let smoothY = null;

// Array untuk menyimpan semua garis yang sudah digambar
// Setiap garis adalah array of {x, y} points
let lines = [];

// Garis yang sedang digambar saat ini
let currentLine = [];

// --- State kontrol ---
// Apakah tombol D sedang ditekan (mode menggambar aktif)
let isDrawing = false;

// Apakah model sudah siap
let isModelReady = false;

// Apakah tangan terdeteksi pada frame ini
let handDetected = false;

// --- Konstanta visual (sesuai referensi IG reel) ---
const NEON_COLOR = '#F5D061';            // Warna neon emas untuk garis
const NEON_GLOW_BLUR = 15;              // Intensitas efek glow
const LINE_WIDTH = 6;                    // Ketebalan garis gambar
const OVERLAY_COLOR = 'rgba(10, 6, 2, 0.85)'; // Overlay gelap di atas webcam
const LANDMARK_COLOR = '#FFFFFF';        // Warna titik landmark tangan
const CONNECTOR_COLOR = 'rgba(245, 208, 97, 0.3)'; // Warna garis penghubung landmark
const SMOOTHING_FACTOR = 0.45;           // Faktor smoothing lerp (0-1, semakin tinggi = semakin responsif)

// =============================================================
// 3. FUNGSI UNTUK MENGATUR UKURAN CANVAS
// =============================================================

/**
 * Menyesuaikan ukuran canvas agar sesuai dengan ukuran jendela browser.
 * Canvas CSS sudah di-mirror via transform: scaleX(-1) di CSS.
 */
function resizeCanvas() {
  const width = window.innerWidth;
  const height = window.innerHeight;

  // Hanya resize jika ukuran benar-benar berubah
  if (mainCanvas.width !== width || mainCanvas.height !== height) {
    mainCanvas.width = width;
    mainCanvas.height = height;
  }
}

// Atur ukuran canvas saat halaman dimuat
resizeCanvas();

// Atur ulang saat jendela browser di-resize
window.addEventListener('resize', resizeCanvas);

// =============================================================
// 4. EVENT LISTENER KEYBOARD
// =============================================================

// Saat tombol ditekan
document.addEventListener('keydown', (e) => {
  // D: aktifkan mode menggambar
  if ((e.key === 'd' || e.key === 'D') && !isDrawing) {
    isDrawing = true;
    // Mulai garis baru saat D pertama kali ditekan
    currentLine = [];
    lines.push(currentLine);
  }

  // SPACE: hapus semua gambar
  if (e.code === 'Space') {
    e.preventDefault(); // Mencegah scroll halaman
    lines = [];
    currentLine = [];
    smoothX = null;
    smoothY = null;
  }
});

// Saat tombol dilepas
document.addEventListener('keyup', (e) => {
  // D dilepas: hentikan mode menggambar
  if (e.key === 'd' || e.key === 'D') {
    isDrawing = false;
    currentLine = [];
    // Reset smooth position agar tidak ada lompatan garis
    smoothX = null;
    smoothY = null;
  }
});

// =============================================================
// 5. FUNGSI MENGGAMBAR LANDMARK TANGAN
// =============================================================

/**
 * Menggambar titik-titik landmark dan garis penghubung pada tangan.
 * Ini memberikan visualisasi kerangka tangan seperti di referensi.
 *
 * @param {Array} landmarks - Array 21 titik landmark tangan dari MediaPipe
 * @param {number} w - Lebar canvas
 * @param {number} h - Tinggi canvas
 */
function drawHandLandmarks(landmarks, w, h) {
  // --- Gambar garis penghubung (connectors) antar landmark ---
  ctx.strokeStyle = CONNECTOR_COLOR;
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';

  // HAND_CONNECTIONS berisi pasangan indeks landmark yang terhubung
  for (const connection of HAND_CONNECTIONS) {
    const startIdx = connection[0];
    const endIdx = connection[1];
    const start = landmarks[startIdx];
    const end = landmarks[endIdx];

    ctx.beginPath();
    ctx.moveTo(start.x * w, start.y * h);
    ctx.lineTo(end.x * w, end.y * h);
    ctx.stroke();
  }

  // --- Gambar titik landmark (dots) ---
  ctx.fillStyle = LANDMARK_COLOR;
  ctx.shadowColor = 'transparent'; // Matikan glow untuk landmark dots
  ctx.shadowBlur = 0;

  for (const lm of landmarks) {
    ctx.beginPath();
    ctx.arc(lm.x * w, lm.y * h, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

// =============================================================
// 6. FUNGSI MENGGAMBAR GARIS NEON
// =============================================================

/**
 * Merender semua garis yang tersimpan dengan efek neon glow.
 * Setiap garis terdiri dari array titik {x, y}.
 */
function drawNeonLines() {
  // Atur properti visual garis neon
  ctx.strokeStyle = NEON_COLOR;
  ctx.lineWidth = LINE_WIDTH;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = NEON_COLOR;
  ctx.shadowBlur = NEON_GLOW_BLUR;

  // Gambar setiap garis
  for (const line of lines) {
    if (line.length < 2) continue; // Minimal 2 titik untuk membuat garis

    ctx.beginPath();
    ctx.moveTo(line[0].x, line[0].y);

    // Gunakan quadratic curve untuk membuat garis lebih halus
    for (let i = 1; i < line.length - 1; i++) {
      // Titik tengah antara 2 titik berurutan untuk membuat kurva halus
      const midX = (line[i].x + line[i + 1].x) / 2;
      const midY = (line[i].y + line[i + 1].y) / 2;
      ctx.quadraticCurveTo(line[i].x, line[i].y, midX, midY);
    }

    // Garis terakhir langsung ke titik akhir
    const last = line[line.length - 1];
    ctx.lineTo(last.x, last.y);
    ctx.stroke();
  }

  // Reset shadow setelah selesai menggambar
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
}

// =============================================================
// 7. FUNGSI CALLBACK HASIL DETEKSI TANGAN
// =============================================================

/**
 * Dipanggil setiap kali MediaPipe Hands selesai memproses satu frame.
 * Alur: render webcam → overlay gelap → landmark tangan → garis neon
 *
 * @param {Object} results - Hasil deteksi dari MediaPipe
 */
function onResults(results) {
  // --- Sembunyikan loading overlay saat hasil pertama diterima ---
  if (!isModelReady) {
    isModelReady = true;
    loadingOverlay.classList.add('hidden');
  }

  const w = mainCanvas.width;
  const h = mainCanvas.height;

  // --- Langkah 1: Gambar frame webcam ke canvas ---
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(results.image, 0, 0, w, h);

  // --- Langkah 2: Terapkan overlay gelap semi-transparan ---
  // Ini membuat latar belakang menjadi gelap sehingga garis neon lebih kontras
  ctx.fillStyle = OVERLAY_COLOR;
  ctx.fillRect(0, 0, w, h);

  // --- Langkah 3: Proses tangan jika terdeteksi ---
  if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
    handDetected = true;
    const landmarks = results.multiHandLandmarks[0];

    // Gambar visualisasi landmark tangan (kerangka jari)
    drawHandLandmarks(landmarks, w, h);

    // Ambil posisi ujung jari telunjuk (INDEX_FINGER_TIP = landmark ke-8)
    const indexTip = landmarks[8];

    // Konversi koordinat normalized (0-1) ke pixel canvas
    const targetX = indexTip.x * w;
    const targetY = indexTip.y * h;

    // --- Motion Smoothing menggunakan Linear Interpolation (Lerp) ---
    // Alih-alih langsung menggunakan koordinat asli yang "goyang",
    // kita gerakkan posisi pen secara bertahap menuju target.
    // Ini menghasilkan garis yang lebih halus dan natural.
    if (smoothX === null || smoothY === null) {
      // Inisialisasi posisi pertama kali tanpa lerp
      smoothX = targetX;
      smoothY = targetY;
    } else {
      // Lerp: posisi baru = posisi lama + (target - posisi lama) * faktor
      smoothX += (targetX - smoothX) * SMOOTHING_FACTOR;
      smoothY += (targetY - smoothY) * SMOOTHING_FACTOR;
    }

    // --- Tambahkan titik ke garis jika mode menggambar aktif (D ditekan) ---
    if (isDrawing && currentLine === lines[lines.length - 1]) {
      currentLine.push({ x: smoothX, y: smoothY });

      // Perbarui status menjadi "Menggambar"
      statusBadge.className = 'drawing';
      statusText.textContent = 'Menggambar ✏️';
    } else {
      // Tangan terdeteksi tapi D tidak ditekan
      statusBadge.className = 'tracking';
      statusText.textContent = 'Tangan terdeteksi 👋';
    }
  } else {
    // --- Tidak ada tangan terdeteksi ---
    handDetected = false;
    smoothX = null;
    smoothY = null;

    statusBadge.className = 'no-hand';
    statusText.textContent = 'Tangan tidak terdeteksi';
  }

  // --- Langkah 4: Gambar semua garis neon yang tersimpan ---
  drawNeonLines();

  ctx.restore();
}

// =============================================================
// 8. INISIALISASI MEDIAPIPE HANDS
// =============================================================

// Buat instance MediaPipe Hands
// locateFile mengarahkan ke CDN untuk memuat file model WASM
const hands = new Hands({
  locateFile: (file) => {
    return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
  }
});

// Konfigurasi opsi deteksi tangan
hands.setOptions({
  maxNumHands: 1,              // Hanya 1 tangan untuk performa maksimal
  modelComplexity: 1,          // Model penuh (lebih akurat)
  minDetectionConfidence: 0.7, // Confidence deteksi minimal 70%
  minTrackingConfidence: 0.5   // Confidence tracking minimal 50%
});

// Daftarkan callback untuk menerima hasil deteksi
hands.onResults(onResults);

// =============================================================
// 9. INISIALISASI KAMERA (WEBCAM)
// =============================================================

// Buat instance Camera yang terhubung ke elemen video
const camera = new Camera(videoElement, {
  // Callback setiap frame webcam baru tersedia
  onFrame: async () => {
    // Kirim frame saat ini ke MediaPipe untuk diproses
    await hands.send({ image: videoElement });
  },
  width: 1280,   // Resolusi webcam yang diminta
  height: 720
});

// Mulai stream webcam (akan meminta izin kamera dari pengguna)
camera.start()
  .then(() => {
    console.log('✅ Kamera berhasil dimulai!');
  })
  .catch((err) => {
    console.error('❌ Gagal memulai kamera:', err);
    // Tampilkan pesan error di overlay loading
    loadingOverlay.querySelector('h2').textContent = 'Gagal Mengakses Kamera';
    loadingOverlay.querySelector('p').textContent =
      'Pastikan Anda mengizinkan akses kamera di browser.';
    loadingOverlay.querySelector('.spinner').style.display = 'none';
  });
