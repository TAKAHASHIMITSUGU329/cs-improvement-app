/* ===== localStorage CRUD ===== */
const Store = {
  _get(key) {
    try { return JSON.parse(localStorage.getItem(key)) || null; }
    catch { return null; }
  },
  _set(key, val) {
    localStorage.setItem(key, JSON.stringify(val));
  },

  /* --- Alerts --- */
  getAlerts() {
    return this._get(CS_CONFIG.STORAGE_KEYS.ALERTS) || {};
  },
  saveAlert(alert) {
    const all = this.getAlerts();
    all[alert.id] = alert;
    this._set(CS_CONFIG.STORAGE_KEYS.ALERTS, all);
  },
  deleteAlert(id) {
    const all = this.getAlerts();
    delete all[id];
    this._set(CS_CONFIG.STORAGE_KEYS.ALERTS, all);
  },

  /* --- Tasks --- */
  getTasks() {
    return this._get(CS_CONFIG.STORAGE_KEYS.TASKS) || [];
  },
  saveTasks(tasks) {
    this._set(CS_CONFIG.STORAGE_KEYS.TASKS, tasks);
  },
  addTask(task) {
    const tasks = this.getTasks();
    task.id = task.id || 'task_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
    task.createdAt = task.createdAt || new Date().toISOString();
    tasks.push(task);
    this.saveTasks(tasks);
    return task;
  },
  updateTask(id, updates) {
    const tasks = this.getTasks();
    const idx = tasks.findIndex(t => t.id === id);
    if (idx >= 0) { Object.assign(tasks[idx], updates, { updatedAt: new Date().toISOString() }); this.saveTasks(tasks); }
    return tasks[idx] || null;
  },
  deleteTask(id) {
    const tasks = this.getTasks().filter(t => t.id !== id);
    this.saveTasks(tasks);
  },

  /* --- Goals --- */
  getGoals() {
    return this._get(CS_CONFIG.STORAGE_KEYS.GOALS) || {};
  },
  saveGoals(goals) {
    this._set(CS_CONFIG.STORAGE_KEYS.GOALS, goals);
  },
  setHotelGoal(hotelKey, targets) {
    const goals = this.getGoals();
    goals[hotelKey] = targets;
    this.saveGoals(goals);
  },

  /* --- Checklists --- */
  getChecklists() {
    return this._get(CS_CONFIG.STORAGE_KEYS.CHECKLISTS) || {};
  },
  saveChecklists(data) {
    this._set(CS_CONFIG.STORAGE_KEYS.CHECKLISTS, data);
  },
  checkItem(hotelKey, itemId, checkedBy) {
    const all = this.getChecklists();
    if (!all[hotelKey]) all[hotelKey] = {};
    all[hotelKey][itemId] = { checked: true, checkedBy, checkedAt: new Date().toISOString() };
    this.saveChecklists(all);
  },
  uncheckItem(hotelKey, itemId) {
    const all = this.getChecklists();
    if (all[hotelKey]) { delete all[hotelKey][itemId]; }
    this.saveChecklists(all);
  },

  /* --- Best Practices --- */
  getPractices() {
    return this._get(CS_CONFIG.STORAGE_KEYS.PRACTICES) || [];
  },
  addPractice(practice) {
    const all = this.getPractices();
    practice.id = 'bp_' + Date.now();
    practice.createdAt = new Date().toISOString();
    all.unshift(practice);
    this._set(CS_CONFIG.STORAGE_KEYS.PRACTICES, all);
    return practice;
  },
  deletePractice(id) {
    const all = this.getPractices().filter(p => p.id !== id);
    this._set(CS_CONFIG.STORAGE_KEYS.PRACTICES, all);
  },

  /* --- Settings --- */
  getSettings() {
    return this._get(CS_CONFIG.STORAGE_KEYS.SETTINGS) || { dataBase: CS_CONFIG.DATA_BASE };
  },
  saveSettings(s) {
    this._set(CS_CONFIG.STORAGE_KEYS.SETTINGS, s);
  },

  /* --- Last Check Date --- */
  getLastCheckDate() {
    return this._get(CS_CONFIG.STORAGE_KEYS.LAST_CHECK) || null;
  },
  setLastCheckDate(date) {
    this._set(CS_CONFIG.STORAGE_KEYS.LAST_CHECK, date);
  },

  /* --- Export / Import --- */
  exportAll() {
    const data = {};
    Object.values(CS_CONFIG.STORAGE_KEYS).forEach(key => {
      const v = localStorage.getItem(key);
      if (v) data[key] = JSON.parse(v);
    });
    return data;
  },
  importAll(data) {
    Object.entries(data).forEach(([key, val]) => {
      localStorage.setItem(key, JSON.stringify(val));
    });
  },
  resetAll() {
    Object.values(CS_CONFIG.STORAGE_KEYS).forEach(key => localStorage.removeItem(key));
  },
};
