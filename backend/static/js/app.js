const API_BASE = '/api';

// State
let currentUser = null;
let pollInterval = null;

// DOM Elements
const loginScreen = document.getElementById('login-screen');
const dashboardScreen = document.getElementById('dashboard-screen');
const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');
const userDisplay = document.getElementById('user-display');
const logoutBtn = document.getElementById('logout-btn');
const liveFeed = document.getElementById('live-feed');

// Stats Elements
const stats = {
    autrin: {
        present: document.getElementById('autrin-present'),
        absent: document.getElementById('autrin-absent')
    },
    dolo: {
        present: document.getElementById('dolo-present'),
        absent: document.getElementById('dolo-absent')
    }
};

// Event Listeners
loginForm.addEventListener('submit', handleLogin);
logoutBtn.addEventListener('click', handleLogout);

// Functions
async function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;

    loginError.textContent = 'Verifying...';

    try {
        const res = await fetch(`${API_BASE}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        const data = await res.json();

        if (data.success) {
            currentUser = data.user;
            showDashboard();
        } else {
            loginError.textContent = data.message || 'Login failed';
        }
    } catch (err) {
        loginError.textContent = 'Network error. Check connection.';
        console.error(err);
    }
}

function handleLogout() {
    currentUser = null;
    stopPolling();
    showLogin();
}

function showDashboard() {
    loginScreen.classList.remove('active');
    dashboardScreen.classList.add('active');
    userDisplay.textContent = currentUser.username;
    startPolling();
}

function showLogin() {
    dashboardScreen.classList.remove('active');
    loginScreen.classList.add('active');
    loginForm.reset();
    loginError.textContent = '';
}

function startPolling() {
    // Initial fetch
    fetchCapture();
    // Poll every 1 second
    pollInterval = setInterval(fetchCapture, 1000);
}

function stopPolling() {
    if (pollInterval) {
        clearInterval(pollInterval);
        pollInterval = null;
    }
}

async function fetchCapture() {
    try {
        const res = await fetch(`${API_BASE}/capture`);
        const data = await res.json();

        if (data.success) {
            // Update Image
            liveFeed.src = data.image;

            // Update Stats
            updateStat(stats.autrin.present, data.counts.autrin_present);
            updateStat(stats.autrin.absent, data.counts.autrin_absent);
            updateStat(stats.dolo.present, data.counts.dolo_present);
            updateStat(stats.dolo.absent, data.counts.dolo_absent);
        }
    } catch (err) {
        console.error("Polling error:", err);
    }
}

function updateStat(element, newValue) {
    // Only animate if value changes
    if (element.textContent != newValue) {
        element.style.transform = 'scale(1.2)';
        element.style.color = '#fff';
        setTimeout(() => {
            element.textContent = newValue;
            element.style.transform = 'scale(1)';
            element.style.color = ''; // Reset to class color
        }, 200);
    }
}
