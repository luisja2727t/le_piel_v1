/* ═══════════════════════════════════════
   gemini.js — Integración con Gemini AI
   Maneja todas las llamadas a la API
   de Google Gemini
═══════════════════════════════════════ */

// 🔑 CAMBIA ESTA CLAVE por la tuya:
// https://aistudio.google.com/apikey
const GEMINI_KEY = "TU_API_KEY_AQUI";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${GEMINI_KEY}`;

/* ── LLAMADA BASE A GEMINI ────────── */
async function callGemini(b64, systemPrompt, userMsg) {
    const res = await fetch(GEMINI_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{
                role: 'user',
                parts: [
                    { text: userMsg },
                    { inlineData: { mimeType: 'image/jpeg', data: b64 } }
                ]
            }]
        })
    });
    if (!res.ok) throw new Error('Gemini API error: ' + res.status);
    const json = await res.json();
    return json.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

/* ── BOTÓN: GENERAR BORRADOR DE NOTAS ─ */
document.getElementById('generateNotesBtn').addEventListener('click', async () => {
    const file = document.getElementById('photoInput').files[0];
    if (!file) { showStatus('Selecciona una foto primero.', true); return; }

    document.getElementById('generateNotesLoader').classList.remove('hidden');
    document.getElementById('generateNotesBtn').disabled = true;

    try {
        const b64 = (await resizeImage(file)).split(',')[1]; // resizeImage en app.js
        const txt = await callGemini(
            b64,
            "Eres un asistente de diario de piel. Describe objetivamente la apariencia de la piel (ej: 'mancha roja', 'piel seca'). Sé breve (1-2 frases). NO des consejos médicos. Responde en español.",
            "Describe esta imagen de piel para un diario personal."
        );
        document.getElementById('notesInput').value = txt;
    } catch (err) {
        showStatus('Error con Gemini. Verifica tu API key.', true);
        console.error(err);
    }

    document.getElementById('generateNotesLoader').classList.add('hidden');
    document.getElementById('generateNotesBtn').disabled = false;
});

/* ── BOTÓN: RECOMENDACIÓN EN MODAL ─── */
document.getElementById('getAiRecommendationBtn').addEventListener('click', async () => {
    if (!currentModalImageData) return;

    document.getElementById('aiRecommendationLoader').classList.remove('hidden');
    document.getElementById('getAiRecommendationBtn').classList.add('hidden');
    document.getElementById('aiRecommendationText').textContent = 'Analizando...';

    try {
        const b64   = currentModalImageData.split(',')[1];
        const notes = document.getElementById('modalNotes').textContent;
        const txt   = await callGemini(
            b64,
            "Eres asistente de bienestar de la piel. Observa la imagen y las notas. Ofrece recomendaciones de cuidado general. NO des diagnósticos ni consejos médicos. Si parece grave, recomienda dermatólogo. 2-3 párrafos, en español.",
            "Observa esta imagen. Mis notas: " + notes
        );
        document.getElementById('aiRecommendationText').textContent = txt;
        DB.updateEntry(currentUser.id, currentModalEntryId, { aiRecommendation: txt });
        document.getElementById('aiRecommendationSaved').classList.remove('hidden');
    } catch (err) {
        document.getElementById('aiRecommendationText').textContent = 'Error. Verifica tu API key de Gemini.';
        document.getElementById('getAiRecommendationBtn').classList.remove('hidden');
        console.error(err);
    }

    document.getElementById('aiRecommendationLoader').classList.add('hidden');
});

/* ── MODAL POST-GUARDADO ─────────────── */
window.openPostSaveModal = function(imageDataUrl, notes, entryId) {
    document.getElementById('recommendationModal').classList.remove('hidden');
    document.getElementById('postSaveLoader').classList.remove('hidden');
    document.getElementById('postSaveRecommendationText').classList.add('hidden');
    document.getElementById('postSaveRecommendationText').textContent = '';

    const b64 = imageDataUrl.split(',')[1];
    callGemini(
        b64,
        "Eres asistente de bienestar de la piel. Observa la imagen y las notas del usuario. Ofrece recomendaciones de cuidado. NO des consejos médicos. 2-3 párrafos, en español.",
        "Observa esta imagen. Notas del usuario: " + notes
    ).then(txt => {
        document.getElementById('postSaveRecommendationText').textContent = txt;
        DB.updateEntry(currentUser.id, entryId, { aiRecommendation: txt });
        loadEntries(); // refresca historial en app.js
    }).catch(err => {
        document.getElementById('postSaveRecommendationText').textContent = 'No se pudo obtener la recomendación. Inténtalo desde la galería.';
        console.error(err);
    }).finally(() => {
        document.getElementById('postSaveLoader').classList.add('hidden');
        document.getElementById('postSaveRecommendationText').classList.remove('hidden');
    });
};

window.closePostSaveModal = function() {
    document.getElementById('recommendationModal').classList.add('hidden');
};
