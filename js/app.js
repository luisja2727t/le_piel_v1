/* ═══════════════════════════════════════
   app.js — Lógica principal de la app
   Maneja entradas, modal, gráfica e
   imágenes. Depende de db.js
═══════════════════════════════════════ */

/* ── VARIABLES GLOBALES ────────────── */
let currentUser           = null;
let currentModalEntryId   = null;
let currentModalImageData = null;
let chartInstance         = null;

const chartCtx = document.getElementById('skinProgressChart').getContext('2d');

/* ── ARRANCAR APP ─────────────────── */
function launchApp(user) {
    currentUser = user;
    document.getElementById('authScreen').classList.add('hide');
    document.getElementById('appScreen').style.display = 'block';
    document.getElementById('welcomeName').textContent = user.nombre.split(' ')[0];
    loadEntries();
}

/* ── CARGAR ENTRADAS ──────────────── */
function loadEntries() {
    const entries = DB.getEntries(currentUser.id);
    renderEntries(entries);
    updateChart(entries);
}

/* ── RENDERIZAR GALERÍA ────────────── */
function renderEntries(entries) {
    const grid = document.getElementById('entriesGrid');
    grid.innerHTML = '';

    if (!entries.length) {
        grid.innerHTML = '<p class="text-gray-500 col-span-full text-center">Aún no tienes entradas. ¡Añade la primera para empezar!</p>';
        return;
    }

    entries.forEach(entry => {
        const card  = document.createElement('div');
        const fecha = new Date(entry.createdAt).toLocaleDateString('es-ES', {
            day: '2-digit', month: '2-digit', year: 'numeric'
        });
        card.className = "bg-white rounded-lg overflow-hidden shadow-md cursor-pointer transition-transform hover:scale-105 border border-gray-200";
        card.innerHTML = `
            ${entry.imageDataUrl
                ? `<img src="${entry.imageDataUrl}" class="w-full h-48 object-cover bg-gray-100" alt="entrada">`
                : `<div class="w-full h-48 bg-gray-100 flex items-center justify-center text-4xl">🌸</div>`
            }
            <div class="p-4">
                <span class="text-xs text-accent-pink font-semibold">${fecha}</span>
                <p class="text-gray-700 text-sm truncate mt-1">${entry.notes || 'Sin notas'}</p>
            </div>`;
        card.addEventListener('click', () => openModal(entry, fecha));
        grid.appendChild(card);
    });
}

/* ── FORMULARIO: GUARDAR ENTRADA ───── */
document.getElementById('entryForm').addEventListener('submit', async e => {
    e.preventDefault();
    const file  = document.getElementById('photoInput').files[0];
    const notes = document.getElementById('notesInput').value.trim();

    if (!file && !notes) {
        showStatus('Agrega una foto o escribe notas.', true);
        return;
    }

    setLoading(true);
    try {
        const imageDataUrl = file ? await resizeImage(file) : null;
        const entry = {
            id: 'e_' + Date.now(),
            notes,
            imageDataUrl,
            createdAt: new Date().toISOString(),
            aiRecommendation: null
        };
        DB.addEntry(currentUser.id, entry);
        showStatus('¡Entrada guardada! 🌸', false);
        document.getElementById('entryForm').reset();
        loadEntries();
        if (imageDataUrl) openPostSaveModal(imageDataUrl, notes, entry.id); // en gemini.js
    } catch (err) {
        console.error(err);
        showStatus('Error al guardar la entrada.', true);
    }
    setLoading(false);
});

/* ── REDIMENSIONAR IMAGEN ──────────── */
function resizeImage(file) {
    return new Promise((res, rej) => {
        const MAX = 800;
        const reader = new FileReader();
        reader.onload = e => {
            const img = new Image();
            img.onload = () => {
                let w = img.width, h = img.height;
                if (w > h) { if (w > MAX) { h = Math.round(h * MAX / w); w = MAX; } }
                else       { if (h > MAX) { w = Math.round(w * MAX / h); h = MAX; } }
                const c = document.createElement('canvas');
                c.width = w; c.height = h;
                c.getContext('2d').drawImage(img, 0, 0, w, h);
                res(c.toDataURL('image/jpeg', 0.8));
            };
            img.onerror = rej;
            img.src = e.target.result;
        };
        reader.onerror = rej;
        reader.readAsDataURL(file);
    });
}

/* ── GRÁFICA DE PROGRESO ────────────── */
function updateChart(entries) {
    const sorted = [...entries].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    const labels = sorted.map(e => new Date(e.createdAt).toLocaleDateString('es-ES', { month: 'short', day: 'numeric' }));
    const data   = sorted.map((_, i) => i + 1);

    if (chartInstance) chartInstance.destroy();

    chartInstance = new Chart(chartCtx, {
        type: 'line',
        data: {
            labels,
            datasets: [{
                label: 'Entradas',
                data,
                borderColor: '#E27D60',
                backgroundColor: 'rgba(226,125,96,.15)',
                fill: true, tension: .4,
                pointBackgroundColor: '#E27D60',
                pointBorderColor: '#FFF'
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { grid: { display: false }, ticks: { color: '#5C4B51' } },
                y: { beginAtZero: true, ticks: { color: '#5C4B51', stepSize: 1 }, grid: { color: 'rgba(0,0,0,.05)' } }
            }
        }
    });
}

/* ── MODAL: ABRIR ─────────────────── */
window.openModal = function(entry, fecha) {
    currentModalImageData = entry.imageDataUrl;
    currentModalEntryId   = entry.id;

    document.getElementById('modalDate').textContent  = fecha;
    document.getElementById('modalImage').src         = entry.imageDataUrl || '';
    document.getElementById('modalNotes').textContent = entry.notes || '';

    if (entry.aiRecommendation) {
        document.getElementById('aiRecommendationText').textContent = entry.aiRecommendation;
        document.getElementById('getAiRecommendationBtn').classList.add('hidden');
        document.getElementById('aiRecommendationSaved').classList.remove('hidden');
    } else {
        document.getElementById('aiRecommendationText').textContent = 'Haz clic en el botón para obtener una recomendación de IA. Esto no es un consejo médico.';
        document.getElementById('getAiRecommendationBtn').classList.remove('hidden');
        document.getElementById('aiRecommendationSaved').classList.add('hidden');
    }

    document.getElementById('entryModal').classList.remove('hidden');
};

/* ── MODAL: CERRAR ────────────────── */
window.closeModal = function() {
    document.getElementById('entryModal').classList.add('hidden');
    currentModalImageData = null;
    currentModalEntryId   = null;
};

/* ── MODAL: ELIMINAR ENTRADA ─────── */
window.deleteCurrentEntry = function() {
    if (!currentModalEntryId) return;
    if (!confirm('¿Eliminar esta entrada? No se puede deshacer.')) return;
    DB.deleteEntry(currentUser.id, currentModalEntryId);
    closeModal();
    loadEntries();
    showStatus('Entrada eliminada.', false);
};

// Cerrar modal al hacer clic fuera
document.getElementById('entryModal').addEventListener('click', e => {
    if (e.target === document.getElementById('entryModal')) closeModal();
});

/* ── UTILIDADES ───────────────────── */
function setLoading(on) {
    const btn = document.getElementById('saveButton');
    btn.disabled = on;
    btn.innerHTML = on
        ? `<div class="loader ease-linear rounded-full border-4 border-t-4 border-gray-200 h-5 w-5 mr-2"></div>Guardando...`
        : `<svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
               <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clip-rule="evenodd"/>
           </svg><span>Guardar Entrada</span>`;
}

function showStatus(msg, isError) {
    const el = document.getElementById('statusMessage');
    el.textContent = msg;
    el.className = isError ? 'text-sm text-center text-red-500' : 'text-sm text-center text-green-600';
    setTimeout(() => { if (el.textContent === msg) el.textContent = ''; }, 4000);
}

/* ── ARRANQUE ─────────────────────── */
(function init() {
    const session = DB.getSession();
    if (session) launchApp(session);
    // Si no hay sesión, la pantalla de login ya está visible por defecto
})();
