const API_URL = 'http://localhost:3000/api';

// Sjekk om bruker er logget inn på sider som krever innlogging
const erPaInnlogging = document.getElementById('loginForm');
if (!erPaInnlogging && !localStorage.getItem('brukerId')) {
    window.location.href = 'index.html';
}

// ==========================================
// 1. INNLOGGING (index.html)
// ==========================================
async function innlogging(event) {
    event.preventDefault();

    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;

    try {
        const response = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (response.ok && data.success) {
            localStorage.setItem('brukerId', data.id);
            localStorage.setItem('innloggetBruker', data.brukernavn);
            window.location.href = 'profilSide.html';
        } else {
            alert(data.error || 'Feil brukernavn eller passord.');
        }
    } catch (err) {
        console.error('Innloggingsfeil:', err);
        alert('Kunne ikke koble til serveren. Sjekk at "node server.js" kjører.');
    }
}

// ==========================================
// 2. LAG NY OPPGAVE (lagOppgaver.html)
// ==========================================
const oppgaveForm = document.getElementById('oppgaveForm');
if (oppgaveForm) {
    oppgaveForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const tittel = document.getElementById('oppgave').value.trim();
        const poeng = parseInt(document.getElementById('poeng').value, 10);
        const beskrivelse = document.getElementById('beskrivelse').value.trim();

        try {
            const response = await fetch(`${API_URL}/oppgaver`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ tittel, poeng, beskrivelse })
            });

            if (response.ok) {
                alert('Oppgave lagt til!');
                oppgaveForm.reset();
            } else {
                const errData = await response.json();
                alert('Feil: ' + errData.error);
            }
        } catch (err) {
            console.error('Feil ved opprettelse av oppgave:', err);
        }
    });
}

// ==========================================
// 3. REGISTRER GJORT OPPGAVE (gjortOppgave.html)
// ==========================================
let alleOppgaver = [];

async function lastOppgaveDropdown() {
    const velger = document.getElementById('oppgaveVelger');
    if (!velger) return;

    try {
        const response = await fetch(`${API_URL}/oppgaver`);
        alleOppgaver = await response.json();

        velger.innerHTML = '<option value="">-- Velg en oppgave --</option>';
        alleOppgaver.forEach(oppgave => {
            const option = document.createElement('option');
            option.value = oppgave.id;
            option.textContent = `${oppgave.tittel} (${oppgave.poeng} poeng)`;
            velger.appendChild(option);
        });
    } catch (err) {
        console.error('Feil ved henting av oppgaver:', err);
    }
}

function visBeskrivelse() {
    const velger = document.getElementById('oppgaveVelger');
    const beskrivelseDiv = document.getElementById('oppgaveBeskrivelse');
    if (!velger || !beskrivelseDiv) return;

    const valgtOppgave = alleOppgaver.find(o => o.id == velger.value);
    beskrivelseDiv.textContent = valgtOppgave ? valgtOppgave.beskrivelse : '';
}

const gjortForm = document.getElementById('gjortForm');
if (gjortForm) {
    gjortForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const bruker_id = localStorage.getItem('brukerId');
        const oppgave_id = document.getElementById('oppgaveVelger').value;

        if (!oppgave_id) return;

        try {
            const response = await fetch(`${API_URL}/utforte-oppgaver`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ bruker_id, oppgave_id })
            });

            if (response.ok) {
                alert('Godt jobba! Oppgaven er registrert.');
                gjortForm.reset();
                document.getElementById('oppgaveBeskrivelse').textContent = '';
            }
        } catch (err) {
            console.error('Feil ved registrering av utført oppgave:', err);
        }
    });
}

// ==========================================
// 4. OVERSIKT POENG (oversikt.html)
// ==========================================
async function lastOversikt() {
    const tabellContainer = document.querySelector('.tabell-container tbody');
    if (!tabellContainer) return;

    try {
        const response = await fetch(`${API_URL}/oversikt`);
        const oversikt = await response.json();

        tabellContainer.innerHTML = '';
        oversikt.forEach(rad => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${rad.brukernavn}</td>
                <td><strong>${rad.totale_poeng} poeng</strong></td>
            `;
            tabellContainer.appendChild(tr);
        });
    } catch (err) {
        console.error('Feil ved henting av oversikt:', err);
    }
}

// ==========================================
// 5. MIN PROFIL & MINE OPPGAVER (profilSide.html)
// ==========================================
async function lastMineOppgaver() {
    const tabellBody = document.getElementById('mineOppgaverListe');
    if (!tabellBody) return;

    const brukerId = localStorage.getItem('brukerId');
    const brukernavn = localStorage.getItem('innloggetBruker');

    const tittel = document.getElementById('profilTittel');
    if (tittel && brukernavn) {
        tittel.innerText = `Profilen til ${brukernavn} 🦋`;
    }

    try {
        const response = await fetch(`${API_URL}/mine-oppgaver/${brukerId}`);
        const mineOppgaver = await response.json();

        tabellBody.innerHTML = '';
        let totalPoeng = 0;

        if (mineOppgaver.length === 0) {
            tabellBody.innerHTML = `
                <tr>
                    <td colspan="3" style="text-align: center; color: #777;">Du har ikke registrert noen oppgaver enda!</td>
                </tr>
            `;
            return;
        }

        mineOppgaver.forEach(oppgave => {
            totalPoeng += oppgave.poeng;
            const penDato = oppgave.registrert_dato ? oppgave.registrert_dato.split(' ')[0] : '';

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${oppgave.tittel}</td>
                <td><strong>${oppgave.poeng} p</strong></td>
                <td>${penDato}</td>
            `;
            tabellBody.appendChild(tr);
        });

        const poengElement = document.getElementById('mineTotalePoeng');
        if (poengElement) {
            poengElement.innerText = `${totalPoeng} poeng`;
        }
    } catch (err) {
        console.error('Feil ved henting av mine oppgaver:', err);
    }
}

// ==========================================
// LOGG UT
// ==========================================
function loggUt() {
    localStorage.removeItem('innloggetBruker');
    localStorage.removeItem('brukerId');
    window.location.href = 'index.html';
}

// Kjør funksjonene for den siden brukeren er på
lastOppgaveDropdown();
lastOversikt();
lastMineOppgaver();