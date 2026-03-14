/* ===== CS向上アプリ 定数・設定 ===== */
const CS_CONFIG = {
  // データソース（既存ポータルからの相対パス）
  DATA_BASE: 'https://takahashimitsugu329.github.io/primechange-portal/data/',

  // localStorageキー
  STORAGE_KEYS: {
    ALERTS:      'cs_app_alerts',
    TASKS:       'cs_app_tasks',
    GOALS:       'cs_app_goals',
    CHECKLISTS:  'cs_app_checklists',
    PRACTICES:   'cs_app_practices',
    SETTINGS:    'cs_app_settings',
    LAST_CHECK:  'cs_app_last_check_date',
  },

  // アラート閾値（10点満点中）
  ALERT_THRESHOLD: 7,

  // タスクカテゴリ
  TASK_CATEGORIES: {
    cleaning:  { label: '清掃', icon: '🧹', color: '#3B82F6' },
    service:   { label: '接客', icon: '🤝', color: '#8B5CF6' },
    facility:  { label: '設備', icon: '🔧', color: '#F59E0B' },
    noise:     { label: '騒音', icon: '🔇', color: '#EF4444' },
    smell:     { label: '臭気', icon: '💨', color: '#EC4899' },
    food:      { label: '食事', icon: '🍽️', color: '#10B981' },
    other:     { label: 'その他', icon: '📋', color: '#64748B' },
  },

  // カテゴリ検出キーワード
  CATEGORY_KEYWORDS: {
    cleaning: ['清掃','汚れ','ゴミ','髪の毛','シミ','カビ','ほこり','埃','汚い','不潔','ホコリ','しみ','かび','ごみ'],
    noise:    ['騒音','うるさい','音','五月蝿い','隣の部屋','壁が薄い','防音'],
    smell:    ['臭い','におい','匂い','くさい','タバコ臭','カビ臭'],
    facility: ['設備','故障','壊れ','エアコン','シャワー','トイレ','水漏れ','古い','老朽'],
    service:  ['接客','フロント','態度','対応','スタッフ','従業員','不愛想','無愛想'],
    food:     ['朝食','食事','ビュッフェ','バイキング','レストラン','味','冷たい'],
  },

  // ティア定義
  TIERS: {
    '優秀':     { min: 9.0, color: '#10B981' },
    '良好':     { min: 8.0, color: '#3B82F6' },
    '概ね良好': { min: 7.0, color: '#F59E0B' },
    '要改善':   { min: 0,   color: '#EF4444' },
  },

  // チェックリストカテゴリ
  CHECKLIST_CATEGORIES: ['清掃', '接客', '設備点検', '安全'],

  // 目標テンプレート（ティア別）
  GOAL_TEMPLATES: {
    '優秀':     { avg_score: 9.5, high_rate: 95, low_rate: 0, cleaning_issue_rate: 0.5 },
    '良好':     { avg_score: 9.0, high_rate: 90, low_rate: 2, cleaning_issue_rate: 2.0 },
    '概ね良好': { avg_score: 8.5, high_rate: 85, low_rate: 3, cleaning_issue_rate: 3.0 },
    '要改善':   { avg_score: 8.0, high_rate: 80, low_rate: 5, cleaning_issue_rate: 5.0 },
  },
};
