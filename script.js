document.addEventListener('DOMContentLoaded', () => {
    // Obsługa ukrytych boardów
    document.addEventListener('keydown', (event) => {
        if (event.ctrlKey && event.key === 'q') {
            event.preventDefault();
            const hiddenContainer = document.getElementById('hidden-boards-container');
            if (hiddenContainer) {
                // Check user level
                const session = JSON.parse(sessionStorage.getItem('forum_session'));
                if (session) {
                    const users = JSON.parse(localStorage.getItem('forum_users')) || [];
                    const currentUser = users.find(u => u.username === session.username);
                    const experience = currentUser ? (currentUser.experience || currentUser.rankExperience || 0) : 0;
                    const level = Math.floor(experience / 100) + 1;
                    if (level >= 100) {
                        hiddenContainer.classList.toggle('visible');
                    } else {
                        alert(`Potrzebujesz poziomu 100, aby zobaczyć ukryte boardy. Twój poziom: ${level}`);
                    }
                } else {
                    alert('Musisz być zalogowany, aby zobaczyć ukryte boardy.');
                }
            }
        }
    });

    // Obsługa edycji i usuwania boardów
    const setupBoardActions = () => {
        document.querySelectorAll('.post-actions .edit-btn').forEach(button => {
            button.addEventListener('click', (e) => {
                const postElement = e.target.closest('.post');
                const boardName = postElement.dataset.board;
                handleEditBoard(boardName, postElement);
            });
        });

        document.querySelectorAll('.post-actions .delete-btn').forEach(button => {
            button.addEventListener('click', (e) => {
                const postElement = e.target.closest('.post');
                const boardName = postElement.dataset.board;
                handleDeleteBoard(boardName, postElement);
            });
        });
    };

    const handleEditBoard = async (boardName, postElement) => {
        const currentContent = postElement.querySelector('.post-content a').textContent;
        const newContent = await showPrompt(`Edytuj treść dla boardu ${boardName}:`, currentContent);
        if (newContent !== null && newContent.trim() !== '') {
            // Update in localStorage (if we were storing content)
            // For now, just update the displayed text
            postElement.querySelector('.post-content a').textContent = newContent;
            // Optionally, update the href if the board name changes
            // postElement.querySelector('.post-content a').href = `b/${boardName}.html`;
            showNotification('Board zaktualizowany', 'success');
        }
    };

    const handleDeleteBoard = async (boardName, postElement) => {
        const confirmed = await showConfirm(`Czy na pewno chcesz usunąć board ${boardName}?`);
        if (confirmed) {
            postElement.remove();
            // Optionally, remove from localStorage or a backend
            showNotification('Board usunięty', 'success');
        }
    };

    // Obsługa przełączania motywu
    const themeToggleBtn = document.getElementById('theme-toggle');
    const moonIcon = document.getElementById('moon-icon');
    const sunIcon = document.getElementById('sun-icon');
    const currentTheme = localStorage.getItem('theme');

    // Funkcja do aktualizacji ikon
    const updateThemeIcon = (isDark) => {
        if (moonIcon && sunIcon) {
            if (isDark) {
                moonIcon.style.display = 'none';
                sunIcon.style.display = 'block';
            } else {
                moonIcon.style.display = 'block';
                sunIcon.style.display = 'none';
            }
        }
    };

    // Funkcja do przełączania motywu
    const toggleTheme = () => {
        const isDark = document.body.classList.contains('dark-theme');
        
        if (isDark) {
            document.body.classList.remove('dark-theme');
            localStorage.setItem('theme', 'light-theme');
            updateThemeIcon(false);
            console.log('Switched to light theme');
        } else {
            document.body.classList.add('dark-theme');
            localStorage.setItem('theme', 'dark-theme');
            updateThemeIcon(true);
            console.log('Switched to dark theme');
        }
    };

    // Apply saved theme on load
    if (currentTheme === 'dark-theme') {
        document.body.classList.add('dark-theme');
        updateThemeIcon(true);
    } else {
        updateThemeIcon(false);
    }

    if (themeToggleBtn) {
        console.log('Theme toggle button found');
        themeToggleBtn.onclick = toggleTheme;
        themeToggleBtn.addEventListener('click', toggleTheme);
    } else {
        console.log('Theme toggle button NOT found');
    }

    // Inicjalizacja
    setupBoardActions();

// Custom Notification System
window.showNotification = function(message, type = 'info', duration = 3000) {
    const container = document.getElementById('notification-container');
    if (!container) return;

    const notification = document.createElement('div');
    notification.className = `notification ${type}`;

    const icons = {
        success: '✅',
        error: '❌',
        info: 'ℹ️',
        warning: '⚠️'
    };

    notification.innerHTML = `
        <span class="notification-icon">${icons[type] || icons.info}</span>
        <span class="notification-message">${message}</span>
        <button class="notification-close">&times;</button>
    `;

    container.appendChild(notification);

    // Auto remove
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease-out forwards';
        setTimeout(() => notification.remove(), 300);
    }, duration);

    // Close button
    notification.querySelector('.notification-close').addEventListener('click', () => {
        notification.style.animation = 'slideOutRight 0.3s ease-out forwards';
        setTimeout(() => notification.remove(), 300);
    });
};

window.showConfirm = function(message) {
    return new Promise((resolve) => {
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';

        overlay.innerHTML = `
            <div class="modal">
                <h3>Potwierdzenie</h3>
                <p>${message}</p>
                <div class="modal-buttons">
                    <button class="btn-cancel">Anuluj</button>
                    <button class="btn-confirm">OK</button>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);

        overlay.querySelector('.btn-confirm').addEventListener('click', () => {
            document.body.removeChild(overlay);
            resolve(true);
        });

        overlay.querySelector('.btn-cancel').addEventListener('click', () => {
            document.body.removeChild(overlay);
            resolve(false);
        });
    });
};

window.showPrompt = function(message, defaultValue = '') {
    return new Promise((resolve) => {
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';

        overlay.innerHTML = `
            <div class="modal">
                <h3>Wprowadź wartość</h3>
                <p>${message}</p>
                <input type="text" value="${defaultValue}" id="modal-input">
                <div class="modal-buttons">
                    <button class="btn-cancel">Anuluj</button>
                    <button class="btn-confirm">OK</button>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);

        const input = overlay.querySelector('#modal-input');
        input.focus();
        input.select();

        overlay.querySelector('.btn-confirm').addEventListener('click', () => {
            document.body.removeChild(overlay);
            resolve(input.value);
        });

        overlay.querySelector('.btn-cancel').addEventListener('click', () => {
            document.body.removeChild(overlay);
            resolve(null);
        });

        // Enter to confirm
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                overlay.querySelector('.btn-confirm').click();
            }
        });
    });
};

window.getRankFromLevel = function(level) {
    if (level >= 100) return 'Legenda';
    if (level >= 80) return 'Mistrz';
    if (level >= 60) return 'Ekspert';
    if (level >= 40) return 'Zaawansowany';
    if (level >= 20) return 'Średniozaawansowany';
    if (level >= 10) return 'Początkujący';
    return 'Nowicjusz';
};

window.showSelectModal = function(message, options, defaultValue = '') {
    return new Promise((resolve) => {
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';

        const optionsHtml = options.map(opt => `<option value="${opt.value}" ${opt.value === defaultValue ? 'selected' : ''}>${opt.label}</option>`).join('');

        overlay.innerHTML = `
            <div class="modal">
                <h3>Wybierz opcję</h3>
                <p>${message}</p>
                <select id="modal-select">${optionsHtml}</select>
                <div class="modal-buttons">
                    <button class="btn-cancel">Anuluj</button>
                    <button class="btn-confirm">OK</button>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);

        overlay.querySelector('.btn-confirm').addEventListener('click', () => {
            const select = overlay.querySelector('#modal-select');
            document.body.removeChild(overlay);
            resolve(select.value);
        });

        overlay.querySelector('.btn-cancel').addEventListener('click', () => {
            document.body.removeChild(overlay);
            resolve(null);
        });
    });
};

window.showEditBoardModal = function(board) {
    return new Promise((resolve) => {
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';

        overlay.innerHTML = `
            <div class="modal" style="max-width: 500px;">
                <h3>Edytuj Board</h3>
                <div style="margin-bottom: 15px;">
                    <label>Nazwa:</label><br>
                    <input type="text" id="edit-name" value="${board.name}" style="width: 100%; padding: 8px; margin-top: 5px;">
                </div>
                <div style="margin-bottom: 15px;">
                    <label>Opis:</label><br>
                    <textarea id="edit-description" rows="3" style="width: 100%; padding: 8px; margin-top: 5px;">${board.description || ''}</textarea>
                </div>
                <div style="margin-bottom: 15px;">
                    <label style="display: flex; align-items: center; gap: 10px; cursor: pointer;">
                        <input type="checkbox" id="edit-hidden" ${board.isHidden ? 'checked' : ''} style="width: 18px; height: 18px;">
                        <span>Ukryty</span>
                    </label>
                </div>
                <div style="margin-bottom: 15px;">
                    <label>Wymagany poziom:</label><br>
                    <input type="number" id="edit-level" value="${board.requiredLevel || 0}" min="0" style="width: 100px; padding: 8px; margin-top: 5px;">
                </div>
                <div class="modal-buttons">
                    <button class="btn-cancel">Anuluj</button>
                    <button class="btn-confirm">Zapisz</button>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);

        overlay.querySelector('.btn-confirm').addEventListener('click', () => {
            const newBoard = {
                name: overlay.querySelector('#edit-name').value.trim(),
                description: overlay.querySelector('#edit-description').value.trim(),
                isHidden: overlay.querySelector('#edit-hidden').checked,
                requiredLevel: parseInt(overlay.querySelector('#edit-level').value) || 0
            };
            document.body.removeChild(overlay);
            resolve(newBoard);
        });

        overlay.querySelector('.btn-cancel').addEventListener('click', () => {
            document.body.removeChild(overlay);
            resolve(null);
        });
    });
};

window.showEditUserModal = function(user) {
    return new Promise((resolve) => {
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';

        overlay.innerHTML = `
            <div class="modal" style="max-width: 500px;">
                <h3>Edytuj Użytkownika</h3>
                <div style="margin-bottom: 15px;">
                    <label>Nazwa użytkownika:</label><br>
                    <input type="text" id="edit-username" value="${user.username}" style="width: 100%; padding: 8px; margin-top: 5px;">
                </div>
                <div style="margin-bottom: 15px;">
                    <label>Rola:</label><br>
                    <select id="edit-role" style="width: 100%; padding: 8px; margin-top: 5px;">
                        <option value="user" ${user.role === 'user' || (!user.role && !user.isAdmin) ? 'selected' : ''}>User</option>
                        <option value="admin" ${user.role === 'admin' || user.isAdmin ? 'selected' : ''}>Admin</option>
                    </select>
                </div>
                <div style="margin-bottom: 15px;">
                    <label>Typ rangi:</label><br>
                    <select id="edit-rank-type" style="width: 100%; padding: 8px; margin-top: 5px;">
                        <option value="auto" ${!user.rank || user.rank === getRankFromLevel(Math.floor((user.experience || 0) / 100) + 1) ? 'selected' : ''}>Automatyczna (na podstawie poziomu)</option>
                        <option value="custom" ${user.rank && user.rank !== getRankFromLevel(Math.floor((user.experience || 0) / 100) + 1) ? 'selected' : ''}>Niestandardowa</option>
                    </select>
                </div>
                <div style="margin-bottom: 15px; display: none;" id="custom-rank-container">
                    <label>Niestandardowa ranga:</label><br>
                    <input type="text" id="edit-custom-rank" value="${user.rank || ''}" style="width: 100%; padding: 8px; margin-top: 5px;">
                </div>
                <div style="margin-bottom: 15px;">
                    <label>Doświadczenie (XP):</label><br>
                    <input type="number" id="edit-exp" value="${user.experience || user.rankExperience || 0}" min="0" style="width: 100px; padding: 8px; margin-top: 5px;">
                </div>
                <div class="modal-buttons">
                    <button class="btn-cancel">Anuluj</button>
                    <button class="btn-confirm">Zapisz</button>
                </div>
            </div>
        `;

        const rankTypeSelect = overlay.querySelector('#edit-rank-type');
        const customRankContainer = overlay.querySelector('#custom-rank-container');

        const updateCustomRankVisibility = () => {
            if (rankTypeSelect.value === 'custom') {
                customRankContainer.style.display = 'block';
            } else {
                customRankContainer.style.display = 'none';
            }
        };

        rankTypeSelect.addEventListener('change', updateCustomRankVisibility);
        updateCustomRankVisibility(); // Initial call

        overlay.querySelector('.btn-confirm').addEventListener('click', () => {
            const rankType = overlay.querySelector('#edit-rank-type').value;
            let rank = '';
            if (rankType === 'custom') {
                rank = overlay.querySelector('#edit-custom-rank').value.trim();
            } // else automatic, leave empty

            const newUser = {
                username: overlay.querySelector('#edit-username').value.trim(),
                role: overlay.querySelector('#edit-role').value,
                rank: rank,
                experience: parseInt(overlay.querySelector('#edit-exp').value) || 0
            };
            document.body.removeChild(overlay);
            resolve(newUser);
        });

        overlay.querySelector('.btn-cancel').addEventListener('click', () => {
            document.body.removeChild(overlay);
            resolve(null);
        });
    });
};

window.showBalanceModal = function(username, currentPln, currentSat) {
    return new Promise((resolve) => {
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';

        overlay.innerHTML = `
            <div class="modal" style="max-width: 500px;">
                <h3>Zarządzanie Saldem - ${username}</h3>
                <div style="margin-bottom: 15px;">
                    <label>Waluta:</label><br>
                    <select id="balance-currency" style="width: 100%; padding: 8px; margin-top: 5px;">
                        <option value="pln">PLN (Aktualnie: ${currentPln.toFixed(2)})</option>
                        <option value="sat">SAT (Aktualnie: ${currentSat.toLocaleString()})</option>
                    </select>
                </div>
                <div style="margin-bottom: 15px;">
                    <label>Akcja:</label><br>
                    <select id="balance-action" style="width: 100%; padding: 8px; margin-top: 5px;">
                        <option value="add">Dodaj środki</option>
                        <option value="subtract">Odejmij środki</option>
                        <option value="set">Ustaw saldo</option>
                    </select>
                </div>
                <div style="margin-bottom: 15px;">
                    <label>Kwota:</label><br>
                    <input type="number" id="balance-amount" min="0" step="0.01" style="width: 100px; padding: 8px; margin-top: 5px;">
                </div>
                <div class="modal-buttons">
                    <button class="btn-cancel">Anuluj</button>
                    <button class="btn-confirm">Wykonaj</button>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);

        overlay.querySelector('.btn-confirm').addEventListener('click', () => {
            const currency = overlay.querySelector('#balance-currency').value;
            const action = overlay.querySelector('#balance-action').value;
            const amount = parseFloat(overlay.querySelector('#balance-amount').value) || 0;

            document.body.removeChild(overlay);
            resolve({currency, action, amount});
        });

        overlay.querySelector('.btn-cancel').addEventListener('click', () => {
            document.body.removeChild(overlay);
            resolve(null);
        });
    });
};
});
