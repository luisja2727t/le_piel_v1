/* ═══════════════════════════════════════
   auth.js — Login y Registro
   Maneja toda la lógica de autenticación
   usando DB (db.js) como almacenamiento
═══════════════════════════════════════ */

/* ── CAMBIAR PESTAÑA ──────────────── */
function authTab(tab) {
    ['login', 'register'].forEach(t => {
        const cap = t[0].toUpperCase() + t.slice(1);
        document.getElementById('tab' + cap).classList.toggle('active', t === tab);
        document.getElementById('panel' + cap).classList.toggle('active', t === tab);
    });
    document.getElementById('fLogin').style.display = tab === 'login'    ? 'block' : 'none';
    document.getElementById('fReg').style.display   = tab === 'register' ? 'block' : 'none';
}

/* ── MOSTRAR / OCULTAR CONTRASEÑA ─── */
function tglPw(id, btn) {
    const el = document.getElementById(id);
    el.type = el.type === 'password' ? 'text' : 'password';
    btn.textContent = el.type === 'password' ? '👁️' : '🙈';
}

/* ── BARRA DE SEGURIDAD ────────────── */
function strengthCheck(val) {
    const f = document.getElementById('sfill');
    let s = 0;
    if (val.length >= 8)          s++;
    if (/[A-Z]/.test(val))        s++;
    if (/[0-9]/.test(val))        s++;
    if (/[^A-Za-z0-9]/.test(val)) s++;
    f.style.width      = (s * 25) + '%';
    f.style.background = ['#e07055','#f0a060','#f0c040','#4caf50'][s - 1] || 'transparent';
}

/* ── MENSAJES DE ERROR / ÉXITO ─────── */
function authMsg(id, txt, type) {
    const el = document.getElementById(id);
    el.textContent = txt;
    el.className = 'auth-msg ' + type;
}

/* ── ESTADO DE CARGA ───────────────── */
function authLoad(btnId, spinId, on) {
    document.getElementById(btnId).disabled = on;
    document.getElementById(spinId).style.display = on ? 'block' : 'none';
}

/* ── LOGIN ────────────────────────── */
function doLogin() {
    const email = document.getElementById('lEmail').value.trim();
    const pw    = document.getElementById('lPw').value;

    if (!email || !pw) {
        authMsg('lMsg', 'Completa todos los campos.', 'error');
        return;
    }

    authLoad('btnLogin', 'spLogin', true);

    setTimeout(() => {
        const user = DB.findUser(email);
        if (!user || user.password !== DB.hash(pw)) {
            authMsg('lMsg', 'Correo o contraseña incorrectos.', 'error');
            authLoad('btnLogin', 'spLogin', false);
        } else {
            DB.setSession(user);
            launchApp(user); // definido en app.js
        }
    }, 350);
}

/* ── REGISTRO ─────────────────────── */
function doRegister() {
    const nombre   = document.getElementById('rName').value.trim();
    const apellido = document.getElementById('rLast').value.trim();
    const email    = document.getElementById('rEmail').value.trim().toLowerCase();
    const pw       = document.getElementById('rPw').value;
    const pw2      = document.getElementById('rPw2').value;

    if (!nombre || !email || !pw || !pw2) { authMsg('rMsg', 'Completa todos los campos.', 'error');     return; }
    if (!email.includes('@'))              { authMsg('rMsg', 'Correo no válido.', 'error');               return; }
    if (pw.length < 8)                     { authMsg('rMsg', 'Mínimo 8 caracteres.', 'error');           return; }
    if (pw !== pw2)                        { authMsg('rMsg', 'Las contraseñas no coinciden.', 'error');  return; }
    if (DB.findUser(email))                { authMsg('rMsg', 'Este correo ya está registrado.', 'error'); return; }

    authLoad('btnReg', 'spReg', true);

    setTimeout(() => {
        const user = {
            id: 'u_' + Date.now(),
            nombre: nombre + (apellido ? ' ' + apellido : ''),
            email,
            password: DB.hash(pw),
            createdAt: new Date().toISOString()
        };
        const users = DB.getUsers();
        users.push(user);
        DB.saveUsers(users);
        DB.setSession(user);
        authMsg('rMsg', '¡Cuenta creada! Entrando... 🌸', 'success');
        setTimeout(() => launchApp(user), 700); // definido en app.js
        authLoad('btnReg', 'spReg', false);
    }, 350);
}

/* ── LOGOUT ───────────────────────── */
function doLogout() {
    DB.clearSession();
    location.reload();
}

/* ── ENTER PARA ENVIAR ─────────────── */
document.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    if (document.getElementById('authScreen').classList.contains('hide')) return;
    document.getElementById('panelLogin').classList.contains('active') ? doLogin() : doRegister();
});
