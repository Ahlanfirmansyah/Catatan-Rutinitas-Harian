/* Render antarmuka DOM */
function renderSoundButton() {
  document.getElementById('btn-sound').textContent = state.soundEnabled ? 'Suara: On' : 'Suara: Off';
}

function renderAll() {
  const stats = syncTodayStats();
  renderSoundButton();
  renderDashboard(stats);
  renderCategoryFilters();
  renderRoutinesList(stats);
  renderHeatmap();
  renderLogs();
}

function renderDashboard(stats) {
  const { today, activeDoneCount, totalCount, overallStreak } = stats;
  const pct = totalCount > 0 ? Math.round((activeDoneCount / totalCount) * 100) : 0;
  const isPerfect = totalCount > 0 && activeDoneCount === totalCount;

  document.getElementById('header-date').textContent = formatDateLong(today);

  const lv = getLevelInfo(state.totalExp);
  document.getElementById('stat-level').textContent = lv.level;
  document.getElementById('stat-title').textContent = lv.title;
  document.getElementById('stat-total-exp').textContent = state.totalExp.toLocaleString('id-ID');
  document.getElementById('exp-bar-label').textContent = `${lv.currentExp} / ${lv.neededExp}`;
  document.getElementById('exp-bar-fill').style.width = `${lv.pct}%`;

  document.getElementById('stat-coins').textContent = state.points.toLocaleString('id-ID');
  document.getElementById('stat-streak').textContent = overallStreak;
  document.getElementById('stat-freeze').textContent = state.freezeStock || 0;
  document.getElementById('stat-total-completed').textContent = (state.totalCompletedCount || 0).toLocaleString('id-ID');

  const flameEl = document.getElementById('overall-flame');
  const streakCard = document.getElementById('streak-card');
  const hintEl = document.getElementById('streak-hint');
  flameEl.className = 'text-lg';
  streakCard.style.background = '';

  if (isPerfect) {
    flameEl.classList.add('flame-perfect');
    streakCard.style.background = '#fdf6e7';
    hintEl.textContent = 'Perfect day';
  } else if (activeDoneCount >= 1) {
    flameEl.classList.add('flame-active');
    streakCard.style.background = '#fbf1eb';
    hintEl.textContent = 'Menyala';
  } else if (overallStreak > 0) {
    flameEl.classList.add('flame-waiting');
    hintEl.textContent = 'Jaga hari ini';
  } else {
    flameEl.classList.add('flame-idle');
    hintEl.textContent = 'Belum nyala';
  }

  const buyBtn = document.getElementById('btn-buy-freeze');
  const canBuy = state.points >= STREAK_FREEZE_COST;
  buyBtn.disabled = !canBuy;
  buyBtn.textContent = canBuy ? 'Beli 1 Freeze' : `Kurang ${STREAK_FREEZE_COST - state.points} koin`;

  document.getElementById('today-bar-label').textContent = `${activeDoneCount}/${totalCount} (${pct}%)`;
  document.getElementById('today-bar-fill').style.width = `${pct}%`;
  document.getElementById('perfect-badge').classList.toggle('hidden', !isPerfect);
  document.getElementById('perfect-banner').classList.toggle('hidden', !isPerfect);
}

function renderCategoryFilters() {
  const present = new Set(state.routines.map((r) => r.category));
  const cats = ['Semua', ...CATEGORIES.filter((c) => present.has(c))];
  if (selectedCategory !== 'Semua' && !present.has(selectedCategory)) selectedCategory = 'Semua';

  document.getElementById('category-filters').innerHTML = cats
    .map((cat) => `<button onclick="selectCategory('${cat}')" class="filter-tab ${cat === selectedCategory ? 'active' : ''}">${escapeHtml(cat)}</button>`)
    .join('');
}

function renderRoutinesList(stats = syncTodayStats()) {
  const { today, rec } = stats;
  const container = document.getElementById('routines-list');
  const filtered = state.routines.filter((r) => selectedCategory === 'Semua' || r.category === selectedCategory);

  if (state.routines.length === 0) {
    container.innerHTML = `<div class="p-6 text-center text-xs text-[#6e695f]">Belum ada rutinitas. Klik <strong>+ Tambah</strong> untuk membuat.</div>`;
    return;
  }

  if (filtered.length === 0) {
    container.innerHTML = `<div class="p-5 text-center text-xs text-[#6e695f]">Kosong di kategori ${escapeHtml(selectedCategory)}.</div>`;
    return;
  }

  container.innerHTML = filtered
    .map((r) => {
      const isDone = rec.completedIds.includes(r.id);
      const streak = computeRoutineStreak(r.id, today);
      const ptsShown = isDone && rec.pointsMap[r.id] != null ? rec.pointsMap[r.id] : r.points;
      const flameClass = isDone ? 'flame-active' : streak > 0 ? 'flame-waiting' : 'flame-idle';

      return `
        <div class="group flex items-center gap-3 px-4 py-3 transition-colors ${isDone ? 'bg-[#edf4ef]' : 'hover:bg-[#f5f2eb]'}">
          <button type="button" onclick="toggleRoutine('${r.id}', this)"
            aria-label="${isDone ? 'Batalkan selesai' : 'Tandai selesai'}"
            class="check-box ${isDone ? 'checked' : ''}">
            ${isDone ? '<svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="3" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>' : ''}
          </button>

          <div class="flex-1 min-w-0 cursor-pointer" onclick="toggleRoutine('${r.id}', this)">
            <p class="text-sm font-medium ${isDone ? 'line-through text-[#6e695f]' : 'text-[#1e1c18]'}">${escapeHtml(r.name)}</p>
            <p class="font-mono-num text-[11px] text-[#6e695f] mt-0.5 flex items-center flex-wrap gap-x-2 gap-y-0.5">
              <span class="uppercase tracking-wide">${escapeHtml(r.category)}</span>
              <span>·</span>
              <span class="text-[#8c5f08]">+${ptsShown}</span>
              <span>·</span>
              <span class="${streak > 0 ? 'text-[#b5451b]' : ''}"><span class="${flameClass}">🔥</span> ${streak} hr</span>
            </p>
          </div>

          <div class="flex items-center gap-1 shrink-0 sm:opacity-60 sm:group-hover:opacity-100 transition-opacity">
            <button onclick="openRoutineModal('${r.id}')" class="text-link">Edit</button>
            <button onclick="deleteRoutine('${r.id}')" class="text-link text-link-danger">Hapus</button>
          </div>
        </div>
      `;
    })
    .join('');
}

function renderHeatmapDetail(dStr) {
  const el = document.getElementById('heatmap-detail');
  if (!el) return;
  const today = toLocalDateStr();
  const rec = state.history[dStr];
  const isToday = dStr === today;
  const done = rec ? (isToday
    ? rec.completedIds.filter((id) => state.routines.some((r) => r.id === id)).length
    : (rec.completedCount || (rec.completedIds?.length || 0))) : 0;
  const total = rec ? (isToday ? state.routines.length : (rec.totalCount || 0)) : 0;
  const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : (done > 0 ? 100 : 0);
  const frozen = Boolean(rec && rec.frozen && done === 0);

  if (frozen) {
    el.textContent = `${formatDateLong(dStr)} — Dilindungi Streak Freeze 🧊`;
  } else if (pct === 100 && done > 0) {
    el.textContent = `${formatDateLong(dStr)} — ${done}/${total} selesai (100% · Perfect Day)`;
  } else {
    el.textContent = `${formatDateLong(dStr)} — ${done}/${total} selesai (${pct}%)`;
  }
}

function renderHeatmap() {
  const today = toLocalDateStr();
  const cells = [];
  let activeDays = 0;
  let perfectDays = 0;
  let frozenDays = 0;

  for (let i = 29; i >= 0; i--) {
    const dStr = addDays(today, -i);
    const rec = state.history[dStr];
    const isToday = dStr === today;
    const done = rec ? (isToday
      ? rec.completedIds.filter((id) => state.routines.some((r) => r.id === id)).length
      : (rec.completedCount || (rec.completedIds?.length || 0))) : 0;
    const total = rec ? (isToday ? state.routines.length : (rec.totalCount || 0)) : 0;
    const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : (done > 0 ? 100 : 0);
    const frozen = Boolean(rec && rec.frozen && done === 0);

    if (done > 0) activeDays += 1;
    if (pct === 100 && done > 0) perfectDays += 1;
    if (frozen) frozenDays += 1;

    let style = 'background:#f0ece3; color:#7c766b;';
    if (frozen) style = 'background:#c5dceb; border-color:#7ea4c2; color:#18415e;';
    else if (pct === 100 && done > 0) style = 'background:#1c4a32; border-color:#c79a2b; color:#fcfbf8;';
    else if (pct >= 67) style = 'background:#2d6e4c; color:#fcfbf8;';
    else if (pct >= 34) style = 'background:#6da384; color:#1e1c18;';
    else if (pct > 0) style = 'background:#bdd5c6; color:#1e1c18;';

    const dayNum = parseLocalDate(dStr).getDate();
    const tooltip = frozen
      ? `${formatDateLong(dStr)}\nDilindungi Streak Freeze`
      : `${formatDateLong(dStr)}\n${done}/${total} selesai (${pct}%)`;

    cells.push(`
      <button type="button" onclick="selectHeatmapDay('${dStr}')" title="${escapeHtml(tooltip)}" style="${style}" class="hm-cell ${isToday ? 'hm-today' : ''}">
        ${frozen
          ? '<span class="text-[11px] leading-none">🧊</span>'
          : `<span class="font-mono-num text-[11px] font-semibold leading-none">${dayNum}</span>
             <span class="font-mono-num text-[9px] leading-tight opacity-75">${done > 0 ? pct + '%' : ''}</span>`
        }
      </button>
    `);
  }

  document.getElementById('heatmap-grid').innerHTML = cells.join('');
  document.getElementById('heatmap-summary').textContent = `${activeDays} aktif · ${perfectDays} perfect · ${frozenDays} freeze`;
  document.getElementById('best-streak-label').textContent = `Rekor streak: ${state.bestStreak || 0} hr`;
  renderHeatmapDetail(selectedHeatmapDate || today);
}

function renderLogs() {
  const actEl = document.getElementById('activity-log');
  if (state.activityLog.length === 0) {
    actEl.innerHTML = `<p class="text-xs text-[#6e695f] py-2">Belum ada catatan.</p>`;
  } else {
    actEl.innerHTML = state.activityLog.slice(0, 30)
      .map((item) => `
        <div class="flex items-baseline justify-between gap-3 py-1 border-b border-[#efece4] last:border-b-0 text-xs">
          <span class="text-[#2c2924] min-w-0">${escapeHtml(item.text || '')}</span>
          <span class="font-mono-num text-[10px] text-[#7c766b] shrink-0 whitespace-nowrap">${formatDateShort(item.date)} ${escapeHtml(item.time || '')}</span>
        </div>
      `)
      .join('');
  }

  const frzEl = document.getElementById('freeze-history');
  if (!state.freezeHistory || state.freezeHistory.length === 0) {
    frzEl.innerHTML = `<p class="text-xs text-[#6e695f] py-2">Belum pernah membeli Freeze.</p>`;
  } else {
    frzEl.innerHTML = state.freezeHistory
      .map((item) => `
        <div class="flex items-baseline justify-between gap-3 py-1 border-b border-[#efece4] last:border-b-0 text-xs">
          <span class="text-[#1f5378] font-medium">+1 Streak Freeze <span class="font-mono-num text-[#6e695f] font-normal">(-${item.cost})</span></span>
          <span class="font-mono-num text-[10px] text-[#7c766b] shrink-0 whitespace-nowrap">${formatDateShort(item.date)} ${escapeHtml(item.time || '')}</span>
        </div>
      `)
      .join('');
  }
}
