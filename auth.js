document.addEventListener('DOMContentLoaded', () => {
    const USERS_KEY = 'forum_users';
    const SESSION_KEY = 'forum_session';

    const registerForm = document.getElementById('register-form');
    const loginForm = document.getElementById('login-form');
    const messageEl = document.getElementById('message');
    const userStatusEl = document.getElementById('user-status');
    
    // --- Funkcje pomocnicze ---
    const getUsers = () => {
        let users = JSON.parse(localStorage.getItem(USERS_KEY)) || [];
        // Ensure default admin exists
        const adminExists = users.find(u => u.username === 'admin');
        if (!adminExists) {
            const defaultAdmin = {
                username: 'admin',
                password: 'admin123',
                isAdmin: true,
                rank: null,
                rankExperience: 0,
                plnBalance: 0,
                satoshiBalance: 0
            };
            users.push(defaultAdmin);
            saveUsers(users);
        }
        return users;
    };
    const saveUsers = (users) => localStorage.setItem(USERS_KEY, JSON.stringify(users));
    const getSession = () => JSON.parse(sessionStorage.getItem(SESSION_KEY));
    const saveSession = (session) => sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    const clearSession = () => sessionStorage.removeItem(SESSION_KEY);

    // --- Funkcja do pobierania rangi na podstawie poziomu ---
    function getRankFromLevel(level) {
        if (level >= 100) return 'Legenda';
        if (level >= 80) return 'Mistrz';
        if (level >= 60) return 'Ekspert';
        if (level >= 40) return 'Zaawansowany';
        if (level >= 20) return 'Średniozaawansowany';
        if (level >= 10) return 'Początkujący';
        return 'Nowicjusz';
    }

    // --- Logika Rejestracji ---
    if (registerForm) {
        registerForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;
            
            if (!username || !password) {
                messageEl.textContent = "Nazwa użytkownika i hasło są wymagane.";
                messageEl.style.color = 'red';
                return;
            }

            const users = getUsers();
            const userExists = users.find(user => user.username === username);

            if (userExists) {
                messageEl.textContent = "Użytkownik o tej nazwie już istnieje.";
                messageEl.style.color = 'red';
            } else {
                // Domyślnie pierwszy zarejestrowany użytkownik jest adminem
                const isAdmin = users.length === 0;
                const newUser = { 
                    username, 
                    password, // W prawdziwej aplikacji hasła powinny być hashowane!
                    isAdmin,
                    rank: null,
                    rankExperience: 0,
                    plnBalance: 1000, // Default for casino
                    satoshiBalance: 0
                };
                users.push(newUser);
                saveUsers(users);
                messageEl.textContent = "Rejestracja pomyślna! Możesz się teraz zalogować.";
                messageEl.style.color = 'green';
                setTimeout(() => {
                    window.location.href = 'login.html';
                }, 1500);
            }
        });
    }

    // --- Logika Logowania ---
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;
            const users = getUsers();
            const user = users.find(u => u.username === username && u.password === password);

            if (user) {
                saveSession({ username: user.username, isAdmin: user.isAdmin });
                messageEl.textContent = "Logowanie pomyślne! Przekierowywanie...";
                messageEl.style.color = 'green';
                setTimeout(() => {
                    window.location.href = 'index.html';
                }, 1000);
            } else {
                messageEl.textContent = "Nieprawidłowa nazwa użytkownika lub hasło.";
                messageEl.style.color = 'red';
            }
        });
    }

    // --- Zarządzanie stanem logowania na wszystkich stronach ---
    if (userStatusEl) {
        const session = getSession();
        if (session) {
            const users = getUsers();
            const currentUser = users.find(u => u.username === session.username);
            const experience = currentUser ? (currentUser.experience || currentUser.rankExperience || 0) : 0;
            const level = Math.floor(experience / 100) + 1; // Level starts at 1

            let adminLink = '';
            if (session.isAdmin) {
                const currentPath = window.location.pathname;
                const adminHref = currentPath.includes('/b/') ? '../admin.html' : 'admin.html';
                adminLink = ` | <a href="${adminHref}">Panel Admina</a>`;
            }
            const rank = currentUser && currentUser.rank ? currentUser.rank : getRankFromLevel(level);

            userStatusEl.innerHTML = `
                Witaj, <strong>${session.username}</strong> (Poziom ${level}, ${rank})!
                <a href="#" id="logout-btn">Wyloguj</a>
                ${adminLink}
            `;
            
            const logoutBtn = document.getElementById('logout-btn');
            if(logoutBtn) {
                logoutBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    clearSession();
                    window.location.reload();
                });
            }
        } else {
            userStatusEl.innerHTML = `
                <a href="login.html">Zaloguj się</a> | 
                <a href="register.html">Zarejestruj się</a>
            `;
        }
    }

    // Obsługa przełączania motywu (dla admin.html)
    const themeToggleBtn = document.getElementById('theme-toggle');
    const currentTheme = localStorage.getItem('theme');

    if (currentTheme) {
        document.body.classList.add(currentTheme);
    } else {
        document.body.classList.add('light-theme');
    }

    if (themeToggleBtn) {
        themeToggleBtn.addEventListener('click', () => {
            if (document.body.classList.contains('dark-theme')) {
                document.body.classList.remove('dark-theme');
                document.body.classList.add('light-theme');
                localStorage.setItem('theme', 'light-theme');
                themeToggleBtn.textContent = '🌙';
            } else {
                document.body.classList.remove('light-theme');
                document.body.classList.add('dark-theme');
                localStorage.setItem('theme', 'dark-theme');
                themeToggleBtn.textContent = '☀️';
            }
        });
        if (document.body.classList.contains('dark-theme')) {
            themeToggleBtn.textContent = '☀️';
        } else {
            themeToggleBtn.textContent = '🌙';
        }
    }

        // --- Logika Panelu Administratora ---
    // Admin panel logic has been moved to admin.js for better separation of concerns
    // The admin.html page now uses admin.js exclusively
});
