/* ===== 改善戦略ダッシュボード ===== */
const StrategyManager = (() => {
  let ranked = null;
  let reviews = null;
  let details = null;

  // --- クラスター定義 ---
  const CLUSTERS = {
    A: {
      label: '危機介入',
      color: '#dc2626',
      desc: '即時対応（平均7.5未満 or URGENT）',
      icon: '🚨',
    },
    B: {
      label: '重点改善',
      color: '#d97706',
      desc: '3ヶ月計画（平均7.5〜8.3 or 特定課題集中）',
      icon: '⚡',
    },
    C: {
      label: '維持・横展開',
      color: '#059669',
      desc: 'ベストプラクティス共有（平均8.3以上）',
      icon: '🌟',
    },
  };

  // --- 施策マスター ---
  function buildActionPlans(hotelAnalysis) {
    const plans = [];

    for (const h of hotelAnalysis) {
      // 清掃課題が高いホテル
      if (h.issues.cleaning >= 8 || h.cleaningRate >= 10) {
        plans.push({
          hotelKey: h.key,
          title: `清掃ダブルチェック体制の導入`,
          category: 'cleaning',
          priority: h.cleaningRate >= 12 ? 'urgent' : 'high',
          phase: 1,
          impact: `清掃課題率 ${h.cleaningRate}% → 5%以下目標`,
          deadline: daysFromNow(14),
        });
      }

      // 食事クレームが多いホテル
      if (h.issues.food >= 40) {
        plans.push({
          hotelKey: h.key,
          title: `朝食メニュー・品質の抜本見直し`,
          category: 'food',
          priority: h.issues.food >= 60 ? 'urgent' : 'high',
          phase: 1,
          impact: `食事指摘 ${h.issues.food}件 → 50%削減目標`,
          deadline: daysFromNow(30),
        });
      }

      // 接客クレームが多いホテル
      if (h.issues.service >= 30) {
        plans.push({
          hotelKey: h.key,
          title: `接客品質向上研修（週次ロールプレイ）`,
          category: 'service',
          priority: h.issues.service >= 50 ? 'urgent' : 'high',
          phase: h.cluster === 'A' ? 1 : 2,
          impact: `接客指摘 ${h.issues.service}件 → 50%削減目標`,
          deadline: daysFromNow(h.cluster === 'A' ? 14 : 45),
        });
      }

      // 設備問題が多いホテル
      if (h.issues.facility >= 15) {
        plans.push({
          hotelKey: h.key,
          title: `設備総点検・修繕計画の策定`,
          category: 'facility',
          priority: h.issues.facility >= 25 ? 'high' : 'normal',
          phase: 2,
          impact: `設備指摘 ${h.issues.facility}件の根本原因解消`,
          deadline: daysFromNow(60),
        });
      }

      // 騒音問題
      if (h.issues.noise >= 8) {
        plans.push({
          hotelKey: h.key,
          title: `防音対策（ドアクローザー調整・注意喚起強化）`,
          category: 'noise',
          priority: 'normal',
          phase: 1,
          impact: `騒音指摘 ${h.issues.noise}件 → 50%削減目標`,
          deadline: daysFromNow(21),
        });
      }

      // 臭気問題
      if (h.issues.smell >= 5) {
        plans.push({
          hotelKey: h.key,
          title: `消臭・換気設備の点検強化`,
          category: 'smell',
          priority: 'normal',
          phase: 1,
          impact: `臭気指摘 ${h.issues.smell}件の解消`,
          deadline: daysFromNow(21),
        });
      }

      // Cluster Aホテルには口コミ返信ルールも
      if (h.cluster === 'A') {
        plans.push({
          hotelKey: h.key,
          title: `口コミ返信24時間ルールの導入`,
          category: 'service',
          priority: 'high',
          phase: 1,
          impact: 'オンライン評判の改善・信頼回復',
          deadline: daysFromNow(7),
        });
      }

      // Cluster Cホテルにはベストプラクティス文書化
      if (h.cluster === 'C' && h.avg >= 9.0) {
        plans.push({
          hotelKey: h.key,
          title: `運営ベストプラクティスの文書化・共有`,
          category: 'other',
          priority: 'normal',
          phase: 3,
          impact: '優秀ノウハウの全ホテル横展開',
          deadline: daysFromNow(90),
        });
      }
    }

    // 全体施策
    plans.push({
      hotelKey: 'all',
      title: `月次CS会議の制度化（データドリブン改善サイクル）`,
      category: 'other',
      priority: 'normal',
      phase: 3,
      impact: 'ポートフォリオ平均 8.39 → 8.7 目標',
      deadline: daysFromNow(90),
    });

    return plans;
  }

  function daysFromNow(n) {
    return new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
  }

  // --- ホテル分析 ---
  function analyzeHotels() {
    if (!ranked || !reviews) return [];

    return ranked.map(h => {
      const revs = reviews[h.key] || [];
      const issues = countIssues(revs);
      const cluster = classifyCluster(h, issues);

      return {
        key: h.key,
        name: h.name,
        avg: h.avg,
        tier: h.tier,
        totalReviews: h.total_reviews,
        highRate: h.high_rate,
        lowRate: h.low_rate,
        cleaningRate: h.cleaning_issue_rate,
        priority: h.priority,
        issues,
        cluster,
      };
    });
  }

  function countIssues(revs) {
    const counts = { cleaning: 0, service: 0, facility: 0, noise: 0, smell: 0, food: 0 };
    for (const r of revs) {
      const text = (r.c || '') + (r.g || '') + (r.b || '');
      if (!text) continue;
      for (const [cat, keywords] of Object.entries(CS_CONFIG.CATEGORY_KEYWORDS)) {
        if (keywords.some(kw => text.includes(kw))) {
          counts[cat]++;
        }
      }
    }
    return counts;
  }

  function classifyCluster(h, issues) {
    if (h.avg < 7.5 || h.priority === 'URGENT') return 'A';
    if (h.avg < 8.3 || issues.cleaning >= 10 || issues.food >= 50 || issues.service >= 40) return 'B';
    return 'C';
  }

  // --- レンダリング ---
  function renderOverview(analysis) {
    const el = document.getElementById('strategy-overview');
    if (!el) return;

    const clusterCounts = { A: 0, B: 0, C: 0 };
    analysis.forEach(h => clusterCounts[h.cluster]++);

    // ポートフォリオ目標
    const currentAvg = (analysis.reduce((s, h) => s + h.avg * h.totalReviews, 0) /
      analysis.reduce((s, h) => s + h.totalReviews, 0)).toFixed(2);

    el.innerHTML = `
      <div class="kpi-grid" style="grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));">
        <div class="kpi-card" style="border-left-color:var(--accent);">
          <span class="kpi-value" style="font-size:1.5rem;">${currentAvg}</span>
          <span class="kpi-label">現在の平均 → 目標 <strong>8.70</strong></span>
        </div>
        ${Object.entries(CLUSTERS).map(([key, c]) => `
          <div class="kpi-card" style="border-left-color:${c.color};">
            <span class="kpi-value" style="font-size:1.5rem;color:${c.color};">${clusterCounts[key]}</span>
            <span class="kpi-label">${c.icon} ${c.label}</span>
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderClusters(analysis) {
    const el = document.getElementById('strategy-clusters');
    if (!el) return;

    el.innerHTML = Object.entries(CLUSTERS).map(([key, c]) => {
      const hotels = analysis.filter(h => h.cluster === key)
        .sort((a, b) => a.avg - b.avg);

      if (hotels.length === 0) return '';

      return `
        <div class="card mb-16" style="border-left: 4px solid ${c.color};">
          <div class="card-header">
            <span class="card-title">${c.icon} Cluster ${key}: ${c.label}（${hotels.length}ホテル）</span>
            <span class="text-xs text-muted">${c.desc}</span>
          </div>
          <div style="overflow-x:auto;">
            <table style="width:100%;border-collapse:collapse;font-size:0.8rem;">
              <thead>
                <tr style="border-bottom:2px solid var(--border);text-align:left;">
                  <th style="padding:8px 6px;">ホテル</th>
                  <th style="padding:8px 6px;text-align:center;">平均</th>
                  <th style="padding:8px 6px;text-align:center;">清掃</th>
                  <th style="padding:8px 6px;text-align:center;">接客</th>
                  <th style="padding:8px 6px;text-align:center;">設備</th>
                  <th style="padding:8px 6px;text-align:center;">食事</th>
                  <th style="padding:8px 6px;text-align:center;">騒音</th>
                  <th style="padding:8px 6px;text-align:center;">臭気</th>
                </tr>
              </thead>
              <tbody>
                ${hotels.map(h => `
                  <tr style="border-bottom:1px solid var(--border);">
                    <td style="padding:8px 6px;font-weight:500;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
                      ${escHtml(h.name)}
                    </td>
                    <td style="padding:8px 6px;text-align:center;font-weight:700;color:${CS_CONFIG.TIERS[h.tier]?.color || '#64748B'};">
                      ${h.avg}
                    </td>
                    ${renderIssueCell(h.issues.cleaning, 8)}
                    ${renderIssueCell(h.issues.service, 30)}
                    ${renderIssueCell(h.issues.facility, 15)}
                    ${renderIssueCell(h.issues.food, 40)}
                    ${renderIssueCell(h.issues.noise, 8)}
                    ${renderIssueCell(h.issues.smell, 5)}
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderIssueCell(count, threshold) {
    const bg = count >= threshold ? 'background:#FEE2E2;color:#991B1B;font-weight:600;'
      : count >= threshold * 0.6 ? 'background:#FEF3C7;color:#92400E;'
      : '';
    return `<td style="padding:8px 6px;text-align:center;${bg}">${count}</td>`;
  }

  function renderRoadmap(plans) {
    const el = document.getElementById('strategy-roadmap');
    if (!el) return;

    const phases = [
      { num: 1, label: 'Phase 1: クイックウィン', period: '即時〜1ヶ月', color: '#EF4444' },
      { num: 2, label: 'Phase 2: 構造改善', period: '1〜3ヶ月', color: '#F59E0B' },
      { num: 3, label: 'Phase 3: 標準化・横展開', period: '3〜6ヶ月', color: '#10B981' },
    ];

    el.innerHTML = phases.map(phase => {
      const phasePlans = plans.filter(p => p.phase === phase.num);
      if (phasePlans.length === 0) return '';

      return `
        <div class="card mb-16" style="border-top: 3px solid ${phase.color};">
          <div class="card-header">
            <div>
              <span class="card-title">${phase.label}</span>
              <span class="text-xs text-muted" style="margin-left:8px;">${phase.period}</span>
            </div>
            <span class="badge" style="background:${phase.color}20;color:${phase.color};">${phasePlans.length}施策</span>
          </div>
          ${phasePlans.map(p => {
            const cat = CS_CONFIG.TASK_CATEGORIES[p.category] || CS_CONFIG.TASK_CATEGORIES.other;
            const hotelName = p.hotelKey === 'all' ? '全ホテル共通' :
              (ranked.find(h => h.key === p.hotelKey)?.name || p.hotelKey);
            const priorityBadge = p.priority === 'urgent' ? '<span class="badge badge-red">緊急</span>'
              : p.priority === 'high' ? '<span class="badge badge-orange">高</span>' : '';
            return `
              <div class="list-item" style="cursor:default;">
                <span style="font-size:1.1rem;">${cat.icon}</span>
                <div class="item-content">
                  <div class="item-title">${escHtml(p.title)} ${priorityBadge}</div>
                  <div class="item-sub">${escHtml(hotelName)} | 期限: ${p.deadline} | ${escHtml(p.impact)}</div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }).join('');
  }

  function renderKPITargets(analysis) {
    const el = document.getElementById('strategy-kpi-targets');
    if (!el) return;

    el.innerHTML = analysis.map(h => {
      const target = calcRealisticTarget(h);
      const tierColor = CS_CONFIG.TIERS[h.tier]?.color || '#64748B';
      const clusterInfo = CLUSTERS[h.cluster];

      return `
        <div class="list-item" style="cursor:default;padding:10px 12px;">
          <span class="status-dot" style="background:${clusterInfo.color};"></span>
          <div class="item-content" style="min-width:0;">
            <div class="item-title" style="font-size:0.8rem;">${escHtml(h.name)}</div>
            <div class="item-sub">
              現在 ${h.avg}点 → 目標 <strong>${target.avg_score}</strong>点 |
              高評価 ${h.highRate}% → <strong>${target.high_rate}%</strong> |
              清掃課題 ${h.cleaningRate}% → <strong>${target.cleaning_issue_rate}%</strong>
            </div>
          </div>
          <span class="badge" style="background:${clusterInfo.color}20;color:${clusterInfo.color};font-size:0.6rem;">${clusterInfo.label}</span>
        </div>
      `;
    }).join('');
  }

  function calcRealisticTarget(h) {
    // クラスター・現状に基づく現実的な目標設定
    const bump = h.cluster === 'A' ? 0.5 : h.cluster === 'B' ? 0.3 : 0.1;
    return {
      avg_score: Math.min(10, parseFloat((h.avg + bump).toFixed(1))),
      high_rate: Math.min(100, Math.round(h.highRate + (h.cluster === 'A' ? 15 : h.cluster === 'B' ? 10 : 3))),
      low_rate: Math.max(0, parseFloat((h.lowRate - (h.cluster === 'A' ? 5 : h.cluster === 'B' ? 3 : 1)).toFixed(1))),
      cleaning_issue_rate: Math.max(0, parseFloat((h.cleaningRate * (h.cluster === 'A' ? 0.4 : h.cluster === 'B' ? 0.5 : 0.7)).toFixed(1))),
    };
  }

  // --- アクションプランをタスクに登録 ---
  function registerTasks(plans) {
    const existing = Store.getTasks();
    const existingTitles = new Set(existing.map(t => t.title));
    let count = 0;

    for (const p of plans) {
      const fullTitle = `[戦略] ${p.title}`;
      if (existingTitles.has(fullTitle)) continue;

      Store.addTask({
        title: fullTitle,
        hotelKey: p.hotelKey,
        category: p.category,
        priority: p.priority,
        deadline: p.deadline,
        status: 'todo',
        source: 'strategy',
      });
      count++;
    }
    return count;
  }

  // --- KPI目標を自動設定 ---
  function registerGoals(analysis) {
    let count = 0;
    for (const h of analysis) {
      const target = calcRealisticTarget(h);
      Store.setHotelGoal(h.key, target);
      count++;
    }
    // ポートフォリオ目標
    Store.setHotelGoal('_portfolio', {
      avg_score: 8.7,
      high_rate: 85,
      low_rate: 3,
      cleaning_issue_rate: 3.0,
    });
    return count;
  }

  // --- 進捗サマリー ---
  function renderProgress(plans) {
    const el = document.getElementById('strategy-progress');
    if (!el) return;

    const tasks = Store.getTasks();
    const strategyTasks = tasks.filter(t => t.source === 'strategy');
    const done = strategyTasks.filter(t => t.status === 'done').length;
    const inProgress = strategyTasks.filter(t => t.status === 'in_progress').length;
    const todo = strategyTasks.filter(t => t.status === 'todo').length;
    const total = strategyTasks.length;
    const pct = total > 0 ? Math.round(done / total * 100) : 0;

    el.innerHTML = `
      <div class="kpi-grid" style="grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));">
        <div class="kpi-card success">
          <span class="kpi-value" style="font-size:1.5rem;">${pct}%</span>
          <span class="kpi-label">施策完了率</span>
        </div>
        <div class="kpi-card" style="border-left-color:var(--green);">
          <span class="kpi-value" style="font-size:1.5rem;">${done}</span>
          <span class="kpi-label">完了</span>
        </div>
        <div class="kpi-card" style="border-left-color:var(--orange);">
          <span class="kpi-value" style="font-size:1.5rem;">${inProgress}</span>
          <span class="kpi-label">進行中</span>
        </div>
        <div class="kpi-card" style="border-left-color:var(--blue);">
          <span class="kpi-value" style="font-size:1.5rem;">${todo}</span>
          <span class="kpi-label">未着手</span>
        </div>
      </div>
      <div class="progress-bar mt-8" style="height:14px;">
        <div class="progress-fill" style="width:${pct}%;background:var(--green);"></div>
      </div>
    `;
  }

  // --- 初期化 ---
  async function init() {
    const [rankedData, reviewsData, detailsData] = await Promise.all([
      DataLoader.getRanked(),
      DataLoader.getReviews(),
      DataLoader.getDetails(),
    ]);
    ranked = rankedData;
    reviews = reviewsData;
    details = detailsData;

    if (!ranked || !reviews) {
      document.getElementById('strategy-overview').innerHTML =
        '<div class="empty-state"><div class="empty-icon">⚠️</div><div class="empty-text">データの読み込みに失敗しました</div></div>';
      return;
    }

    const analysis = analyzeHotels();
    const plans = buildActionPlans(analysis);

    renderOverview(analysis);
    renderProgress(plans);
    renderClusters(analysis);
    renderRoadmap(plans);
    renderKPITargets(analysis);

    // タスク一括登録ボタン
    const registerBtn = document.getElementById('register-tasks');
    if (registerBtn) {
      registerBtn.addEventListener('click', () => {
        const count = registerTasks(plans);
        if (count > 0) {
          showToast(`${count}件の施策をタスクに登録しました`);
          renderProgress(plans);
        } else {
          showToast('すでに全施策が登録済みです');
        }
      });
    }

    // 目標一括設定ボタン
    const goalsBtn = document.getElementById('register-goals');
    if (goalsBtn) {
      goalsBtn.addEventListener('click', () => {
        const count = registerGoals(analysis);
        showToast(`${count}ホテルの目標を設定しました`);
      });
    }
  }

  return { init };
})();
