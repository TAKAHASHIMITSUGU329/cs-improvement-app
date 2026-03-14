/* ===== チェックリスト管理 ===== */
const ChecklistsManager = (() => {
  let ranked = null;
  let masterData = null;
  let currentHotel = '';
  let currentCategory = '';

  function renderHotelSelect() {
    const sel = document.getElementById('checklist-hotel');
    if (!sel || !ranked) return;
    sel.innerHTML = '<option value="">ホテルを選択</option>' +
      ranked.map(h => `<option value="${h.key}">${h.name}</option>`).join('');
    sel.addEventListener('change', () => {
      currentHotel = sel.value;
      renderChecklist();
      renderProgress();
    });
  }

  function renderTabs() {
    const tabsEl = document.getElementById('checklist-tabs');
    if (!tabsEl || !masterData) return;

    tabsEl.innerHTML = masterData.categories.map((cat, i) => `
      <button class="tab ${i === 0 ? 'active' : ''}" data-cat="${cat.id}">${cat.name}</button>
    `).join('');

    currentCategory = masterData.categories[0]?.id || '';

    tabsEl.querySelectorAll('.tab').forEach(tab => {
      tab.addEventListener('click', () => {
        tabsEl.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        currentCategory = tab.dataset.cat;
        renderChecklist();
      });
    });
  }

  function renderChecklist() {
    const container = document.getElementById('checklist-items');
    if (!container || !masterData) return;

    if (!currentHotel) {
      container.innerHTML = '<div class="empty-state"><div class="empty-icon">🏨</div><div class="empty-text">ホテルを選択してください</div></div>';
      return;
    }

    const cat = masterData.categories.find(c => c.id === currentCategory);
    if (!cat) return;

    const checkData = Store.getChecklists();
    const hotelChecks = checkData[currentHotel] || {};

    container.innerHTML = cat.items.map(item => {
      const check = hotelChecks[item.id];
      const isDone = check?.checked;
      return `
        <div class="check-item ${isDone ? 'done' : ''}">
          <input type="checkbox" id="chk-${item.id}" data-item="${item.id}" ${isDone ? 'checked' : ''}>
          <label class="check-label" for="chk-${item.id}">${escHtml(item.text)}</label>
          <div class="check-meta">
            ${isDone ? `${escHtml(check.checkedBy || '')} ${check.checkedAt ? check.checkedAt.slice(5, 16).replace('T', ' ') : ''}` : ''}
          </div>
        </div>
      `;
    }).join('');

    container.querySelectorAll('input[type="checkbox"]').forEach(cb => {
      cb.addEventListener('change', () => {
        if (cb.checked) {
          const name = prompt('確認者名を入力してください:') || '匿名';
          Store.checkItem(currentHotel, cb.dataset.item, name);
        } else {
          Store.uncheckItem(currentHotel, cb.dataset.item);
        }
        renderChecklist();
        renderProgress();
        Notifications.refresh();
      });
    });
  }

  function renderProgress() {
    const container = document.getElementById('checklist-progress');
    if (!container || !masterData || !currentHotel) {
      if (container) container.innerHTML = '';
      return;
    }

    const checkData = Store.getChecklists();
    const hotelChecks = checkData[currentHotel] || {};
    let totalItems = 0;
    let checkedItems = 0;

    const catProgress = masterData.categories.map(cat => {
      const total = cat.items.length;
      const checked = cat.items.filter(item => hotelChecks[item.id]?.checked).length;
      totalItems += total;
      checkedItems += checked;
      const pct = total > 0 ? (checked / total * 100) : 0;
      return { name: cat.name, total, checked, pct };
    });

    const overallPct = totalItems > 0 ? (checkedItems / totalItems * 100) : 0;

    container.innerHTML = `
      <div class="card mb-16">
        <div class="flex justify-between items-center mb-8">
          <strong class="text-sm">全体進捗</strong>
          <span class="text-sm" style="font-weight:600;">${overallPct.toFixed(0)}%（${checkedItems}/${totalItems}）</span>
        </div>
        <div class="progress-bar" style="height:12px;">
          <div class="progress-fill" style="width:${overallPct}%;background:${overallPct >= 80 ? 'var(--green)' : overallPct >= 50 ? 'var(--accent)' : 'var(--orange)'};"></div>
        </div>
      </div>
      <div class="kpi-grid" style="grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));">
        ${catProgress.map(cp => `
          <div class="kpi-card" style="border-left-color:${cp.pct >= 80 ? 'var(--green)' : cp.pct >= 50 ? 'var(--accent)' : 'var(--orange)'};">
            <span class="kpi-value" style="font-size:1.2rem;">${cp.pct.toFixed(0)}%</span>
            <span class="kpi-label">${cp.name}（${cp.checked}/${cp.total}）</span>
          </div>
        `).join('')}
      </div>
    `;
  }

  async function init() {
    ranked = await DataLoader.getRanked();

    try {
      const res = await fetch('data/checklist-master.json');
      masterData = await res.json();
    } catch (e) { console.warn('チェックリスト読み込み失敗'); }

    renderHotelSelect();
    renderTabs();
    renderChecklist();
  }

  return { init };
})();
