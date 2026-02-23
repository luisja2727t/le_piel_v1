/* ═══════════════════════════════════════
   db.js — Base de datos local
   Usa localStorage para persistir datos
   y sessionStorage para la sesión activa
═══════════════════════════════════════ */

const DB = {

    /* ── USUARIOS ─────────────────────── */
    getUsers()      { return JSON.parse(localStorage.getItem('pr_users') || '[]'); },
    saveUsers(u)    { localStorage.setItem('pr_users', JSON.stringify(u)); },
    findUser(email) { return this.getUsers().find(u => u.email === email.toLowerCase()); },

    /* ── SESIÓN ACTIVA ────────────────── */
    getSession()    { return JSON.parse(sessionStorage.getItem('pr_session') || 'null'); },
    setSession(u)   { sessionStorage.setItem('pr_session', JSON.stringify(u)); },
    clearSession()  { sessionStorage.removeItem('pr_session'); },

    /* ── ENTRADAS (por usuario) ─────────── */
    _k(uid)         { return `pr_entries_${uid}`; },
    getEntries(uid) { return JSON.parse(localStorage.getItem(this._k(uid)) || '[]'); },
    saveEntries(uid, e) { localStorage.setItem(this._k(uid), JSON.stringify(e)); },

    addEntry(uid, entry) {
        const list = this.getEntries(uid);
        list.unshift(entry); // más reciente primero
        this.saveEntries(uid, list);
    },

    updateEntry(uid, id, patch) {
        const list = this.getEntries(uid).map(e => e.id === id ? { ...e, ...patch } : e);
        this.saveEntries(uid, list);
    },

    deleteEntry(uid, id) {
        const list = this.getEntries(uid).filter(e => e.id !== id);
        this.saveEntries(uid, list);
    },

    /* ── SEGURIDAD ────────────────────── */
    // Hash simple de contraseña (uso local)
    hash(pw) {
        let h = 0;
        for (let i = 0; i < pw.length; i++) h = Math.imul(31, h) + pw.charCodeAt(i) | 0;
        return h.toString(16);
    }
};
