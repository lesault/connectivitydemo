// Load saved settings on page load
window.addEventListener('load', () => {
    loadSettings();
    testCurrentConnection();
});

function loadSettings() {
    const dbConfig = localStorage.getItem('dbConfig');
    if (dbConfig) {
        const config = JSON.parse(dbConfig);
        document.getElementById('dbHost').value = config.host || 'db';
        document.getElementById('dbPort').value = config.port || '5432';
        document.getElementById('dbName').value = config.name || 'bankdb';
        document.getElementById('dbUser').value = config.user || 'bankuser';
        document.getElementById('dbPassword').value = config.password || 'bankpass123';
    }
}

function togglePasswordVisibility() {
    const input = document.getElementById('dbPassword');
    const button = event.target;

    if (input.type === 'password') {
        input.type = 'text';
        button.textContent = '🙈';
    } else {
        input.type = 'password';
        button.textContent = '👁️';
    }
}

function clearMessages() {
    document.getElementById('settingsError').style.display = 'none';
    document.getElementById('settingsSuccess').style.display = 'none';
}

function showError(message) {
    const errorMsg = document.getElementById('settingsError');
    errorMsg.textContent = message;
    errorMsg.style.display = 'block';
    document.getElementById('settingsSuccess').style.display = 'none';
}

function showSuccess(message) {
    const successMsg = document.getElementById('settingsSuccess');
    successMsg.textContent = message;
    successMsg.style.display = 'block';
    document.getElementById('settingsError').style.display = 'none';
}

function updateStatusBox(success, message) {
    const statusBox = document.getElementById('statusBox');
    if (success) {
        statusBox.className = 'status-success';
        statusBox.innerHTML = '<p>✓ Connection Successful</p><p class="status-detail">' + message + '</p>';
    } else {
        statusBox.className = 'status-error';
        statusBox.innerHTML = '<p>✗ Connection Failed</p><p class="status-detail">' + message + '</p>';
    }
}

function testCurrentConnection() {
    const config = {
        host: document.getElementById('dbHost').value || 'db',
        port: document.getElementById('dbPort').value || '5432',
        name: document.getElementById('dbName').value || 'bankdb',
        user: document.getElementById('dbUser').value || 'bankuser',
        password: document.getElementById('dbPassword').value || 'bankpass123'
    };

    fetch('/api/test-db', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(config)
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            updateStatusBox(true, 'Connected to ' + config.host + ':' + config.port);
        } else {
            updateStatusBox(false, data.message || 'Could not connect to database');
        }
    })
    .catch(err => {
        updateStatusBox(false, 'Connection error: ' + err.message);
    });
}

function testDatabaseConnection() {
    clearMessages();
    const testButton = event.target;
    testButton.disabled = true;
    testButton.textContent = 'Testing...';

    const config = {
        host: document.getElementById('dbHost').value || 'db',
        port: document.getElementById('dbPort').value || '5432',
        name: document.getElementById('dbName').value || 'bankdb',
        user: document.getElementById('dbUser').value || 'bankuser',
        password: document.getElementById('dbPassword').value || 'bankpass123'
    };

    // Validate inputs
    if (!config.host.trim()) {
        showError('Database host is required');
        testButton.disabled = false;
        testButton.textContent = 'Test Connection';
        return;
    }

    if (!config.port || config.port < 1 || config.port > 65535) {
        showError('Database port must be between 1 and 65535');
        testButton.disabled = false;
        testButton.textContent = 'Test Connection';
        return;
    }

    fetch('/api/test-db', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(config)
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showSuccess('✓ Database connection successful! You can now save these settings.');
            updateStatusBox(true, 'Connected to ' + config.host + ':' + config.port);
        } else {
            showError('✗ Connection failed: ' + (data.message || 'Unknown error'));
            updateStatusBox(false, data.message || 'Connection failed');
        }
    })
    .catch(err => {
        showError('✗ Connection error: ' + err.message);
        updateStatusBox(false, err.message);
    })
    .finally(() => {
        testButton.disabled = false;
        testButton.textContent = 'Test Connection';
    });
}

function saveAndRestartConfiguration() {
    clearMessages();

    const config = {
        host: document.getElementById('dbHost').value || 'db',
        port: document.getElementById('dbPort').value || '5432',
        name: document.getElementById('dbName').value || 'bankdb',
        user: document.getElementById('dbUser').value || 'bankuser',
        password: document.getElementById('dbPassword').value || 'bankpass123'
    };

    // Validate inputs
    if (!config.host.trim()) {
        showError('Database host is required');
        return;
    }

    if (!config.port || config.port < 1 || config.port > 65535) {
        showError('Database port must be between 1 and 65535');
        return;
    }

    // Save to localStorage
    localStorage.setItem('dbConfig', JSON.stringify(config));

    // Call restart endpoint
    const restartButton = event.target;
    restartButton.disabled = true;
    restartButton.textContent = 'Restarting...';

    fetch('/api/restart', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(config)
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showSuccess('✓ Configuration saved! Application is restarting with new database connection...');
            updateStatusBox(true, 'Restart initiated. The app will reconnect to ' + config.host + ':' + config.port);
            setTimeout(() => {
                window.location.reload();
            }, 3000);
        } else {
            showError('Configuration saved but restart failed: ' + (data.message || 'Unknown error'));
            restartButton.disabled = false;
            restartButton.textContent = 'Save & Restart';
        }
    })
    .catch(err => {
        showError('Configuration saved. Please restart the Docker container manually: docker-compose restart bank-app');
        restartButton.disabled = false;
        restartButton.textContent = 'Save & Restart';
    });
}
