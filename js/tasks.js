/* ===== タスクCRUD・Kanban・自動生成 ===== */
const TasksManager = (() => {
  let ranked = null;

  function detectCategory(text) {
    for (const [cat, keywords] of Object.entries(CS_CONFIG.CATEGORY_KEYWORDS)) {
      if (keywords.some(kw => text.includes(kw))) return cat;
    }
    return 'other';
  }

  function getCatInfo(cat) {
    return CS_CONFIG.TASK_CATEGORIES[cat] || CS_CONFIG.TASK_CATEGORIES.other;
  }

  function getHotelName(key) {
    if (!ranked) return key;
    const h = ranked.find(h => h.key === key);
    return h ? h.name : key;
  }

  function renderKanban() {
    const tasks = Store.getTasks();
    const statuses = ['todo', 'in_progress', 'done'];
    const labels = { todo: 'TODO', in_progress: '進行中', done: '完了' };
    const today = new Date().toISOString().slice(0, 10);

    statuses.forEach(status => {
      const col = document.querySelector(`.kanban-column[data-status="${status}"] .kanban-cards`);
      if (!col) return;

      const colTasks = tasks.filter(t => t.status === status)
        .sort((a, b) => {
          // 優先度ソート
          const p = { urgent: 0, high: 1, normal: 2, low: 3 };
          return (p[a.priority] || 2) - (p[b.priority] || 2);
        });

      // カウント更新
      const countEl = col.closest('.kanban-column').querySelector('.col-count');
      if (countEl) countEl.textContent = colTasks.length;

      if (colTasks.length === 0) {
        col.innerHTML = '<div class="kanban-empty">タスクなし</div>';
        return;
      }

      col.innerHTML = colTasks.map(t => {
        const cat = getCatInfo(t.category);
        const isOverdue = t.deadline && t.deadline < today && t.status !== 'done';
        return `
          <div class="kanban-card" draggable="true" data-id="${t.id}" data-priority="${t.priority || 'normal'}">
            <div class="card-cat">
              <span class="card-cat-icon">${cat.icon}</span>
              <span class="card-cat-label">${cat.label}</span>
              ${t.priority === 'urgent' ? '<span class="badge badge-red">緊急</span>' : ''}
              ${t.priority === 'high' ? '<span class="badge badge-orange">高</span>' : ''}
            </div>
            <div class="card-title">${escHtml(t.title)}</div>
            <div class="card-meta">
              <span class="card-hotel">${escHtml(getHotelName(t.hotelKey))}</span>
              ${t.deadline ? `<span class="card-deadline ${isOverdue ? 'overdue' : ''}">${isOverdue ? '⚠️' : '📅'} ${t.deadline.slice(5)}</span>` : ''}
            </div>
            <div class="move-btns">
              ${status !== 'todo' ? `<button class="move-btn" data-id="${t.id}" data-to="todo">← TODO</button>` : ''}
              ${status !== 'in_progress' ? `<button class="move-btn" data-id="${t.id}" data-to="in_progress">進行中</button>` : ''}
              ${status !== 'done' ? `<button class="move-btn" data-id="${t.id}" data-to="done">完了 →</button>` : ''}
              <button class="move-btn" data-id="${t.id}" data-action="delete" style="color:var(--red)">削除</button>
            </div>
          </div>
        `;
      }).join('');
    });

    setupDragDrop();
    setupMoveButtons();
  }

  function setupDragDrop() {
    document.querySelectorAll('.kanban-card').forEach(card => {
      card.addEventListener('dragstart', (e) => {
        card.classList.add('dragging');
        e.dataTransfer.setData('text/plain', card.dataset.id);
      });
      card.addEventListener('dragend', () => card.classList.remove('dragging'));
    });

    document.querySelectorAll('.kanban-cards').forEach(col => {
      col.addEventListener('dragover', (e) => { e.preventDefault(); col.classList.add('drag-over'); });
      col.addEventListener('dragleave', () => col.classList.remove('drag-over'));
      col.addEventListener('drop', (e) => {
        e.preventDefault();
        col.classList.remove('drag-over');
        const taskId = e.dataTransfer.getData('text/plain');
        const newStatus = col.closest('.kanban-column').dataset.status;
        Store.updateTask(taskId, { status: newStatus });
        renderKanban();
        Notifications.refresh();
        showToast('タスクを移動しました');
      });
    });
  }

  function setupMoveButtons() {
    document.querySelectorAll('.move-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.id;
        if (btn.dataset.action === 'delete') {
          if (confirm('このタスクを削除しますか？')) {
            Store.deleteTask(id);
            showToast('タスクを削除しました');
          }
        } else {
          Store.updateTask(id, { status: btn.dataset.to });
          showToast('タスクを移動しました');
        }
        renderKanban();
        Notifications.refresh();
      });
    });
  }

  function showAddModal() {
    const modal = document.getElementById('task-modal');
    if (!modal) return;
    modal.classList.add('active');

    // ホテル選択肢
    const hotelSel = modal.querySelector('#task-hotel');
    if (hotelSel && ranked) {
      hotelSel.innerHTML = '<option value="">ホテルを選択</option>' +
        ranked.map(h => `<option value="${h.key}">${h.name}</option>`).join('');
    }

    // カテゴリ選択肢
    const catSel = modal.querySelector('#task-category');
    if (catSel) {
      catSel.innerHTML = Object.entries(CS_CONFIG.TASK_CATEGORIES)
        .map(([k, v]) => `<option value="${k}">${v.icon} ${v.label}</option>`).join('');
    }

    // フォームリセット
    modal.querySelector('#task-title').value = '';
    modal.querySelector('#task-deadline').value = '';
    modal.querySelector('#task-priority').value = 'normal';
  }

  function handleAddTask() {
    const modal = document.getElementById('task-modal');
    const title = modal.querySelector('#task-title').value.trim();
    const hotelKey = modal.querySelector('#task-hotel').value;
    const category = modal.querySelector('#task-category').value;
    const priority = modal.querySelector('#task-priority').value;
    const deadline = modal.querySelector('#task-deadline').value;

    if (!title) { showToast('タイトルを入力してください'); return; }

    Store.addTask({
      title,
      hotelKey: hotelKey || 'all',
      category,
      priority,
      deadline: deadline || null,
      status: 'todo',
      source: 'manual',
    });

    modal.classList.remove('active');
    renderKanban();
    Notifications.refresh();
    showToast('タスクを追加しました');
  }

  async function autoGenerateTasks() {
    const reviews = await DataLoader.getReviews();
    if (!reviews) return 0;

    const existingTasks = Store.getTasks();
    const existingTitles = new Set(existingTasks.map(t => t.title));
    let count = 0;
    const today = new Date().toISOString().slice(0, 10);
    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);

    for (const [hotelKey, revs] of Object.entries(reviews)) {
      // 直近1週間の低評価口コミ
      const recentLow = revs.filter(r => r.r < CS_CONFIG.ALERT_THRESHOLD && r.d >= weekAgo);
      // カテゴリ別に集計
      const catCounts = {};
      recentLow.forEach(r => {
        const text = (r.c || '') + (r.b || '');
        const cat = detectCategory(text);
        catCounts[cat] = (catCounts[cat] || 0) + 1;
      });

      for (const [cat, cnt] of Object.entries(catCounts)) {
        if (cnt >= 2) { // 同カテゴリ2件以上で自動タスク生成
          const catInfo = getCatInfo(cat);
          const title = `${catInfo.icon} ${getHotelName(hotelKey)}: ${catInfo.label}改善（${cnt}件の指摘）`;
          if (!existingTitles.has(title)) {
            Store.addTask({
              title,
              hotelKey,
              category: cat,
              priority: cnt >= 4 ? 'urgent' : cnt >= 3 ? 'high' : 'normal',
              deadline: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
              status: 'todo',
              source: 'auto',
            });
            count++;
          }
        }
      }
    }

    return count;
  }

  async function init() {
    ranked = await DataLoader.getRanked();
    renderKanban();

    // FABボタン
    const fab = document.querySelector('.fab');
    if (fab) fab.addEventListener('click', showAddModal);

    // モーダル閉じる
    const modal = document.getElementById('task-modal');
    if (modal) {
      modal.querySelector('.modal-close')?.addEventListener('click', () => modal.classList.remove('active'));
      modal.querySelector('#task-save')?.addEventListener('click', handleAddTask);
      modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.remove('active'); });
    }

    // 自動生成ボタン
    const autoBtn = document.getElementById('auto-generate');
    if (autoBtn) {
      autoBtn.addEventListener('click', async () => {
        autoBtn.disabled = true;
        autoBtn.textContent = '生成中...';
        const count = await autoGenerateTasks();
        autoBtn.disabled = false;
        autoBtn.textContent = '自動生成';
        if (count > 0) {
          renderKanban();
          showToast(`${count}件のタスクを自動生成しました`);
        } else {
          showToast('新しいタスクはありません');
        }
      });
    }
  }

  return { init, renderKanban };
})();
