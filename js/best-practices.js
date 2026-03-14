/* ===== ベストプラクティス共有 ===== */
const BestPracticesManager = (() => {
  let ranked = null;
  let masterPractices = [];

  function renderTopHotels() {
    const container = document.getElementById('top-hotels');
    if (!container || !ranked) return;

    const top5 = ranked.slice(0, 5);
    container.innerHTML = top5.map((h, i) => {
      const tierColor = CS_CONFIG.TIERS[h.tier]?.color || '#64748B';
      return `
        <div class="card" style="border-left: 4px solid ${tierColor};">
          <div class="flex items-center justify-between mb-8">
            <div>
              <span style="font-size:1.2rem;font-weight:700;color:${tierColor};">#${i + 1}</span>
              <strong style="margin-left:8px;">${escHtml(h.name)}</strong>
            </div>
            <span class="badge" style="background:${tierColor}20;color:${tierColor};">${h.tier}</span>
          </div>
          <div class="flex gap-8 flex-wrap">
            <span class="text-sm">平均: <strong>${h.avg}</strong>点</span>
            <span class="text-sm">高評価: <strong>${h.high_rate}%</strong></span>
            <span class="text-sm">低評価: <strong>${h.low_rate}%</strong></span>
            <span class="text-sm">清掃課題: <strong>${h.cleaning_issue_rate}%</strong></span>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderMasterPractices() {
    const container = document.getElementById('master-practices');
    if (!container) return;

    const diffMap = { '低': 'badge-green', '中': 'badge-orange', '高': 'badge-red' };

    container.innerHTML = masterPractices.map(bp => {
      const cat = CS_CONFIG.TASK_CATEGORIES[bp.category] || CS_CONFIG.TASK_CATEGORIES.other;
      return `
        <div class="card">
          <div class="flex items-center gap-8 mb-8">
            <span>${cat.icon}</span>
            <strong class="text-sm">${escHtml(bp.title)}</strong>
            <span class="badge ${diffMap[bp.difficulty] || 'badge-gray'}">難易度: ${bp.difficulty}</span>
          </div>
          <p class="text-sm text-muted mb-8">${escHtml(bp.description)}</p>
          <div class="text-xs"><strong>効果:</strong> ${escHtml(bp.impact)}</div>
        </div>
      `;
    }).join('');
  }

  function renderUserPractices() {
    const container = document.getElementById('user-practices');
    if (!container) return;

    const practices = Store.getPractices();
    if (practices.length === 0) {
      container.innerHTML = '<div class="empty-state"><div class="empty-icon">💡</div><div class="empty-text">改善成功事例を投稿してみましょう</div></div>';
      return;
    }

    container.innerHTML = practices.map(p => `
      <div class="card">
        <div class="flex items-center justify-between mb-8">
          <strong class="text-sm">${escHtml(p.title)}</strong>
          <button class="btn-ghost text-xs delete-practice" data-id="${p.id}">削除</button>
        </div>
        <p class="text-sm mb-8">${escHtml(p.description)}</p>
        <div class="text-xs text-muted">
          ${p.hotelName ? `ホテル: ${escHtml(p.hotelName)} | ` : ''}
          投稿: ${p.createdAt.slice(0, 10)}
        </div>
      </div>
    `).join('');

    container.querySelectorAll('.delete-practice').forEach(btn => {
      btn.addEventListener('click', () => {
        Store.deletePractice(btn.dataset.id);
        renderUserPractices();
        showToast('削除しました');
      });
    });
  }

  function renderComparison() {
    const container = document.getElementById('comparison-chart');
    const selects = document.querySelectorAll('.compare-hotel');
    if (!container || !ranked || selects.length === 0) return;

    const selectedKeys = Array.from(selects).map(s => s.value).filter(Boolean);
    if (selectedKeys.length < 2) {
      container.innerHTML = '<div class="empty-state"><div class="empty-text">2つ以上のホテルを選択してください</div></div>';
      return;
    }

    const hotels = selectedKeys.map(k => ranked.find(h => h.key === k)).filter(Boolean);
    const metrics = ['avg', 'high_rate', 'low_rate', 'cleaning_issue_rate'];
    const labels = { avg: '平均スコア', high_rate: '高評価率(%)', low_rate: '低評価率(%)', cleaning_issue_rate: '清掃課題率(%)' };
    const colors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444'];

    container.innerHTML = metrics.map(metric => {
      const maxVal = Math.max(...hotels.map(h => h[metric]), 1);
      return `
        <div class="mb-16">
          <div class="text-sm" style="font-weight:500;margin-bottom:6px;">${labels[metric]}</div>
          ${hotels.map((h, i) => `
            <div class="flex items-center gap-8 mb-8">
              <span class="text-xs" style="width:80px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escHtml(h.name.replace(/コンフォートホテル|ホテル/g, '').trim())}</span>
              <div style="flex:1;height:20px;background:var(--border);border-radius:4px;overflow:hidden;">
                <div style="height:100%;width:${(h[metric] / maxVal * 100)}%;background:${colors[i % colors.length]};border-radius:4px;display:flex;align-items:center;justify-content:flex-end;padding-right:4px;">
                  <span style="font-size:0.65rem;color:#fff;font-weight:600;">${h[metric]}</span>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }).join('');
  }

  function showAddPracticeModal() {
    const modal = document.getElementById('practice-modal');
    if (!modal) return;

    const hotelSel = modal.querySelector('#practice-hotel');
    if (hotelSel && ranked) {
      hotelSel.innerHTML = '<option value="">ホテルを選択（任意）</option>' +
        ranked.map(h => `<option value="${h.key}">${h.name}</option>`).join('');
    }
    modal.querySelector('#practice-title').value = '';
    modal.querySelector('#practice-desc').value = '';
    modal.classList.add('active');
  }

  function handleAddPractice() {
    const modal = document.getElementById('practice-modal');
    const title = modal.querySelector('#practice-title').value.trim();
    const description = modal.querySelector('#practice-desc').value.trim();
    const hotelKey = modal.querySelector('#practice-hotel').value;

    if (!title) { showToast('タイトルを入力してください'); return; }

    const hotelName = hotelKey ? ranked.find(h => h.key === hotelKey)?.name : '';
    Store.addPractice({ title, description, hotelKey, hotelName });
    modal.classList.remove('active');
    renderUserPractices();
    showToast('事例を投稿しました');
  }

  async function init() {
    ranked = await DataLoader.getRanked();

    try {
      const res = await fetch('data/best-practices-master.json');
      masterPractices = await res.json();
    } catch (e) { console.warn('ベストプラクティス読み込み失敗'); }

    renderTopHotels();
    renderMasterPractices();
    renderUserPractices();

    // 比較ツール
    document.querySelectorAll('.compare-hotel').forEach(sel => {
      if (ranked) {
        sel.innerHTML = '<option value="">選択...</option>' +
          ranked.map(h => `<option value="${h.key}">${h.name}</option>`).join('');
      }
      sel.addEventListener('change', renderComparison);
    });

    // 投稿モーダル
    const addBtn = document.getElementById('add-practice-btn');
    if (addBtn) addBtn.addEventListener('click', showAddPracticeModal);

    const modal = document.getElementById('practice-modal');
    if (modal) {
      modal.querySelector('.modal-close')?.addEventListener('click', () => modal.classList.remove('active'));
      modal.querySelector('#practice-save')?.addEventListener('click', handleAddPractice);
      modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.remove('active'); });
    }
  }

  return { init };
})();
