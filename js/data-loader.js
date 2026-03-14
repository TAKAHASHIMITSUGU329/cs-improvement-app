/* ===== ポータルJSON読み込み＋キャッシュ ===== */
const DataLoader = (() => {
  const cache = {};
  const settings = typeof Store !== 'undefined' ? Store.getSettings() : {};
  const base = settings.dataBase || CS_CONFIG.DATA_BASE;

  async function fetchJSON(file) {
    if (cache[file]) return cache[file];
    try {
      const res = await fetch(base + file);
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${file}`);
      const data = await res.json();
      cache[file] = data;
      return data;
    } catch (e) {
      console.error(`[DataLoader] ${file} 読み込み失敗:`, e);
      return null;
    }
  }

  return {
    getReviews()    { return fetchJSON('hotel-reviews-all.json'); },
    getRanked()     { return fetchJSON('hotel-ranked.json'); },
    getDetails()    { return fetchJSON('hotel-details.json'); },
    getMeta()       { return fetchJSON('build-meta.json'); },
    getSummary()    { return fetchJSON('portfolio-summary.json'); },
    getTierColor()  { return fetchJSON('tier-color.json'); },
    getSnapshots()  { return fetchJSON('snapshot-index.json'); },

    async loadAll() {
      const [reviews, ranked, details, meta, summary, tierColor] = await Promise.all([
        this.getReviews(), this.getRanked(), this.getDetails(),
        this.getMeta(), this.getSummary(), this.getTierColor(),
      ]);
      return { reviews, ranked, details, meta, summary, tierColor };
    },

    clearCache() { Object.keys(cache).forEach(k => delete cache[k]); },
  };
})();
