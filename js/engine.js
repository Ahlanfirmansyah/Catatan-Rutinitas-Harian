/* Logika inti: level/EXP, streak, rollover Freeze, dan milestone */
function getLevelInfo(totalExp) {
  let level = 1;
  let remaining = Math.max(0, Math.floor(totalExp));
  while (true) {
    const needed = 100 + (level - 1) * 25;
    if (remaining >= needed) {
      remaining -= needed;
      level += 1;
    } else {
      const titleObj = [...LEVEL_TITLES].reverse().find((t) => level >= t.min) || LEVEL_TITLES[0];
      return {
        level,
        title: titleObj.title,
        currentExp: remaining,
        neededExp: needed,
        pct: Math.round((remaining / needed) * 100),
      };
    }
  }
}

function ensureDayRecord(dateStr) {
  if (!state.history[dateStr]) {
    state.history[dateStr] = {
      completedIds: [],
      completedCount: 0,
      totalCount: state.routines.length,
      pointsMap: {},
      perfectBonusAwarded: false,
      frozen: false,
    };
  }
  const rec = state.history[dateStr];
  if (!Array.isArray(rec.completedIds)) rec.completedIds = [];
  if (!rec.pointsMap || typeof rec.pointsMap !== 'object') rec.pointsMap = {};
  if (typeof rec.completedCount !== 'number') rec.completedCount = rec.completedIds.length;
  if (typeof rec.totalCount !== 'number') rec.totalCount = state.routines.length;
  if (typeof rec.perfectBonusAwarded !== 'boolean') rec.perfectBonusAwarded = false;
  if (typeof rec.frozen !== 'boolean') rec.frozen = false;
  return rec;
}

function isDayActive(rec) {
  return Boolean(rec && ((rec.completedCount || 0) > 0 || (Array.isArray(rec.completedIds) && rec.completedIds.length > 0)));
}

function computeStreakEndingBefore(dateStr) {
  let streak = 0;
  let cursor = addDays(dateStr, -1);
  for (let i = 0; i < 3650; i++) {
    const rec = state.history[cursor];
    if (!rec) break;
    if (isDayActive(rec)) streak += 1;
    else if (!rec.frozen) break;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

function computeOverallStreak(today = toLocalDateStr()) {
  const todayRec = state.history[today];
  let streak = 0;
  let cursor = isDayActive(todayRec) ? today : addDays(today, -1);
  for (let i = 0; i < 3650; i++) {
    const rec = state.history[cursor];
    if (!rec) break;
    if (isDayActive(rec)) streak += 1;
    else if (!rec.frozen) break;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

function computeRoutineStreak(routineId, today = toLocalDateStr()) {
  const todayRec = state.history[today];
  const doneToday = todayRec && Array.isArray(todayRec.completedIds) && todayRec.completedIds.includes(routineId);
  let streak = 0;
  let cursor = doneToday ? today : addDays(today, -1);
  for (let i = 0; i < 3650; i++) {
    const rec = state.history[cursor];
    if (!rec) break;
    if (Array.isArray(rec.completedIds) && rec.completedIds.includes(routineId)) streak += 1;
    else if (!rec.frozen) break;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

function addActivity(text, dateStr = toLocalDateStr()) {
  state.activityLog.unshift({
    id: genId('log'),
    text,
    date: dateStr,
    time: formatTimeNow(),
  });
  if (state.activityLog.length > 60) state.activityLog = state.activityLog.slice(0, 60);
}

function syncTodayStats() {
  const today = toLocalDateStr();
  const rec = ensureDayRecord(today);
  const validIds = new Set(state.routines.map((r) => r.id));
  const activeDoneCount = rec.completedIds.filter((id) => validIds.has(id)).length;
  rec.completedCount = activeDoneCount;
  rec.totalCount = state.routines.length;
  const overallStreak = computeOverallStreak(today);
  if (overallStreak > (state.bestStreak || 0)) state.bestStreak = overallStreak;
  return { today, rec, activeDoneCount, totalCount: state.routines.length, overallStreak };
}

function processDayRollover() {
  const today = toLocalDateStr();
  if (!state.lastActiveDate) {
    state.lastActiveDate = today;
    ensureDayRecord(today);
    saveState();
    return false;
  }
  if (state.lastActiveDate >= today) {
    ensureDayRecord(today);
    return false;
  }

  let cursor = state.lastActiveDate;
  let steps = 0;
  let freezeUsed = 0;
  let streakBroken = false;

  while (cursor < today && steps < 365) {
    const rec = ensureDayRecord(cursor);
    if (!isDayActive(rec) && !rec.frozen) {
      if (computeStreakEndingBefore(cursor) > 0) {
        if (state.freezeStock > 0) {
          state.freezeStock -= 1;
          rec.frozen = true;
          freezeUsed += 1;
          addActivity(`Streak Freeze terpakai otomatis untuk ${formatDateShort(cursor)}.`, today);
        } else {
          streakBroken = true;
          addActivity(`Streak putus — ${formatDateShort(cursor)} terlewat.`, today);
        }
      }
    }
    cursor = addDays(cursor, 1);
    steps += 1;
  }

  state.lastActiveDate = today;
  ensureDayRecord(today);
  syncTodayStats();
  saveState();

  if (freezeUsed > 0) showToast(`${freezeUsed} Streak Freeze terpakai otomatis.`);
  else if (streakBroken) showToast('Streak sebelumnya reset ke 0.', 'warn');
  else showToast('Hari baru — centang sudah di-reset.');
  return true;
}

function checkMilestones(overallStreak) {
  let triggered = false;
  const streakMs = Math.floor(overallStreak / 10) * 10;
  if (streakMs >= 10 && streakMs > (state.milestones.streak || 0)) {
    state.milestones.streak = streakMs;
    celebrationQueue.push({
      emoji: '🔥',
      badge: `STREAK ${streakMs} HARI`,
      title: 'Luar biasa',
      message: `Kamu sudah mencapai ${streakMs} hari streak berturut-turut.`,
    });
    addActivity(`Milestone: ${streakMs} hari streak api.`);
    triggered = true;
  }

  const compMs = Math.floor((state.totalCompletedCount || 0) / 10) * 10;
  if (compMs >= 10 && compMs > (state.milestones.completed || 0)) {
    state.milestones.completed = compMs;
    celebrationQueue.push({
      emoji: '🎉',
      badge: `${compMs} RUTINITAS SELESAI`,
      title: 'Mantap',
      message: `Total ${compMs} rutinitas berhasil kamu selesaikan.`,
    });
    addActivity(`Milestone: ${compMs} rutinitas selesai.`);
    triggered = true;
  }

  if (triggered) {
    saveState();
    showNextCelebration();
  }
}
