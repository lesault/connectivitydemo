document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const errorMsg = document.getElementById('errorMessage');
    const successMsg = document.getElementById('successMessage');
    const loginButton = document.querySelector('.login-button');

    // Clear previous messages
    errorMsg.classList.remove('show');
    successMsg.classList.remove('show');

    // Disable button during request
    loginButton.disabled = true;
    loginButton.classList.add('loading');

    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (response.ok && data.success) {
            successMsg.textContent = 'Login successful! Retrieving account details...';
            successMsg.classList.add('show');

            // Store user data
            localStorage.setItem('user', JSON.stringify(data.user));

            // Show account details after short delay
            setTimeout(() => {
                showAccountDetails(data.user);
            }, 500);
        } else if (data.error === 'database_unavailable') {
            errorMsg.textContent = data.message;
            errorMsg.classList.add('show');
            errorMsg.classList.add('maintenance');
        } else {
            errorMsg.textContent = data.error || 'Login failed. Please try again.';
            errorMsg.classList.add('show');
        }
    } catch (err) {
        console.error('Login error:', err);
        errorMsg.textContent = 'Unable to connect to server. Please try again.';
        errorMsg.classList.add('show');
    } finally {
        loginButton.disabled = false;
        loginButton.classList.remove('loading');
    }
});

function showAccountDetails(user) {
    // Hide login form
    document.querySelector('.login-box').style.display = 'none';

    // Show account details
    const accountDetails = document.getElementById('accountDetails');
    accountDetails.style.display = 'block';

    // Populate account information
    document.getElementById('welcomeName').textContent = user.username;
    document.getElementById('accountHolder').textContent = user.username;
    document.getElementById('accountNumber').textContent = formatAccountNumber(user.accountNumber);
    document.getElementById('accountType').textContent = user.accountType;
    document.getElementById('balance').textContent = user.balance;
    document.getElementById('accountEmail').textContent = user.email;

    // Scroll to top
    window.scrollTo(0, 0);
}

function logout() {
    // Clear stored data
    localStorage.removeItem('user');

    // Reset form
    document.getElementById('loginForm').reset();
    document.getElementById('errorMessage').classList.remove('show');
    document.getElementById('successMessage').classList.remove('show');

    // Show login form again
    document.querySelector('.login-box').style.display = 'block';
    document.getElementById('accountDetails').style.display = 'none';

    // Scroll to top
    window.scrollTo(0, 0);
}

function formatAccountNumber(accountNumber) {
    // Format as XXXX-XXXX-XXXX-XXXX
    if (accountNumber.length === 10) {
        return accountNumber.substring(0, 4) + '-' + accountNumber.substring(4);
    }
    return accountNumber;
}

// Settings Modal Functions
function openSettings() {
    const modal = document.getElementById('settingsModal');
    modal.style.display = 'flex';

    // Load saved settings
    const dbConfig = localStorage.getItem('dbConfig');
    if (dbConfig) {
        const config = JSON.parse(dbConfig);
        document.getElementById('dbHost').value = config.host || 'db';
        document.getElementById('dbPort').value = config.port || '5432';
        document.getElementById('dbName').value = config.name || 'bankdb';
        document.getElementById('dbUser').value = config.user || 'bankuser';
        document.getElementById('dbPassword').value = config.password || '';
    } else {
        // Default values
        document.getElementById('dbHost').value = 'db';
        document.getElementById('dbPort').value = '5432';
        document.getElementById('dbName').value = 'bankdb';
        document.getElementById('dbUser').value = 'bankuser';
        document.getElementById('dbPassword').value = '';
    }

    clearSettingsMessages();
}

function closeSettings() {
    document.getElementById('settingsModal').style.display = 'none';
    clearSettingsMessages();
}

function clearSettingsMessages() {
    document.getElementById('settingsError').style.display = 'none';
    document.getElementById('settingsSuccess').style.display = 'none';
    document.getElementById('settingsError').textContent = '';
    document.getElementById('settingsSuccess').textContent = '';
}

function saveConfiguration() {
    const config = {
        host: document.getElementById('dbHost').value || 'db',
        port: document.getElementById('dbPort').value || '5432',
        name: document.getElementById('dbName').value || 'bankdb',
        user: document.getElementById('dbUser').value || 'bankuser',
        password: document.getElementById('dbPassword').value || ''
    };

    // Validate inputs
    if (!config.host.trim()) {
        showSettingsError('Database host is required');
        return;
    }

    if (!config.port || config.port < 1 || config.port > 65535) {
        showSettingsError('Database port must be between 1 and 65535');
        return;
    }

    // Save to localStorage
    localStorage.setItem('dbConfig', JSON.stringify(config));

    showSettingsSuccess('Configuration saved! Please restart the application container for changes to take effect.');

    setTimeout(() => {
        closeSettings();
    }, 2000);
}

function testDatabaseConnection() {
    const errorMsg = document.getElementById('settingsError');
    const successMsg = document.getElementById('settingsSuccess');
    const testButton = event.target;

    // Disable button
    testButton.disabled = true;
    testButton.textContent = 'Testing...';

    const config = {
        host: document.getElementById('dbHost').value || 'db',
        port: document.getElementById('dbPort').value || '5432',
        name: document.getElementById('dbName').value || 'bankdb',
        user: document.getElementById('dbUser').value || 'bankuser',
        password: document.getElementById('dbPassword').value || ''
    };

    // Call test endpoint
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
            showSettingsSuccess('Database connection successful! ✓');
        } else {
            showSettingsError('Database connection failed: ' + (data.message || 'Unknown error'));
        }
    })
    .catch(err => {
        showSettingsError('Connection test error: ' + err.message);
    })
    .finally(() => {
        testButton.disabled = false;
        testButton.textContent = 'Test Connection';
    });
}

function showSettingsError(message) {
    const errorMsg = document.getElementById('settingsError');
    errorMsg.textContent = message;
    errorMsg.style.display = 'block';
    document.getElementById('settingsSuccess').style.display = 'none';
}

function showSettingsSuccess(message) {
    const successMsg = document.getElementById('settingsSuccess');
    successMsg.textContent = message;
    successMsg.style.display = 'block';
    document.getElementById('settingsError').style.display = 'none';
}

// Close modal when clicking outside
window.addEventListener('click', (event) => {
    const modal = document.getElementById('settingsModal');
    if (event.target === modal) {
        closeSettings();
    }
});

// Check if user was previously logged in
window.addEventListener('load', () => {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
        showAccountDetails(JSON.parse(savedUser));
    }
});
