/* Confetti, floating text, dan toast notifikasi */
function fireConfetti(mode = 'celebrate') {
  if (typeof confetti !== 'function') return;
  if (mode === 'mini') {
    confetti({ particleCount: 36, spread: 50, origin: { y: 0.65 } });
    return;
  }
  confetti({ particleCount: 80, spread: 70, origin: { x: 0.5, y: 0.6 } });
  setTimeout(() => {
    confetti({ particleCount: 45, angle: 60, spread: 50, origin: { x: 0.1, y: 0.7 } });
    confetti({ particleCount: 45, angle: 120, spread: 50, origin: { x: 0.9, y: 0.7 } });
  }, 180);
}

function spawnFloatingText(text, targetEl, color = '#245a3d') {
  const el = document.createElement('div');
  el.className = 'floating-text';
  el.style.color = color;
  el.textContent = text;
  let x = window.innerWidth / 2;
  let y = window.innerHeight / 2;
  if (targetEl && typeof targetEl.getBoundingClientRect === 'function') {
    const rect = targetEl.getBoundingClientRect();
    x = rect.left + rect.width / 2;
    y = rect.top;
  }
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 950);
}

function showToast(message, type = 'normal', duration = 3000) {
  const color = type === 'warn'
    ? 'bg-[#fbf3f3] border-[#dfc0c0] text-[#9e2a2b]'
    : 'bg-[#1e1c18] border-[#1e1c18] text-[#fcfbf8]';
  const el = document.createElement('div');
  el.className = `toast-enter pointer-events-auto border rounded-[3px] px-3 py-2 text-xs font-medium shadow-sm ${color}`;
  el.textContent = message;
  document.getElementById('toast-container').appendChild(el);
  setTimeout(() => {
    el.style.transition = 'opacity 0.2s ease';
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 220);
  }, duration);
}

function showNextCelebration() {
  const modal = document.getElementById('modal-celebration');
  if (!modal.classList.contains('hidden')) return;
  const item = celebrationQueue.shift();
  if (!item) return;

  document.getElementById('celebration-emoji').textContent = item.emoji;
  document.getElementById('celebration-badge').textContent = item.badge;
  document.getElementById('celebration-title').textContent = item.title;
  document.getElementById('celebration-message').textContent = item.message;
  modal.classList.remove('hidden');
  playFanfareSound();
  fireConfetti('celebrate');
}

function dismissCelebration() {
  closeModal('modal-celebration');
  if (celebrationQueue.length > 0) setTimeout(showNextCelebration, 200);
}
