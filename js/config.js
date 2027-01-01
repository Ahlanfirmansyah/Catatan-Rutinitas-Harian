const STORAGE_KEY = 'questday_routine_tracker_v1';
const PERFECT_DAY_BONUS = 20;
const STREAK_FREEZE_COST = 150;

const CATEGORIES = [
  'Ibadah & Spiritual',
  'Olahraga & Kesehatan',
  'Belajar & Skill',
  'Produktivitas & Disiplin',
  'Hobi & Kreativitas',
  'Lainnya',
];

const DEFAULT_ROUTINES = [
  // 1. Ibadah & Spiritual
  { id: 'r_quran',       name: "Membaca Al-Qur'an (harian)",                                               points: 15, category: 'Ibadah & Spiritual' },
  { id: 'r_istighfar',   name: 'Istighfar 100x (harian)',                                                  points: 10, category: 'Ibadah & Spiritual' },

  // 2. Olahraga & Kesehatan
  { id: 'r_pushup',      name: 'Push-up — 50 kali',                                                        points: 15, category: 'Olahraga & Kesehatan' },
  { id: 'r_situp',       name: 'Sit-up — 50 kali',                                                         points: 15, category: 'Olahraga & Kesehatan' },
  { id: 'r_plank',       name: 'Plank — 1 menit × 2 set',                                                  points: 15, category: 'Olahraga & Kesehatan' },
  { id: 'r_pullup',      name: 'Pull-up — 5 kali × 2 set',                                                 points: 15, category: 'Olahraga & Kesehatan' },
  { id: 'r_lari',        name: 'Lari rutin — 3 kali seminggu',                                             points: 20, category: 'Olahraga & Kesehatan' },
  { id: 'r_makan',       name: 'Pola makan sehat — makan secukupnya & kurangi makanan tidak sehat',        points: 15, category: 'Olahraga & Kesehatan' },

  // 3. Belajar & Skill
  { id: 'r_inggris',     name: 'Belajar bahasa Inggris',                                                   points: 15, category: 'Belajar & Skill' },
  { id: 'r_korea',       name: 'Belajar bahasa Korea',                                                     points: 15, category: 'Belajar & Skill' },
  { id: 'r_duolingo',    name: 'Duolingo (wajib jaga streak)',                                             points: 10, category: 'Belajar & Skill' },
  { id: 'r_coding',      name: 'Ngulik codingan (latihan/eksplorasi harian)',                              points: 20, category: 'Belajar & Skill' },
  { id: 'r_github',      name: 'Upload ke GitHub (biar contribution graph tetap hijau)',                   points: 15, category: 'Belajar & Skill' },
  { id: 'r_podcast',     name: 'Dengar podcast — minimal 1 episode/hari',                                  points: 10, category: 'Belajar & Skill' },
  { id: 'r_buku',        name: 'Membaca buku',                                                             points: 15, category: 'Belajar & Skill' },

  // 4. Produktivitas & Disiplin Diri
  { id: 'r_tugas',       name: 'Kerjakan tugas secepatnya (jangan menunda)',                               points: 15, category: 'Produktivitas & Disiplin' },
  { id: 'r_nabung',      name: 'Nabung harian — minimal Rp5.000/hari',                                     points: 15, category: 'Produktivitas & Disiplin' },
  { id: 'r_scroll',      name: 'Batasi waktu scroll — maksimal 1 jam/hari (pasang timer per 30 menit)',    points: 20, category: 'Produktivitas & Disiplin' },
  { id: 'r_tiktok',      name: 'Jaga streak TikTok (api TT)',                                              points: 5,  category: 'Produktivitas & Disiplin' },

  // 5. Hobi & Kreativitas
  { id: 'r_novel',       name: 'Lanjutin menulis novel',                                                   points: 20, category: 'Hobi & Kreativitas' },
  { id: 'r_gambar',      name: 'Menggambar',                                                               points: 15, category: 'Hobi & Kreativitas' },
];

const OLD_STARTER_IDS = new Set(['r_air', 'r_olahraga', 'r_belajar', 'r_ibadah', 'r_kerja']);

const LEVEL_TITLES = [
  { min: 1,  title: 'Pemula' },
  { min: 3,  title: 'Penjelajah Kebiasaan' },
  { min: 5,  title: 'Pejuang Konsisten' },
  { min: 7,  title: 'Ksatria Disiplin' },
  { min: 10, title: 'Master Disiplin' },
  { min: 15, title: 'Grandmaster Fokus' },
  { min: 20, title: 'Legenda Rutinitas' },
  { min: 30, title: 'Dewa Produktivitas' },
];
