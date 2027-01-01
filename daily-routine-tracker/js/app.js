/* Entry point, shortcut keyboard, dan pengecekan pergantian hari otomatis */
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    ['modal-routine', 'modal-confirm', 'modal-data', 'modal-celebration'].forEach((id) => {
      if (!document.getElementById(id).classList.contains('hidden')) {
        if (id === 'modal-celebration') dismissCelebration();
        else closeModal(id);
      }
    });
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && processDayRollover()) {
    renderAll();
  }
});

setInterval(() => {
  if (processDayRollover()) renderAll();
}, 60000);

processDayRollover();
renderAll();
