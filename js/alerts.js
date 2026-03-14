/* ===== アラート検出・対応管理 ===== */
const AlertsManager = (() => {
  let allReviews = null;
  let ranked = null;
  let details = null;
  let templates = [];
  let currentFilter = { hotel: '', status: '', rating: '' };

  function generateAlertId(hotelKey, review) {
    // 安定したID生成
    const hash = (hotelKey + review.d + review.r + (review.c || '').slice(0, 30))
      .split('').reduce((a, c) => ((a << 5) - a + c.charCodeAt(0)) | 0, 0);
    return 'alert_' + Math.abs(hash).toString(36);
  }

  function detectAlerts(reviews) {
    const alerts = Store.getAlerts();
    const detected = [];

    for (const [hotelKey, revs] of Object.entries(reviews)) {
      for (const r of revs) {
        if (r.r < CS_CONFIG.ALERT_THRESHOLD) {
          // hotel-reviews-all.json のコメントが空の場合、hotel-details.json から補完
          let comment = r.c || '';
          let good = r.g || '';
          let bad = r.b || '';
          if (!comment && !good && !bad && details && details[hotelKey]) {
            const match = details[hotelKey].comments?.find(
              c => c.date === r.d && c.rating_10pt === r.r && c.site === r.s
            );
            if (match) {
              comment = match.comment || '';
              good = match.good || '';
              bad = match.bad || '';
            }
          }

          // コメントが一切ない口コミはスキップ
          if (!comment && !good && !bad) continue;

          const id = generateAlertId(hotelKey, r);
          const existing = alerts[id];
          detected.push({
            id,
            hotelKey,
            rating: r.r,
            date: r.d,
            site: r.s,
            comment,
            good,
            bad,
            status: existing ? existing.status : '未対応',
            responseText: existing ? existing.responseText : '',
            assignee: existing ? existing.assignee : '',
            respondedAt: existing ? existing.respondedAt : null,
          });
        }
      }
    }

    // 日付降順ソート
    detected.sort((a, b) => b.date.localeCompare(a.date));
    return detected;
  }

  function getHotelName(key) {
    if (!ranked) return key;
    const h = ranked.find(h => h.key === key);
    return h ? h.name : key;
  }

  function getStatusClass(status) {
    return status === '未対応' ? 'red' : status === '対応中' ? 'orange' : 'green';
  }

  function renderAlerts(alerts) {
    const list = document.getElementById('alert-list');
    if (!list) return;

    // フィルター適用
    let filtered = alerts;
    if (currentFilter.hotel) filtered = filtered.filter(a => a.hotelKey === currentFilter.hotel);
    if (currentFilter.status) filtered = filtered.filter(a => a.status === currentFilter.status);
    if (currentFilter.rating) {
      const maxR = parseInt(currentFilter.rating);
      filtered = filtered.filter(a => a.rating <= maxR);
    }

    // カウント更新
    const countEl = document.getElementById('alert-count');
    if (countEl) countEl.textContent = `${filtered.length}件`;

    if (filtered.length === 0) {
      list.innerHTML = '<div class="empty-state"><div class="empty-icon">✅</div><div class="empty-text">該当するアラートはありません</div></div>';
      return;
    }

    list.innerHTML = filtered.map(a => `
      <div class="list-item alert-item" data-id="${a.id}">
        <span class="status-dot ${getStatusClass(a.status)}"></span>
        <div class="item-content">
          <div class="item-title">${escHtml(getHotelName(a.hotelKey))}</div>
          <div class="item-sub">${a.site} | ${a.date} | ${a.rating}点</div>
        </div>
        <div class="item-right">
          <span class="badge badge-${getStatusClass(a.status) === 'red' ? 'red' : getStatusClass(a.status) === 'orange' ? 'orange' : 'green'}">${a.status}</span>
        </div>
      </div>
      <div class="alert-detail hidden" id="detail-${a.id}">
        <div class="card" style="margin: 0 0 8px; border-radius: 0 0 var(--radius-sm) var(--radius-sm);">
          <div class="text-sm mb-8">
            ${a.comment ? `<p style="margin-bottom:8px"><strong>口コミ:</strong> ${escHtml(a.comment)}</p>` : ''}
            ${a.good ? `<p style="margin-bottom:4px; color:var(--green)"><strong>良い点:</strong> ${escHtml(a.good)}</p>` : ''}
            ${a.bad ? `<p style="color:var(--red)"><strong>悪い点:</strong> ${escHtml(a.bad)}</p>` : ''}
            ${!a.comment && !a.good && !a.bad ? '<p style="color:var(--text-light);font-style:italic;">評価のみ（コメントなし）</p>' : ''}
          </div>
          <div class="form-group">
            <label class="form-label">返信テンプレート</label>
            <select class="form-select template-select" data-id="${a.id}">
              <option value="">テンプレートを選択...</option>
              ${templates.map(t => `<option value="${t.id}">${t.label}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">対応メモ</label>
            <textarea class="form-textarea response-text" data-id="${a.id}" placeholder="対応内容を入力...">${escHtml(a.responseText)}</textarea>
          </div>
          <div class="form-group">
            <label class="form-label">担当者</label>
            <input class="form-input assignee-input" data-id="${a.id}" value="${escHtml(a.assignee)}" placeholder="担当者名">
          </div>
          <div class="flex gap-8" style="margin-top: 12px;">
            <button class="btn btn-outline btn-sm status-btn" data-id="${a.id}" data-status="対応中">対応中にする</button>
            <button class="btn btn-success btn-sm status-btn" data-id="${a.id}" data-status="対応済">対応済にする</button>
          </div>
          ${a.respondedAt ? `<div class="text-xs text-muted mt-8">対応日時: ${a.respondedAt}</div>` : ''}
        </div>
      </div>
    `).join('');

    // イベント設定
    list.querySelectorAll('.alert-item').forEach(el => {
      el.addEventListener('click', () => {
        const detail = document.getElementById('detail-' + el.dataset.id);
        detail.classList.toggle('hidden');
      });
    });

    list.querySelectorAll('.template-select').forEach(sel => {
      sel.addEventListener('change', (e) => {
        e.stopPropagation();
        const tpl = templates.find(t => t.id === sel.value);
        if (tpl) {
          const textarea = list.querySelector(`.response-text[data-id="${sel.dataset.id}"]`);
          if (textarea) textarea.value = tpl.text;
        }
      });
    });

    list.querySelectorAll('.status-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.id;
        const status = btn.dataset.status;
        const responseText = list.querySelector(`.response-text[data-id="${id}"]`)?.value || '';
        const assignee = list.querySelector(`.assignee-input[data-id="${id}"]`)?.value || '';
        const alert = alerts.find(a => a.id === id);
        if (alert) {
          alert.status = status;
          alert.responseText = responseText;
          alert.assignee = assignee;
          alert.respondedAt = status === '対応済' ? new Date().toISOString() : alert.respondedAt;
          Store.saveAlert(alert);
          showToast(`${status}に更新しました`);
          renderAlerts(alerts);
          Notifications.refresh();
        }
      });
    });
  }

  function setupFilters() {
    const hotelSelect = document.getElementById('filter-hotel');
    const statusSelect = document.getElementById('filter-status');
    const ratingSelect = document.getElementById('filter-rating');

    if (hotelSelect && ranked) {
      hotelSelect.innerHTML = '<option value="">全ホテル</option>' +
        ranked.map(h => `<option value="${h.key}">${h.name}</option>`).join('');
    }

    [hotelSelect, statusSelect, ratingSelect].forEach(el => {
      if (el) el.addEventListener('change', () => {
        currentFilter.hotel = hotelSelect?.value || '';
        currentFilter.status = statusSelect?.value || '';
        currentFilter.rating = ratingSelect?.value || '';
        const alerts = detectAlerts(allReviews);
        renderAlerts(alerts);
      });
    });
  }

  async function init() {
    const [reviews, rankedData, detailsData] = await Promise.all([
      DataLoader.getReviews(),
      DataLoader.getRanked(),
      DataLoader.getDetails(),
    ]);
    allReviews = reviews;
    ranked = rankedData;
    details = detailsData;

    try {
      const res = await fetch('data/templates.json');
      templates = await res.json();
    } catch (e) { console.warn('テンプレート読み込み失敗'); }

    if (!allReviews) {
      document.getElementById('alert-list').innerHTML =
        '<div class="empty-state"><div class="empty-icon">⚠️</div><div class="empty-text">データの読み込みに失敗しました</div></div>';
      return;
    }

    setupFilters();
    const alerts = detectAlerts(allReviews);
    renderAlerts(alerts);

    // 最終確認日を更新
    Store.setLastCheckDate(new Date().toISOString().slice(0, 10));
  }

  return { init };
})();

function escHtml(s) {
  if (!s) return '';
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function showToast(msg) {
  let t = document.querySelector('.toast');
  if (!t) {
    t = document.createElement('div');
    t.className = 'toast';
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}
