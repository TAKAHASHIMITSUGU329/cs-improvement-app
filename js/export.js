/* ===== エクスポート/インポート ===== */
const ExportManager = (() => {
  function exportData() {
    const data = Store.exportAll();
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cs-app-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('データをエクスポートしました');
  }

  function importData(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        Store.importAll(data);
        showToast('データをインポートしました。ページをリロードします...');
        setTimeout(() => location.reload(), 1500);
      } catch (err) {
        showToast('JSONファイルの読み込みに失敗しました');
      }
    };
    reader.readAsText(file);
  }

  function resetData() {
    if (confirm('すべてのデータを削除しますか？この操作は取り消せません。')) {
      Store.resetAll();
      showToast('データをリセットしました。ページをリロードします...');
      setTimeout(() => location.reload(), 1500);
    }
  }

  function init() {
    const exportBtn = document.getElementById('export-btn');
    if (exportBtn) exportBtn.addEventListener('click', exportData);

    const importInput = document.getElementById('import-file');
    const importBtn = document.getElementById('import-btn');
    if (importBtn && importInput) {
      importBtn.addEventListener('click', () => importInput.click());
      importInput.addEventListener('change', (e) => {
        if (e.target.files[0]) importData(e.target.files[0]);
      });
    }

    const resetBtn = document.getElementById('reset-btn');
    if (resetBtn) resetBtn.addEventListener('click', resetData);

    // データソース設定
    const saveSettingsBtn = document.getElementById('save-settings');
    if (saveSettingsBtn) {
      const dataBaseInput = document.getElementById('data-base-url');
      if (dataBaseInput) {
        const settings = Store.getSettings();
        dataBaseInput.value = settings.dataBase || CS_CONFIG.DATA_BASE;
      }
      saveSettingsBtn.addEventListener('click', () => {
        const newBase = dataBaseInput.value.trim();
        Store.saveSettings({ dataBase: newBase || CS_CONFIG.DATA_BASE });
        DataLoader.clearCache();
        showToast('設定を保存しました');
      });
    }

    // 手動データ更新
    const refreshBtn = document.getElementById('refresh-data');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', async () => {
        refreshBtn.disabled = true;
        refreshBtn.textContent = '更新中...';
        DataLoader.clearCache();
        try {
          await DataLoader.loadAll();
          showToast('データを最新化しました');
        } catch (e) {
          showToast('データ更新に失敗しました');
        }
        refreshBtn.disabled = false;
        refreshBtn.textContent = 'データ更新';
      });
    }

    // データ統計表示
    renderStats();
  }

  async function renderStats() {
    const container = document.getElementById('data-stats');
    if (!container) return;

    const meta = await DataLoader.getMeta();
    const tasks = Store.getTasks();
    const alerts = Store.getAlerts();
    const checklists = Store.getChecklists();

    container.innerHTML = `
      <div class="kpi-grid" style="grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));">
        <div class="kpi-card info">
          <span class="kpi-value" style="font-size:1.2rem;">${meta?.total_reviews || '-'}</span>
          <span class="kpi-label">口コミ総数</span>
        </div>
        <div class="kpi-card info">
          <span class="kpi-value" style="font-size:1.2rem;">${meta?.build_date || '-'}</span>
          <span class="kpi-label">最終更新日</span>
        </div>
        <div class="kpi-card info">
          <span class="kpi-value" style="font-size:1.2rem;">${Object.keys(alerts).length}</span>
          <span class="kpi-label">アラート記録数</span>
        </div>
        <div class="kpi-card info">
          <span class="kpi-value" style="font-size:1.2rem;">${tasks.length}</span>
          <span class="kpi-label">タスク数</span>
        </div>
      </div>
    `;
  }

  return { init };
})();
