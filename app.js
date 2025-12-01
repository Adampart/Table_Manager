// app.js - Πλήρες logic για users, stores, κρατήσεις, UI popups και navigation
// -------------------------------------------------------------

/* ----------------- Global state ----------------- */
let stores = [];
let users = JSON.parse(localStorage.getItem('users')) || [];
let currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;
let currentStoreIndex = null;

/* ---------- Helpers: save/load stores per user ---------- */
function getUserStoresKey() {
    if (!currentUser) return null;
    return `stores_${currentUser.username}`;
}

function saveStoresToLocalStorage() {
    const key = getUserStoresKey();
    if (!key) return;
    localStorage.setItem(key, JSON.stringify(stores));
}

function loadStoresFromLocalStorage() {
    const key = getUserStoresKey();
    if (!key) {
        stores = [];
        return;
    }
    const data = localStorage.getItem(key);
    stores = data ? JSON.parse(data) : [];
}

/* ----------------- DOMContentLoaded boot ----------------- */
document.addEventListener('DOMContentLoaded', () => {
    // Load currentUser from storage (in case login happened)
    currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;
    users = JSON.parse(localStorage.getItem('users')) || [];

    // Login page handlers
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', function(event) {
            event.preventDefault();
            const username = document.getElementById('username').value.trim();
            const password = document.getElementById('password').value;
            const user = users.find(u => u.username === username && u.password === password);
            if (user) {
                localStorage.setItem('currentUser', JSON.stringify(user));
                alert('Σύνδεση επιτυχής!');
                window.location.href = 'home.html';
            } else {
                // check whether user exists
                const exists = users.some(u => u.username === username);
                if (!exists) {
                    alert('Ο λογαριασμός δεν υπάρχει. Δημιούργησε νέο λογαριασμό.');
                } else {
                    alert('Λανθασμένος κωδικός ή όνομα χρήστη.');
                }
            }
        });
    }
	
	
	
	

    // Create account page handlers
    const createForm = document.getElementById('createAccountForm');
    if (createForm) {
        createForm.addEventListener('submit', function(event) {
            event.preventDefault();
            const username = document.getElementById('newUsername').value.trim();
            const password = document.getElementById('newPassword').value;
            if (!username || !password) { alert('Γεμίστε όλα τα πεδία.'); return; }
            const exists = users.some(u => u.username === username);
            if (exists) { alert('Το όνομα χρήστη υπάρχει ήδη.'); return; }
            const newUser = { username, password };
            users.push(newUser);
            localStorage.setItem('users', JSON.stringify(users));
            alert('Ο λογαριασμός δημιουργήθηκε. Συνδέσου τώρα.');
            window.location.href = 'index.html';
        });
    }

    // If index page: load stores and render
    if (document.getElementById('storeList')) {
        renderUserLabel();
        if (currentUser) loadStoresFromLocalStorage();
        renderStores();
    }

    // If reservation page: load store home and render
    if (document.getElementById('tableContainer')) {
        renderUserLabelReservation();
        const storedIndex = localStorage.getItem('currentStoreIndex');
        if (storedIndex === null) {
            alert('Δεν επιλέχθηκε κατάστημα. Επιστροφή στη λίστα.');
            window.location.href = 'home.html';
            return;
        }
        currentStoreIndex = parseInt(storedIndex, 10);
        if (currentUser) loadStoresFromLocalStorage();
        renderReservationPage(currentStoreIndex);
    }
});

/* ----------------- User label helpers ----------------- */
function renderUserLabel() {
    const userLabel = document.getElementById("userLabel");
    if (!userLabel) return;
    if (currentUser) {
        userLabel.textContent = `Συνδεδεμένος: ${currentUser.username}`;
    } else {
        userLabel.textContent = `Guest`;
    }
}
function renderUserLabelReservation() {
    const userLabel = document.getElementById("userLabelReservation");
    if (!userLabel) return;
    if (currentUser) {
        userLabel.textContent = `${currentUser.username}`;
    } else {
        userLabel.textContent = `Guest`;
    }
}

/* ----------------- Settings / Delete / Logout ----------------- */
function openSettings() {
    const content = `
        <h3>Ρυθμίσεις Λογαριασμού</h3>
        <p>Λογαριασμός: <strong>${currentUser ? escapeHtml(currentUser.username) : 'Guest'}</strong></p>
        <div style="margin-top:12px;">
            <button onclick="openDeleteAccountPopUp()" style="margin-right:8px;">Διαγραφή Λογαριασμού</button>
            <button onclick="logout()">Αποσύνδεση</button>
            <button onclick="closePopUp()" style="margin-left:8px;">Άκυρο</button>
        </div>
    `;
    openPopUpWindow(content);
}

function openDeleteAccountPopUp() {
    const content = `
        <h3>Διαγραφή λογαριασμού</h3>
        <p>Πληκτρολογήστε τον κωδικό για επιβεβαίωση:</p>
        <input type="password" id="pwdConfirm" placeholder="Κωδικός" />
        <div class="row">
            <button onclick="deleteAccount()">Διαγραφή</button>
            <button onclick="closePopUp()">Άκυρο</button>
        </div>
    `;
    openPopUpWindow(content);
}

function deleteAccount() {
    if (!currentUser) { alert('Δεν υπάρχει συνδεδεμένος χρήστης.'); closePopUp(); return; }
    const pwd = document.getElementById('pwdConfirm')?.value;
    if (pwd === currentUser.password) {
        users = users.filter(u => u.username !== currentUser.username);
        localStorage.setItem('users', JSON.stringify(users));
        localStorage.removeItem(getUserStoresKey());
        localStorage.removeItem('currentUser');
        alert('Ο λογαριασμός διαγράφηκε.');
        window.location.href = 'index.html';
    } else {
        alert('Λανθασμένος κωδικός.');
    }
    closePopUp();
}

function logout() {
    localStorage.removeItem('currentUser');
    window.location.href = 'index.html';
}

/* ----------------- Stores: create / render / delete / bulk delete ----------------- */
function createNewStore() {
    if (!currentUser) {
        alert('Πρέπει να συνδεθείτε για να δημιουργήσετε κατάστημα.');
        return;
    }
    const storeName = prompt('Όνομα καταστήματος:');
    if (!storeName) return;
    const numTablesStr = prompt('Πόσα τραπέζια; (π.χ. 8)');
    const numTables = parseInt(numTablesStr, 10);
    if (!numTables || numTables <= 0) { alert('Μη έγκυρος αριθμός τραπεζιών.'); return; }

    const newStore = {
        name: storeName,
        tables: Array.from({length: numTables}, (_,i) => ({ id: i+1, status: 'free', booking: null }))
    };
    stores.push(newStore);
    saveStoresToLocalStorage();
    renderStores();
}

function renderStores() {
    const storeList = document.getElementById('storeList');
    if (!storeList) return;
    storeList.innerHTML = '';

    if (!currentUser) {
        storeList.innerHTML = `<div class="hint">Παρακαλώ <a href="index.html">συνδεθείτε</a> για να διαχειριστείτε καταστήματα.</div>`;
        return;
    }

    if (stores.length === 0) {
        storeList.innerHTML = `<div class="hint">Δεν έχετε ακόμα καταστήματα. Δημιουργήστε το πρώτο σας!</div>`;
        return;
    }

    stores.forEach((store, home) => {
        const free = store.tables.filter(t => t.status === 'free').length;
        const booked = store.tables.length - free;

        const card = document.createElement('div');
        card.className = 'store-card';
		
		
		
        card.innerHTML = `
            <div class="name">${escapeHtml(store.name)}</div>
            <div class="meta">${store.tables.length} τραπέζια • <span style="color:var(--success)">${free} ελεύθερα</span> • <span style="color:var(--danger)">${booked} κρατημένα</span></div>
            <div class="actions-row">
                <button class="small-btn" onclick="event.stopPropagation(); editStore(${home})">Επεξεργασία</button>
                <button class="small-btn remove" onclick="event.stopPropagation(); deleteStore(${home})">Διαγραφή</button>
				
				
				
				
            </div>
        `;
        card.onclick = () => goToReservationPage(home);
        storeList.appendChild(card);
    });
}

function editStore(home) {
    const store = stores[home];
    const newName = prompt('Νέο όνομα καταστήματος:', store.name);
    if (newName) {
        store.name = newName;
        saveStoresToLocalStorage();
        renderStores();
    }
}

function deleteStore(home) {
    if (!confirm('Θέλεις σίγουρα να διαγράψεις το κατάστημα;')) return;
    stores.splice(home, 1);
    saveStoresToLocalStorage();
    renderStores();
}

function openBulkDeletePopUp() {
    if (!currentUser) { alert('Πρέπει να συνδεθείτε.'); return; }
    if (stores.length === 0) { alert('Δεν υπάρχουν καταστήματα.'); return; }

    let html = `<h3>Επιλογή Καταστημάτων</h3>
                <label><input id="selectAll" type="checkbox" /> Επιλογή Όλων</label>
                <form id="bulkForm" style="margin-top:8px;">`;
    stores.forEach((s,i) => {
        html += `<label style="display:flex;justify-content:space-between;padding:6px 0;">
                    <span>${escapeHtml(s.name)}</span>
                    <input type="checkbox" name="storeToDelete" value="${i}" />
                 </label>`;
    });
    html += `<div class="row"><button type="submit">Διαγραφή Επιλεγμένων</button><button type="button" onclick="closePopUp()">Άκυρο</button></div></form>`;

    openPopUpWindow(html);

    document.getElementById('selectAll').addEventListener('change', function() {
        document.querySelectorAll('input[name="storeToDelete"]').forEach(cb => cb.checked = this.checked);
    });

    document.getElementById('bulkForm').onsubmit = function(e) {
        e.preventDefault();
        const selected = Array.from(document.querySelectorAll('input[name="storeToDelete"]:checked')).map(i => parseInt(i.value,10));
        if (selected.length === 0) { alert('Δεν επιλέχθηκε κάτι.'); return; }
        stores = stores.filter((_, idx) => !selected.includes(idx));
        saveStoresToLocalStorage();
        renderStores();
        closePopUp();
        alert('Τα επιλεγμένα καταστήματα διαγράφηκαν.');
    };
}

/* ----------------- Reservation page navigation & rendering ----------------- */
function goToReservationPage(storeIndex) {
    localStorage.setItem('currentStoreIndex', storeIndex.toString());
    window.location.href = 'reservation.html';
}

function backToStores() {
    localStorage.removeItem('currentStoreIndex');
    window.location.href = 'home.html';
}






function renderReservationPage(storeIndex) {
    const header = document.getElementById('reservationHeader');
    const container = document.getElementById('tableContainer');

    if (!header || !container) return;

    const store = stores[storeIndex];
    if (!store) { alert('Το κατάστημα δεν βρέθηκε.'); window.location.href = 'home.html'; return; }

    const free = store.tables.filter(t => t.status === 'free').length;
    const booked = store.tables.length - free;
	
	
	
	
	
    header.innerHTML = `
        <div>
            <h3>${escapeHtml(store.name)}</h3>
            <div class="reservation-summary">${store.tables.length} τραπέζια — ${free} ελεύθερα • ${booked} κρατημένα</div>
        </div>
       
    `;

    container.innerHTML = '';
    store.tables.forEach(table => {
        const tile = document.createElement('div');
        tile.className = `table ${table.status}`;
        tile.innerHTML = `
            <div class="table-icon">
                ${tableIconSvg()}
            </div>
            <div class="label">Τ${table.id}</div>
            <div class="sub">${table.status === 'free' ? 'Ελεύθερο' : 'Κρατημένο'}</div>
        `;
        tile.onclick = () => openTablePopup(storeIndex, table.id);
        container.appendChild(tile);
    });
}

/* ---------- Table popup: new booking / view / modify / cancel ---------- */
function openTablePopup(storeIndex, tableId) {
    const store = stores[storeIndex];
    const table = store.tables.find(t => t.id === tableId);
    if (!table) return;

    if (table.status === 'free') {
        const content = `
            <h3>Κράτηση — Τ${tableId}</h3>
            <form id="bookingForm">
                <label>Όνομα</label><input id="b_name" required />
                <label>Τηλέφωνο</label><input id="b_phone" required />
                <label>Ημερομηνία</label><input id="b_date" type="date" required />
                <label>Ώρα</label><input id="b_time" type="time" required />
                <label>Άτομα</label><input id="b_num" type="number" min="1" value="2" required />
                <div class="row">
                    <button type="submit">Καταχώρηση</button>
                    <button type="button" onclick="closePopUp()">Άκυρο</button>
                </div>
            </form>
        `;
        openPopUpWindow(content);

        document.getElementById('bookingForm').onsubmit = function(e) {
            e.preventDefault();
            const booking = {
                name: document.getElementById('b_name').value.trim(),
                phone: document.getElementById('b_phone').value.trim(),
                date: document.getElementById('b_date').value,
                time: document.getElementById('b_time').value,
                numPeople: document.getElementById('b_num').value
            };
            table.status = 'booked';
            table.booking = booking;
            saveStoresToLocalStorage();
            closePopUp();
            renderReservationPage(storeIndex);
            alert('Η κράτηση ολοκληρώθηκε!');
        };
    } else {
        const bk = table.booking || {};
        const content = `
            <h3>Προβολή Κράτησης — Τ${tableId}</h3>
            <p><strong>Όνομα:</strong> ${escapeHtml(bk.name || '')}</p>
            <p><strong>Τηλέφωνο:</strong> ${escapeHtml(bk.phone || '')}</p>
            <p><strong>Ημέρα:</strong> ${escapeHtml(bk.date || '')} ${escapeHtml(bk.time || '')}</p>
            <p><strong>Άτομα:</strong> ${escapeHtml(String(bk.numPeople || ''))}</p>
            <div class="row">
                <button onclick="cancelBooking(${storeIndex}, ${tableId})">Ακύρωση Κράτησης</button>
                <button onclick="modifyBooking(${storeIndex}, ${tableId})">Τροποποίηση</button>
            </div>
            <div style="margin-top:8px;"><button onclick="closePopUp()">Κλείσιμο</button></div>
        `;
        openPopUpWindow(content);
    }
}

function cancelBooking(storeIndex, tableId) {
    if (!currentUser) { alert('Πρέπει να συνδεθείτε για να ακυρώσετε κρατήσεις.'); return; }
    const store = stores[storeIndex];
    const table = store.tables.find(t => t.id === tableId);
    if (!table) return;
    if (!confirm('Θέλεις σίγουρα να ακυρώσεις την κράτηση;')) return;
    table.status = 'free';
    table.booking = null;
    saveStoresToLocalStorage();
    closePopUp();
    renderReservationPage(storeIndex);
    alert('Η κράτηση ακυρώθηκε.');
}

function modifyBooking(storeIndex, tableId) {
    const store = stores[storeIndex];
    const table = store.tables.find(t => t.id === tableId);
    if (!table || table.status !== 'booked') return;
    const bk = table.booking || {};
    const content = `
        <h3>Τροποποίηση — Τ${tableId}</h3>
        <form id="modifyForm">
            <label>Όνομα</label><input id="m_name" value="${escapeHtml(bk.name || '')}" required />
            <label>Τηλέφωνο</label><input id="m_phone" value="${escapeHtml(bk.phone || '')}" required />
            <label>Ημερομηνία</label><input id="m_date" type="date" value="${escapeHtml(bk.date || '')}" required />
            <label>Ώρα</label><input id="m_time" type="time" value="${escapeHtml(bk.time || '')}" required />
            <label>Άτομα</label><input id="m_num" type="number" min="1" value="${escapeHtml(String(bk.numPeople || ''))}" required />
            <div class="row">
                <button type="submit">Αποθήκευση</button>
                <button type="button" onclick="closePopUp()">Άκυρο</button>
            </div>
        </form>
    `;
    openPopUpWindow(content);

    document.getElementById('modifyForm').onsubmit = function(e) {
        e.preventDefault();
        bk.name = document.getElementById('m_name').value.trim();
        bk.phone = document.getElementById('m_phone').value.trim();
        bk.date = document.getElementById('m_date').value;
        bk.time = document.getElementById('m_time').value;
        bk.numPeople = document.getElementById('m_num').value;
        saveStoresToLocalStorage();
        closePopUp();
        renderReservationPage(storeIndex);
        alert('Οι αλλαγές αποθηκεύτηκαν.');
    };
}

/* ----------------- Popup utilities ----------------- */
function openPopUpWindow(content) {
    closePopUp(); // ensure single popup
    const pop = document.createElement('div');
    pop.className = 'popup';
    pop.innerHTML = content;
    document.body.appendChild(pop);
}

function closePopUp() {
    const p = document.querySelector('.popup');
    if (p) p.remove();
}

/* ----------------- Utilities ----------------- */
function escapeHtml(text) {
    if (text === null || text === undefined) return '';
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

function tableIconSvg() {
    return `
    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect x="1.5" y="3.5" width="21" height="5" rx="1.2" fill="white" opacity="0.04"/>
        <path d="M3 6.5v10a1 1 0 0 0 1 1h1v3a.5.5 0 0 0 1 0v-3h10v3a.5.5 0 0 0 1 0v-3h1a1 1 0 0 0 1-1v-10" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M3 9.5h18" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
    </svg>
    `;
}
