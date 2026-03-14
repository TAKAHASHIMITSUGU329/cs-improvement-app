/* ===== 目標設定・進捗計算 ===== */
const GoalsManager = (() => {
  let ranked = null;
  let details = null;

  function getTier(avg) {
    if (avg >= 9.0) return '優秀';
    if (avg >= 8.0) return '良好';
    if (avg >= 7.0) return '概ね良好';
    return '要改善';
  }

  function calcProgress(current, target, lowerIsBetter) {
    if (lowerIsBetter) {
      if (current <= target) return 100;
      if (target === 0) return current === 0 ? 100 : 0;
      return Math.max(0, Math.min(100, ((1 - (current - target) / target) * 100)));
    }
    if (target === 0) return 100;
    return Math.max(0, Math.min(100, (current / target) * 100));
  }

  function getProgressColor(pct) {
    if (pct >= 90) return 'var(--green)';
    if (pct >= 70) return 'var(--accent)';
    if (pct >= 50) return 'var(--orange)';
    return 'var(--red)';
  }

  function renderPortfolioGauges() {
    const container = document.getElementById('portfolio-gauges');
    if (!container || !ranked) return;

    const goals = Store.getGoals();
    const portfolioGoal = goals._portfolio || CS_CONFIG.GOAL_TEMPLATES['良好'];

    // ポートフォリオ現在値を計算
    const totalReviews = ranked.reduce((s, h) => s + h.total_reviews, 0);
    const avgScore = ranked.reduce((s, h) => s + h.avg * h.total_reviews, 0) / totalReviews;
    const avgHighRate = ranked.reduce((s, h) => s + h.high_rate * h.total_reviews, 0) / totalReviews;
    const avgLowRate = ranked.reduce((s, h) => s + h.low_rate * h.total_reviews, 0) / totalReviews;
    const avgCleanRate = ranked.reduce((s, h) => s + h.cleaning_issue_rate * h.total_reviews, 0) / totalReviews;

    const metrics = [
      { label: '平均スコア', current: avgScore.toFixed(2), target: portfolioGoal.avg_score, unit: '点', lower: false },
      { label: '高評価率', current: avgHighRate.toFixed(1), target: portfolioGoal.high_rate, unit: '%', lower: false },
      { label: '低評価率', current: avgLowRate.toFixed(1), target: portfolioGoal.low_rate, unit: '%', lower: true },
      { label: '清掃課題率', current: avgCleanRate.toFixed(1), target: portfolioGoal.cleaning_issue_rate, unit: '%', lower: true },
    ];

    container.innerHTML = `
      <div class="kpi-grid" style="grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));">
        ${metrics.map(m => {
          const pct = calcProgress(parseFloat(m.current), m.target, m.lower);
          const color = getProgressColor(pct);
          return `
            <div class="card text-center" style="padding: 20px;">
              <div style="position:relative; width:120px; height:120px; margin:0 auto 8px;">
                <svg viewBox="0 0 120 120" width="120" height="120">
                  <circle cx="60" cy="60" r="50" fill="none" stroke="var(--border)" stroke-width="8"
                    stroke-dasharray="${Math.PI * 100 * 0.75}" stroke-dashoffset="0"
                    transform="rotate(135 60 60)" stroke-linecap="round"/>
                  <circle cx="60" cy="60" r="50" fill="none" stroke="${color}" stroke-width="8"
                    stroke-dasharray="${Math.PI * 100 * 0.75}" stroke-dashoffset="${Math.PI * 100 * 0.75 * (1 - pct / 100)}"
                    transform="rotate(135 60 60)" stroke-linecap="round"/>
                </svg>
                <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;">
                  <span style="font-size:1.5rem;font-weight:700;">${m.current}</span>
                  <span style="font-size:0.65rem;color:var(--text-light);">目標: ${m.target}${m.unit}</span>
                </div>
              </div>
              <div class="text-sm" style="font-weight:500;">${m.label}</div>
              <div class="text-xs text-muted">${pct.toFixed(0)}% 達成</div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderHotelGoals() {
    const container = document.getElementById('hotel-goals');
    if (!container || !ranked) return;

    const goals = Store.getGoals();

    container.innerHTML = ranked.map(h => {
      const tier = getTier(h.avg);
      const tierColor = CS_CONFIG.TIERS[tier]?.color || '#64748B';
      const hotelGoal = goals[h.key] || CS_CONFIG.GOAL_TEMPLATES[tier];

      const metrics = [
        { label: '平均スコア', current: h.avg, target: hotelGoal.avg_score, unit: '点', lower: false },
        { label: '高評価率', current: h.high_rate, target: hotelGoal.high_rate, unit: '%', lower: false },
        { label: '低評価率', current: h.low_rate, target: hotelGoal.low_rate, unit: '%', lower: true },
        { label: '清掃課題率', current: h.cleaning_issue_rate, target: hotelGoal.cleaning_issue_rate, unit: '%', lower: true },
      ];

      return `
        <div class="accordion card" style="border-left: 4px solid ${tierColor};">
          <div class="accordion-header">
            <div>
              <span class="badge" style="background:${tierColor}20;color:${tierColor};">${tier}</span>
              <strong style="margin-left:8px;">${escHtml(h.name)}</strong>
              <span class="text-xs text-muted" style="margin-left:4px;">(${h.avg}点)</span>
            </div>
          </div>
          <div class="accordion-body">
            <div style="padding: 12px;">
              ${metrics.map(m => {
                const pct = calcProgress(m.current, m.target, m.lower);
                const color = getProgressColor(pct);
                return `
                  <div style="margin-bottom: 10px;">
                    <div class="flex justify-between items-center mb-8">
                      <span class="text-sm">${m.label}</span>
                      <span class="text-xs">${m.current}${m.unit} / 目標 ${m.target}${m.unit}</span>
                    </div>
                    <div class="progress-bar">
                      <div class="progress-fill" style="width:${pct}%; background:${color};"></div>
                    </div>
                  </div>
                `;
              }).join('')}
              <button class="btn btn-outline btn-sm mt-8 edit-goal-btn" data-key="${h.key}" data-tier="${tier}">目標を編集</button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    // アコーディオン動作
    container.querySelectorAll('.accordion-header').forEach(hdr => {
      hdr.addEventListener('click', () => hdr.closest('.accordion').classList.toggle('open'));
    });

    // 目標編集ボタン
    container.querySelectorAll('.edit-goal-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        showGoalEditModal(btn.dataset.key, btn.dataset.tier);
      });
    });
  }

  function showGoalEditModal(hotelKey, tier) {
    const modal = document.getElementById('goal-modal');
    if (!modal) return;

    const goals = Store.getGoals();
    const current = goals[hotelKey] || CS_CONFIG.GOAL_TEMPLATES[tier];
    const hotelName = ranked.find(h => h.key === hotelKey)?.name || hotelKey;

    modal.querySelector('.modal-header h3').textContent = `${hotelName} の目標`;
    modal.querySelector('#goal-avg').value = current.avg_score;
    modal.querySelector('#goal-high').value = current.high_rate;
    modal.querySelector('#goal-low').value = current.low_rate;
    modal.querySelector('#goal-clean').value = current.cleaning_issue_rate;
    modal.dataset.key = hotelKey;
    modal.classList.add('active');
  }

  function handleSaveGoal() {
    const modal = document.getElementById('goal-modal');
    const key = modal.dataset.key;
    Store.setHotelGoal(key, {
      avg_score: parseFloat(modal.querySelector('#goal-avg').value) || 8.0,
      high_rate: parseFloat(modal.querySelector('#goal-high').value) || 80,
      low_rate: parseFloat(modal.querySelector('#goal-low').value) || 5,
      cleaning_issue_rate: parseFloat(modal.querySelector('#goal-clean').value) || 5,
    });
    modal.classList.remove('active');
    renderPortfolioGauges();
    renderHotelGoals();
    showToast('目標を保存しました');
  }

  function applyTemplateGoals() {
    if (!ranked) return;
    ranked.forEach(h => {
      const tier = getTier(h.avg);
      Store.setHotelGoal(h.key, { ...CS_CONFIG.GOAL_TEMPLATES[tier] });
    });
    renderPortfolioGauges();
    renderHotelGoals();
    showToast('ティア別目標テンプレートを適用しました');
  }

  async function init() {
    ranked = await DataLoader.getRanked();
    renderPortfolioGauges();
    renderHotelGoals();

    // モーダル
    const modal = document.getElementById('goal-modal');
    if (modal) {
      modal.querySelector('.modal-close')?.addEventListener('click', () => modal.classList.remove('active'));
      modal.querySelector('#goal-save')?.addEventListener('click', handleSaveGoal);
      modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.remove('active'); });
    }

    // テンプレート一括適用
    const tplBtn = document.getElementById('apply-template');
    if (tplBtn) tplBtn.addEventListener('click', applyTemplateGoals);
  }

  return { init };
})();
