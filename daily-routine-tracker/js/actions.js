/* Aksi pengguna: CRUD rutinitas, beli Streak Freeze, modal, dan backup/sinkronisasi */
function toggleRoutine(routineId, triggerEl) {
  const today = toLocalDateStr();
  const routine = state.routines.find((r) => r.id === routineId);
  if (!routine) return;

  const rec = ensureDayRecord(today);
  const isDone = rec.completedIds.includes(routineId);
  const prevLv = getLevelInfo(state.totalExp);

  if (!isDone) {
    const pts = Math.max(1, Math.round(Number(routine.points) || 10));
    rec.completedIds.push(routineId);
    rec.pointsMap[routineId] = pts;
    state.points += pts;
    state.totalExp += pts;
    state.totalCompletedCount = (state.totalCompletedCount || 0) + 1;

    playCheckSound();
    spawnFloatingText(`+${pts} koin`, triggerEl, '#245a3d');
    addActivity(`Selesai: ${routine.name} (+${pts})`, today);

    const stats = syncTodayStats();
    let gotPerfect = false;
    if (stats.totalCount > 0 && stats.activeDoneCount === stats.totalCount && !rec.perfectBonusAwarded) {
      rec.perfectBonusAwarded = true;
      state.points += PERFECT_DAY_BONUS;
      state.totalExp += PERFECT_DAY_BONUS;
      gotPerfect = true;
      addActivity(`Perfect Day! Bonus +${PERFECT_DAY_BONUS} koin & EXP.`, today);
      setTimeout(() => {
        spawnFloatingText(`+${PERFECT_DAY_BONUS} Perfect Day`, document.getElementById('overall-flame'), '#8c5f08');
        playFanfareSound();
        fireConfetti('celebrate');
        showToast(`Perfect Day! Bonus +${PERFECT_DAY_BONUS} koin.`, 'normal', 4000);
      }, 180);
    }

    const newLv = getLevelInfo(state.totalExp);
    if (newLv.level > prevLv.level) {
      addActivity(`Naik ke Lv.${newLv.level} — ${newLv.title}.`, today);
      if (!gotPerfect) {
        playFanfareSound();
        fireConfetti('mini');
      }
      showToast(`Naik level: Lv.${newLv.level} ${newLv.title}.`, 'normal', 3800);
    }

    saveState();
    renderAll();
    checkMilestones(stats.overallStreak);
  } else {
    const recordedPts = Number(rec.pointsMap[routineId] ?? routine.points ?? 0);
    const revokePerfect = rec.perfectBonusAwarded;
    const totalRefund = recordedPts + (revokePerfect ? PERFECT_DAY_BONUS : 0);

    if (state.points < totalRefund) {
      playErrorSound();
      showToast(`Koin tidak cukup untuk batal centang (butuh ${totalRefund} koin).`, 'warn', 4000);
      return;
    }

    rec.completedIds = rec.completedIds.filter((id) => id !== routineId);
    delete rec.pointsMap[routineId];
    state.points = Math.max(0, state.points - recordedPts);
    state.totalExp = Math.max(0, state.totalExp - recordedPts);
    state.totalCompletedCount = Math.max(0, (state.totalCompletedCount || 0) - 1);

    if (revokePerfect) {
      rec.perfectBonusAwarded = false;
      state.points = Math.max(0, state.points - PERFECT_DAY_BONUS);
      state.totalExp = Math.max(0, state.totalExp - PERFECT_DAY_BONUS);
    }

    playUncheckSound();
    spawnFloatingText(`-${totalRefund} koin`, triggerEl, '#9e2a2b');
    addActivity(`Batal: ${routine.name} (-${totalRefund})`, today);

    syncTodayStats();
    saveState();
    renderAll();
  }
}

function openRoutineModal(routineId = null) {
  const catSelect = document.getElementById('routine-category');
  catSelect.innerHTML = CATEGORIES.map((c) => `<option value="${c}">${c}</option>`).join('');

  if (routineId) {
    const r = state.routines.find((x) => x.id === routineId);
    if (!r) return;
    document.getElementById('modal-routine-title').textContent = 'Edit Rutinitas';
    document.getElementById('routine-id').value = r.id;
    document.getElementById('routine-name').value = r.name;
    document.getElementById('routine-points').value = r.points;
    catSelect.value = CATEGORIES.includes(r.category) ? r.category : 'Lainnya';
  } else {
    document.getElementById('modal-routine-title').textContent = 'Tambah Rutinitas';
    document.getElementById('routine-id').value = '';
    document.getElementById('routine-name').value = '';
    document.getElementById('routine-points').value = 10;
    catSelect.value = selectedCategory !== 'Semua' ? selectedCategory : CATEGORIES[0];
  }

  openModal('modal-routine');
  setTimeout(() => document.getElementById('routine-name').focus(), 40);
}

function saveRoutine(event) {
  event.preventDefault();
  const id = document.getElementById('routine-id').value.trim();
  const name = document.getElementById('routine-name').value.trim();
  const points = Math.max(1, Math.min(500, Math.round(Number(document.getElementById('routine-points').value) || 10)));
  const category = document.getElementById('routine-category').value;
  if (!name) return;

  if (id) {
    const target = state.routines.find((r) => r.id === id);
    if (target) {
      target.name = name;
      target.points = points;
      target.category = category;
      addActivity(`Edit: ${name} (${points} koin).`);
      showToast('Perubahan disimpan.');
    }
  } else {
    state.routines.push({ id: genId('r'), name, points, category });
    addActivity(`Tambah: ${name} (+${points} koin).`);
    showToast('Rutinitas ditambahkan.');
  }

  syncTodayStats();
  saveState();
  closeModal('modal-routine');
  renderAll();
}

function deleteRoutine(routineId) {
  const r = state.routines.find((x) => x.id === routineId);
  if (!r) return;
  openConfirm(
    'Hapus rutinitas?',
    `"${r.name}" akan dihapus dari daftar. Koin & EXP yang sudah masuk tidak berubah.`,
    'Hapus',
    () => {
      state.routines = state.routines.filter((x) => x.id !== routineId);
      addActivity(`Hapus: ${r.name}.`);
      syncTodayStats();
      saveState();
      renderAll();
      showToast('Rutinitas dihapus.');
    }
  );
}

function buyStreakFreeze(btnEl) {
  if (state.points < STREAK_FREEZE_COST) {
    playErrorSound();
    showToast(`Kurang ${STREAK_FREEZE_COST - state.points} koin lagi.`, 'warn');
    return;
  }

  const today = toLocalDateStr();
  state.points -= STREAK_FREEZE_COST;
  state.freezeStock = (state.freezeStock || 0) + 1;
  state.freezeHistory.unshift({
    id: genId('frz'),
    cost: STREAK_FREEZE_COST,
    date: today,
    time: formatTimeNow(),
  });
  if (state.freezeHistory.length > 50) state.freezeHistory = state.freezeHistory.slice(0, 50);

  addActivity(`Beli 1 Streak Freeze (-${STREAK_FREEZE_COST} koin).`, today);
  playBuySound();
  fireConfetti('mini');
  spawnFloatingText('+1 Freeze', btnEl, '#1f5378');
  showToast(`Streak Freeze ditambah (stok: ${state.freezeStock}).`);

  saveState();
  renderAll();
}

function selectCategory(cat) {
  selectedCategory = cat;
  renderCategoryFilters();
  renderRoutinesList();
}

function selectHeatmapDay(dStr) {
  selectedHeatmapDate = dStr;
  renderHeatmapDetail(dStr);
}

function openModal(id) {
  document.getElementById(id).classList.remove('hidden');
}

function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
}

function backdropClose(event, id) {
  if (event.target.id === id) closeModal(id);
}

function openConfirm(title, message, okLabel, onOk) {
  document.getElementById('confirm-title').textContent = title;
  document.getElementById('confirm-message').textContent = message;
  const btn = document.getElementById('confirm-ok-btn');
  btn.textContent = okLabel;
  btn.className = 'px-3 py-1.5 rounded-[3px] bg-[#9e2a2b] hover:bg-[#7d2021] text-white text-xs font-semibold cursor-pointer';
  confirmCallback = onOk;
  btn.onclick = () => {
    closeModal('modal-confirm');
    if (typeof confirmCallback === 'function') confirmCallback();
    confirmCallback = null;
  };
  openModal('modal-confirm');
}

function copySyncCode() {
  try {
    const code = encodeSyncCode(state);
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(code)
        .then(() => showToast('Kode data disalin. Kirim ke perangkat lain lalu tempel.'))
        .catch(() => {
          if (copyTextFallback(code)) showToast('Kode data disalin. Kirim ke perangkat lain lalu tempel.');
          else {
            document.getElementById('sync-code-input').value = code;
            showToast('Pilih & salin kode di kotak teks.', 'normal', 4000);
          }
        });
    } else if (copyTextFallback(code)) {
      showToast('Kode data disalin. Kirim ke perangkat lain lalu tempel.');
    } else {
      document.getElementById('sync-code-input').value = code;
      showToast('Pilih & salin kode di kotak teks.', 'normal', 4000);
    }
  } catch (err) {
    playErrorSound();
    showToast('Gagal membuat kode data.', 'warn');
  }
}

function confirmRestoreParsedState(parsed, sourceLabel) {
  const next = normalizeState(parsed);
  const lv = getLevelInfo(next.totalExp);
  const summary = `Ditemukan: ${next.routines.length} rutinitas, Lv.${lv.level} (${next.totalExp} EXP), ${next.points} koin, ${next.freezeStock || 0} Freeze. Data di perangkat ini akan ditimpa.`;
  closeModal('modal-data');
  openConfirm(
    `Muat data dari ${sourceLabel}?`,
    summary,
    'Timpa Data',
    () => {
      state = next;
      processDayRollover();
      syncTodayStats();
      selectedCategory = 'Semua';
      selectedHeatmapDate = toLocalDateStr();
      saveState();
      renderAll();
      const inputEl = document.getElementById('sync-code-input');
      if (inputEl) inputEl.value = '';
      showToast('Data berhasil dimuat.');
    }
  );
  const okBtn = document.getElementById('confirm-ok-btn');
  if (okBtn) okBtn.className = 'px-3 py-1.5 rounded-[3px] bg-[#1e1c18] hover:bg-[#36332d] text-white text-xs font-semibold cursor-pointer';
}

function importFromSyncCode() {
  const raw = document.getElementById('sync-code-input').value;
  if (!raw.trim()) {
    playErrorSound();
    showToast('Tempel kode RT1:... terlebih dahulu.', 'warn');
    return;
  }
  try {
    const parsed = decodeSyncCode(raw);
    confirmRestoreParsedState(parsed, 'kode');
  } catch (err) {
    playErrorSound();
    showToast('Kode sinkronisasi tidak valid atau terpotong.', 'warn', 4000);
  }
}

function exportData() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `rutinitas-backup-${toLocalDateStr()}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('File backup diunduh.');
}

function importData(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      confirmRestoreParsedState(parsed, 'file JSON');
    } catch (err) {
      playErrorSound();
      showToast('File backup tidak valid.', 'warn');
    }
    event.target.value = '';
  };
  reader.readAsText(file);
}

function confirmResetAll() {
  closeModal('modal-data');
  openConfirm(
    'Reset semua data?',
    'Seluruh rutinitas, streak, EXP, koin, stok Freeze, heatmap, dan catatan akan kembali ke awal.',
    'Reset',
    () => {
      state = createDefaultState();
      selectedCategory = 'Semua';
      selectedHeatmapDate = toLocalDateStr();
      saveState();
      renderAll();
      showToast('Data di-reset.');
    }
  );
}
