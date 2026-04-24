// Configuration
let dbConfig = {
    host: 'db',
    port: 5432,
    name: 'bankdb',
    user: 'bankuser',
    password: 'bankpass123'
};

// Load configuration from localStorage
function loadConfiguration() {
    const saved = localStorage.getItem('dbConfig');
    if (saved) {
        const config = JSON.parse(saved);
        dbConfig.host = config.host;
        dbConfig.port = config.port;
        dbConfig.name = config.name;
        dbConfig.user = config.user;
        dbConfig.password = config.password;
    }
    document.getElementById('dbHostInput').value = dbConfig.host;
    document.getElementById('dbPortInput').value = dbConfig.port;
}

// Update configuration
function updateConfiguration() {
    dbConfig.host = document.getElementById('dbHostInput').value || 'db';
    dbConfig.port = parseInt(document.getElementById('dbPortInput').value) || 5432;
    checkHealth();
}

// Health check and status update
async function checkHealth() {
    try {
        const response = await fetch('/api/health', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ dbConfig })
        });

        const data = await response.json();
        updateUI(data.health);
        updateTimestamp(data.timestamp);
    } catch (err) {
        console.error('Health check failed:', err);
        updateUIError();
    }
}

// Update UI with health data
function updateUI(health) {
    // Webserver
    updateNodeStatus('webserver', health.webserver);

    // Database
    updateNodeStatus('database', health.database);

    // Switch is always up for this demo
    updateNodeStatus('switch', { status: 'up', latency: 0 });

    // Update connection lines based on service states
    updateConnectionLines(health);

    // Update system status banner
    updateSystemStatus(health);
}

function updateNodeStatus(nodeType, status) {
    const node = document.getElementById(nodeType + 'Node');
    const badge = document.getElementById(nodeType + 'Badge');
    const statusText = document.getElementById(nodeType + 'Status');
    const statusNodeText = node.querySelector('.node-status');
    const statusBadge = node.querySelector('.status-badge');
    const statusBadgeText = node.querySelector('.status-badge-text');
    const warningRing = node.querySelector('.node-warning-ring');
    const latencyText = document.getElementById(nodeType + 'Latency');
    const hostText = document.getElementById(nodeType + 'Host');

    if (status.status === 'up') {
        // Green glow
        const glow = node.querySelector('.node-glow');
        glow.classList.remove('warning');
        const nodeBg = node.querySelector('.node-bg');
        nodeBg.classList.remove('offline');

        // Change icon color back to green
        const icons = node.querySelectorAll('circle, ellipse, rect, path');
        icons.forEach(icon => {
            if (icon.getAttribute('stroke')) {
                icon.setAttribute('stroke', '#00ff88');
            }
        });

        badge.classList.remove('offline');
        badge.classList.add('online');
        badge.textContent = 'ONLINE';
        statusText.textContent = 'Healthy';
        latencyText.textContent = status.latency + ' ms';

        // Update inline status
        statusNodeText.textContent = '●UP';
        statusNodeText.classList.remove('error');
        warningRing.style.display = 'none';
    } else {
        // Grey out node and add warning
        const glow = node.querySelector('.node-glow');
        glow.classList.add('warning');
        const nodeBg = node.querySelector('.node-bg');
        nodeBg.classList.add('offline');

        // Change icon color to grey
        const icons = node.querySelectorAll('circle, ellipse, rect, path');
        icons.forEach(icon => {
            if (icon.getAttribute('stroke')) {
                icon.setAttribute('stroke', '#888888');
            }
        });

        badge.classList.remove('online');
        badge.classList.add('offline');
        badge.textContent = 'OFFLINE';
        statusText.textContent = 'Unavailable';
        latencyText.textContent = '--';

        // Update inline status
        statusNodeText.textContent = '●DOWN';
        statusNodeText.classList.add('error');
        warningRing.style.display = 'block';
    }

    // Update host info for database
    if (nodeType === 'database') {
        hostText.textContent = dbConfig.host + ':' + dbConfig.port;
    }
}

function updateConnectionLines(health) {
    const webDown = health.webserver.status === 'down';
    const dbDown = health.database.status === 'down';

    // Line between Webserver and Switch
    const lineWD = document.getElementById('lineWD');
    if (webDown) {
        lineWD.style.stroke = '#ff4444';
        lineWD.style.filter = 'drop-shadow(0 0 8px rgba(255, 68, 68, 0.8))';
    } else {
        lineWD.style.stroke = '#00ff88';
        lineWD.style.filter = 'drop-shadow(0 0 8px rgba(0, 255, 136, 0.6))';
    }

    // Line between Switch and Database
    const lineDB = document.getElementById('lineDB');
    if (dbDown) {
        lineDB.style.stroke = '#ff4444';
        lineDB.style.filter = 'drop-shadow(0 0 8px rgba(255, 68, 68, 0.8))';
    } else {
        lineDB.style.stroke = '#00ff88';
        lineDB.style.filter = 'drop-shadow(0 0 8px rgba(0, 255, 136, 0.6))';
    }
}

function updateSystemStatus(health) {
    const banner = document.getElementById('systemStatusBanner');
    const statusText = document.getElementById('systemStatusText');

    const webDown = health.webserver.status === 'down';
    const dbDown = health.database.status === 'down';

    if (webDown || dbDown) {
        banner.classList.add('error');
        if (webDown && dbDown) {
            statusText.textContent = '✗ WEBSERVER AND DATABASE OFFLINE';
        } else if (webDown) {
            statusText.textContent = '✗ WEBSERVER OFFLINE';
        } else {
            statusText.textContent = '✗ DATABASE OFFLINE';
        }
    } else {
        banner.classList.remove('error');
        statusText.textContent = '✓ ALL SYSTEMS ONLINE';
    }
}

function updateUIError() {
    document.getElementById('webserverStatus').textContent = 'Unknown';
    document.getElementById('databaseStatus').textContent = 'Unknown';
}

function updateTimestamp(timestamp) {
    const date = new Date(timestamp);
    const timeStr = date.toLocaleTimeString();
    document.getElementById('timestamp').textContent = timeStr;
}


// Initialize on page load
window.addEventListener('load', () => {
    loadConfiguration();
    checkHealth();
    // Check every 5 seconds
    setInterval(checkHealth, 5000);
});
