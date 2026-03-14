/* ===== バッジ通知システム ===== */
const Notifications = (() => {
  function updateBadge(selector, count) {
    const el = document.querySelector(selector);
    if (!el) return;
    if (count > 0) {
      el.textContent = count > 99 ? '99+' : count;
      el.style.display = 'flex';
    } else {
      el.style.display = 'none';
    }
  }

  async function refresh() {
    // 未対応アラート数
    const alerts = Store.getAlerts();
    const pendingAlerts = Object.values(alerts).filter(a => a.status === '未対応').length;

    // 新規アラート（未登録の低評価口コミ）
    const reviews = await DataLoader.getReviews();
    let newAlertCount = 0;
    if (reviews) {
      const lastCheck = Store.getLastCheckDate();
      for (const [hotelKey, revs] of Object.entries(reviews)) {
        for (const r of revs) {
          if (r.r < CS_CONFIG.ALERT_THRESHOLD) {
            const alertId = `${hotelKey}_${r.d}_${r.r}_${(r.c||'').slice(0,20)}`;
            if (!alerts[alertId] && (!lastCheck || r.d > lastCheck)) {
              newAlertCount++;
            }
          }
        }
      }
    }

    const totalAlerts = pendingAlerts + newAlertCount;
    updateBadge('.badge-alerts', totalAlerts);

    // 進行中タスク
    const tasks = Store.getTasks();
    const activeTasks = tasks.filter(t => t.status !== 'done').length;
    updateBadge('.badge-tasks', activeTasks);

    // 期限切れタスク
    const today = new Date().toISOString().slice(0, 10);
    const overdue = tasks.filter(t => t.status !== 'done' && t.deadline && t.deadline < today).length;
    updateBadge('.badge-overdue', overdue);

    return { totalAlerts, activeTasks, overdue, newAlertCount, pendingAlerts };
  }

  return { updateBadge, refresh };
})();
