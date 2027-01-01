function cloneDefaultRoutines() {
  return DEFAULT_ROUTINES.map((r) => ({ ...r }));
}

function createDefaultState() {
  const today = toLocalDateStr();
  const routines = cloneDefaultRoutines();
  return {
    version: 3,
    lastActiveDate: today,
    points: 0,
    totalExp: 0,
    freezeStock: 0,
    totalCompletedCount: 0,
    bestStreak: 0,
    soundEnabled: true,
    milestones: { streak: 0, completed: 0 },
    routines,
    history: {
      [today]: {
        completedIds: [],
        completedCount: 0,
        totalCount: routines.length,
        pointsMap: {},
        perfectBonusAwarded: false,
        frozen: false,
      },
    },
    freezeHistory: [],
    activityLog: [
      { id: genId('log'), text: 'Mulai catatan baru.', date: today, time: formatTimeNow() },
    ],
  };
}

function normalizeState(raw) {
  const def = createDefaultState();
  if (!raw || typeof raw !== 'object') return def;

  let freezeHistory = Array.isArray(raw.freezeHistory) ? raw.freezeHistory : [];
  if (freezeHistory.length === 0 && Array.isArray(raw.redemptions)) {
    freezeHistory = raw.redemptions
      .filter((x) => x.type === 'freeze' || (x.name || '').toLowerCase().includes('freeze'))
      .map((x) => ({
        id: x.id || genId('frz'),
        cost: x.cost || STREAK_FREEZE_COST,
        date: x.date,
        time: x.time,
      }));
  }

  let routines = Array.isArray(raw.routines) ? raw.routines : def.routines;
  // Ganti otomatis 5 contoh lama ke daftar rutinitas baru jika belum diubah pengguna
  const isUnmodifiedOldStarter =
    (raw.version || 1) < 3 &&
    Array.isArray(raw.routines) &&
    raw.routines.length > 0 &&
    raw.routines.every((r) => OLD_STARTER_IDS.has(r.id));

  if (isUnmodifiedOldStarter) {
    routines = cloneDefaultRoutines();
  }

  return {
    ...def,
    ...raw,
    version: 3,
    milestones: { ...def.milestones, ...(raw.milestones || {}) },
    routines,
    history: raw.history && typeof raw.history === 'object' ? raw.history : def.history,
    freezeHistory,
    activityLog: Array.isArray(raw.activityLog) ? raw.activityLog : [],
  };
}

function loadState() {
  try {
    const str = localStorage.getItem(STORAGE_KEY);
    return str ? normalizeState(JSON.parse(str)) : createDefaultState();
  } catch (e) {
    return createDefaultState();
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('Gagal menyimpan data:', e);
  }
}

let state = loadState();
let selectedCategory = 'Semua';
let selectedHeatmapDate = toLocalDateStr();
let celebrationQueue = [];
let confirmCallback = null;
