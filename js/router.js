/* ===== ナビゲーション・メニュー・アニメーション管理 ===== */
document.addEventListener('DOMContentLoaded', () => {
  const path = location.pathname.split('/').pop() || 'index.html';

  // 下部ナビのアクティブ設定
  const navMap = {
    'index.html': 0, 'strategy.html': 1, 'alerts.html': 2,
    'tasks.html': 3, 'goals.html': 4, 'checklists.html': 5,
  };
  document.querySelectorAll('.bottom-nav a').forEach((a, i) => {
    if (i === navMap[path]) a.classList.add('active');
  });

  // デスクトップナビのアクティブ設定
  document.querySelectorAll('.desktop-nav a').forEach(a => {
    if (a.getAttribute('href') === path) a.classList.add('active');
  });

  // モバイルメニューのアクティブ設定
  document.querySelectorAll('.mobile-menu-overlay a').forEach(a => {
    if (a.getAttribute('href') === path) a.classList.add('active');
  });

  // ハンバーガーメニュー開閉
  const menuBtn = document.getElementById('menu-toggle');
  const mobileMenu = document.getElementById('mobile-menu');
  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener('click', () => {
      menuBtn.classList.toggle('active');
      mobileMenu.classList.toggle('active');
      document.body.style.overflow = mobileMenu.classList.contains('active') ? 'hidden' : '';
    });
    // メニュー内リンククリックで閉じる
    mobileMenu.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => {
        menuBtn.classList.remove('active');
        mobileMenu.classList.remove('active');
        document.body.style.overflow = '';
      });
    });
  }

  // 通知バッジ更新
  Notifications.refresh();

  // スクロールアニメーション（コーポレートサイト準拠 .pala）
  const palaElements = document.querySelectorAll('.pala');
  if (palaElements.length > 0) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('action');
        }
      });
    }, { threshold: 0.1 });
    palaElements.forEach(el => observer.observe(el));
  }
});
