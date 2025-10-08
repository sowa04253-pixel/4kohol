document.addEventListener('DOMContentLoaded', () => {
    const USERS_KEY = 'forum_users';
    const SESSION_KEY = 'forum_session';
    const POSTS_KEY = 'forum_posts';
    const BOARDS_KEY = 'forum_boards';
    const LOGS_KEY = 'forum_logs';
    const SETTINGS_KEY = 'forum_settings';

    const getSession = () => JSON.parse(sessionStorage.getItem(SESSION_KEY));
    const getUsers = () => JSON.parse(localStorage.getItem(USERS_KEY)) || [];
    const saveUsers = (users) => localStorage.setItem(USERS_KEY, JSON.stringify(users));

    const adminContent = document.getElementById('admin-content');
    const adminPanel = document.getElementById('admin-panel');
    const usersTableBody = document.querySelector('#users-table tbody');
    const searchInput = document.getElementById('search-input');
    const totalUsersEl = document.getElementById('total-users');
    const totalAdminsEl = document.getElementById('total-admins');
    const totalBalanceEl = document.getElementById('total-balance');
    const totalSatoshiEl = document.getElementById('total-satoshi');
    const adminUsernameEl = document.getElementById('admin-username');
    const adminPlnEl = document.getElementById('admin-pln');
    const adminSatEl = document.getElementById('admin-sat');

    let allUsers = [];

    // Use global showNotification
    function showToast(message, type = 'info') {
        showNotification(message, type);
    }

    // Check if user is admin
    const session = getSession();
    if (!session) {
        adminContent.innerHTML = '<div class="no-access">❌ Musisz być zalogowany, aby uzyskać dostęp do panelu administratora.</div>';
        return;
    }

    const users = getUsers();
    const currentUser = users.find(u => u.username === session.username);

    // Check both 'role' and 'isAdmin' for backwards compatibility
    const isAdmin = currentUser && (currentUser.role === 'admin' || currentUser.isAdmin === true);

    if (!isAdmin) {
        adminContent.innerHTML = '<div class="no-access">🚫 Nie masz uprawnień administratora!</div>';
        return;
    }

    // User is admin, show panel
    allUsers = users;
    document.querySelector('.loading').classList.add('hidden');
    adminPanel.classList.remove('hidden');

    // Display admin info
    if (adminUsernameEl && adminPlnEl && adminSatEl) {
        adminUsernameEl.textContent = `👤 ${currentUser.username}`;
        adminPlnEl.textContent = (currentUser.plnBalance || 0).toFixed(2);
        adminSatEl.textContent = (currentUser.satoshiBalance || 0).toLocaleString();
    }

    // Tab switching
    document.querySelectorAll('.admin-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
            document.querySelectorAll('.admin-section').forEach(s => s.classList.remove('active'));
            tab.classList.add('active');
            document.getElementById(tab.dataset.tab + '-section').classList.add('active');
        });
    });

    updateStats();
    renderUsers(allUsers);
    loadPosts();
    loadBoards();
    loadLogs();
    loadSettings();

    // Event delegation for posts and boards tables
    document.addEventListener('click', (e) => {
        const target = e.target;
        if (target.classList.contains('btn-edit')) {
            if (target.closest('#posts-table')) {
                handleEditPost(e);
            } else if (target.closest('#boards-table')) {
                handleEditBoard(e);
            }
        } else if (target.classList.contains('btn-delete')) {
            if (target.closest('#posts-table')) {
                handleDeletePost(e);
            } else if (target.closest('#boards-table')) {
                handleDeleteBoard(e);
            }
        } else if (target.classList.contains('btn-view')) {
            handleViewBoard(e);
        }
    });

    // Search functionality
    searchInput.addEventListener('input', (e) => {
        const searchTerm = e.target.value.toLowerCase();
        const filteredUsers = allUsers.filter(user =>
            user.username.toLowerCase().includes(searchTerm)
        );
        renderUsers(filteredUsers);
    });

    function updateStats() {
        const totalUsers = allUsers.length;
        const totalAdmins = allUsers.filter(u => u.role === 'admin' || u.isAdmin === true).length;
        const totalBalance = allUsers.reduce((sum, u) => sum + (u.plnBalance || 0), 0);
        const totalSatoshi = allUsers.reduce((sum, u) => sum + (u.satoshiBalance || 0), 0);

        totalUsersEl.textContent = totalUsers;
        totalAdminsEl.textContent = totalAdmins;
        totalBalanceEl.textContent = totalBalance.toFixed(2);
        if (totalSatoshiEl) {
            totalSatoshiEl.textContent = totalSatoshi.toLocaleString();
        }
        
        // Update admin's own balance display
        const currentUserData = allUsers.find(u => u.username === session.username);
        if (currentUserData && adminPlnEl && adminSatEl) {
            adminPlnEl.textContent = (currentUserData.plnBalance || 0).toFixed(2);
            adminSatEl.textContent = (currentUserData.satoshiBalance || 0).toLocaleString();
        }
    }

    function renderUsers(usersToRender) {
        usersTableBody.innerHTML = '';
        
        usersToRender.forEach((user, index) => {
            const row = document.createElement('tr');

            // Check both role and isAdmin for backwards compatibility
            const isUserAdmin = user.role === 'admin' || user.isAdmin === true;
            const roleClass = isUserAdmin ? 'role-admin' : 'role-user';
            const roleText = isUserAdmin ? 'Admin' : 'User';

            const roleIcon = isUserAdmin ? '👑' : '👤';
            const plnBalance = (user.plnBalance || 0).toFixed(2);
            const satBalance = (user.satoshiBalance || 0).toLocaleString();
            const expValue = user.experience || user.rankExperience || 0;
            const level = Math.floor(expValue / 100) + 1;
            const autoRank = level >= 100 ? 'Legenda' : level >= 80 ? 'Mistrz' : level >= 60 ? 'Ekspert' : level >= 40 ? 'Zaawansowany' : level >= 20 ? 'Średniozaawansowany' : level >= 10 ? 'Początkujący' : 'Nowicjusz';
            const rank = user.rank || autoRank;

            // Add animation delay
            row.style.animationDelay = `${index * 0.01}s`;

            row.innerHTML = `
                <td><strong>👤 ${user.username}</strong></td>
                <td><span class="user-role ${roleClass}">${roleIcon} ${roleText}</span></td>
                <td><span class="user-rank">🏆 ${rank}</span></td>
                <td>⭐ <strong>${expValue}</strong> XP</td>
                <td>💵 <strong>${plnBalance}</strong> PLN</td>
                <td>₿ <strong>${satBalance}</strong> SAT</td>
                <td>
                    <div class="action-buttons">
                        <button class="action-btn btn-edit" data-username="${user.username}">✏️ Edytuj</button>
                        <button class="action-btn btn-balance" data-username="${user.username}">💰 Saldo</button>
                        ${user.username !== session.username ? `<button class="action-btn btn-delete" data-username="${user.username}">🗑️ Usuń</button>` : ''}
                    </div>
                </td>
            `;

            usersTableBody.appendChild(row);
        });

        // Add event listeners to buttons
        document.querySelectorAll('#users-table .btn-edit').forEach(btn => {
            btn.addEventListener('click', handleEdit);
        });
        document.querySelectorAll('#users-table .btn-balance').forEach(btn => {
            btn.addEventListener('click', handleBalance);
        });
        document.querySelectorAll('#users-table .btn-delete').forEach(btn => {
            btn.addEventListener('click', handleDelete);
        });
    }

    async function handleEdit(e) {
        const username = e.target.dataset.username;
        const userIndex = allUsers.findIndex(u => u.username === username);

        if (userIndex === -1) return;

        const user = allUsers[userIndex];
        const newUser = await showEditUserModal(user);

        if (newUser) {
            // Update user data
            allUsers[userIndex].username = newUser.username;
            allUsers[userIndex].role = newUser.role;
            allUsers[userIndex].isAdmin = (newUser.role === 'admin');
            allUsers[userIndex].rank = newUser.rank;
            allUsers[userIndex].experience = newUser.experience;

            saveUsers(allUsers);
            updateStats();
            renderUsers(allUsers);
            showToast(`Zaktualizowano użytkownika ${newUser.username}`, 'success');
        }
    }

    async function handleBalance(e) {
        const username = e.target.dataset.username;
        const user = allUsers.find(u => u.username === username);

        if (!user) return;

        const result = await showBalanceModal(username, user.plnBalance || 0, user.satoshiBalance || 0);

        if (!result) return;

        const {currency, action, amount} = result;
        const currencyType = currency === 'pln' ? 'PLN' : 'SAT';
        const balanceKey = currency === 'pln' ? 'plnBalance' : 'satoshiBalance';

        switch(action) {
            case 'add':
                user[balanceKey] = (user[balanceKey] || 0) + amount;
                showToast(`Dodano ${amount} ${currencyType} do konta ${username}`, 'success');
                break;
            case 'subtract':
                user[balanceKey] = (user[balanceKey] || 0) - amount;
                showToast(`Odjęto ${amount} ${currencyType} z konta ${username}`, 'success');
                break;
            case 'set':
                user[balanceKey] = amount;
                showToast(`Ustawiono saldo ${username} na ${amount} ${currencyType}`, 'success');
                break;
            default:
                showToast('Nieprawidłowa akcja!', 'error');
                return;
        }

        saveUsers(allUsers);
        updateStats();
        renderUsers(allUsers);
    }

    async function handleDelete(e) {
        const username = e.target.dataset.username;

        if (username === session.username) {
            showToast('Nie możesz usunąć własnego konta!', 'error');
            return;
        }

        const confirmed = await showConfirm(`⚠️ Czy na pewno chcesz usunąć użytkownika ${username}?\n\nTej operacji nie można cofnąć!`);
        if (confirmed) {
            allUsers = allUsers.filter(u => u.username !== username);
            saveUsers(allUsers);
            updateStats();
            renderUsers(allUsers);
            showToast(`Użytkownik ${username} został usunięty.`, 'success');
        }
    }

    // Posts management
    function loadPosts() {
        const posts = JSON.parse(localStorage.getItem(POSTS_KEY)) || [];
        const tbody = document.querySelector('#posts-table tbody');
        tbody.innerHTML = '';

        posts.forEach((post, index) => {
            const row = document.createElement('tr');
            row.style.animationDelay = `${index * 0.01}s`;
            row.innerHTML = `
                <td>${post.id}</td>
                <td>${post.board}</td>
                <td>${post.author}</td>
                <td>${post.content.substring(0, 50)}...</td>
                <td>${new Date(post.timestamp).toLocaleString()}</td>
                <td>
                    <button class="action-btn btn-edit" data-post-id="${post.id}">✏️ Edytuj</button>
                    <button class="action-btn btn-delete" data-post-id="${post.id}">🗑️ Usuń</button>
                </td>
            `;
            tbody.appendChild(row);
        });

        // Event listeners are handled by delegation

        // Search
        document.getElementById('posts-search').addEventListener('input', (e) => {
            const searchTerm = e.target.value.toLowerCase();
            const filteredPosts = posts.filter(p =>
                p.content.toLowerCase().includes(searchTerm) ||
                p.author.toLowerCase().includes(searchTerm) ||
                p.board.toLowerCase().includes(searchTerm)
            );
            renderPosts(filteredPosts);
        });
    }

    function renderPosts(posts) {
        const tbody = document.querySelector('#posts-table tbody');
        tbody.innerHTML = '';
        posts.forEach(post => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${post.id}</td>
                <td>${post.board}</td>
                <td>${post.author}</td>
                <td>${post.content.substring(0, 50)}...</td>
                <td>${new Date(post.timestamp).toLocaleString()}</td>
                <td>
                    <button class="action-btn btn-edit" data-post-id="${post.id}">✏️ Edytuj</button>
                    <button class="action-btn btn-delete" data-post-id="${post.id}">🗑️ Usuń</button>
                </td>
            `;
            tbody.appendChild(row);
        });
    }

    async function handleEditPost(e) {
        const postId = e.target.dataset.postId;
        const posts = JSON.parse(localStorage.getItem(POSTS_KEY)) || [];
        const post = posts.find(p => p.id == postId);
        if (post) {
            const newContent = await showPrompt('Edytuj treść posta:', post.content);
            if (newContent !== null) {
                post.content = newContent;
                localStorage.setItem(POSTS_KEY, JSON.stringify(posts));
                loadPosts();
                logAction(`Post ${postId} edited by admin`);
                showToast('Post zaktualizowany', 'success');
            }
        }
    }

    async function handleDeletePost(e) {
        const postId = e.target.dataset.postId;
        const confirmed = await showConfirm('Czy na pewno chcesz usunąć ten post?');
        if (confirmed) {
            const posts = JSON.parse(localStorage.getItem(POSTS_KEY)) || [];
            const filteredPosts = posts.filter(p => p.id != postId);
            localStorage.setItem(POSTS_KEY, JSON.stringify(filteredPosts));
            loadPosts();
            logAction(`Post ${postId} deleted by admin`);
            showToast('Post usunięty', 'success');
        }
    }

    // Boards management
    function loadBoards() {
        let boards = JSON.parse(localStorage.getItem(BOARDS_KEY)) || [];
        const defaultBoards = getDefaultBoards();
        // Ensure all default boards are present
        defaultBoards.forEach(defBoard => {
            if (!boards.find(b => b.name === defBoard.name)) {
                boards.push(defBoard);
            }
        });
        localStorage.setItem(BOARDS_KEY, JSON.stringify(boards));
        const tbody = document.querySelector('#boards-table tbody');
        tbody.innerHTML = '';

        boards.forEach((board, index) => {
            const row = document.createElement('tr');
            row.style.animationDelay = `${index * 0.01}s`;
            row.innerHTML = `
                <td>${board.name}</td>
                <td>${board.description || ''}</td>
                <td>${board.isHidden ? 'Tak' : 'Nie'}</td>
                <td style="text-align: center;">${board.requiredLevel || 0}</td>
                <td>
                    <button class="action-btn btn-view" data-board-name="${board.name}">👁️ Zobacz</button>
                    <button class="action-btn btn-edit" data-board-name="${board.name}">✏️ Edytuj</button>
                    <button class="action-btn btn-delete" data-board-name="${board.name}">🗑️ Usuń</button>
                </td>
            `;
            tbody.appendChild(row);
        });

        document.getElementById('add-board-btn').addEventListener('click', handleAddBoard);
    }

    function getDefaultBoards() {
        // Initialize default boards if not exist
        const defaultBoards = [
            {name: '4kochol', description: 'Forum dla koneserów trunków', isHidden: false, requiredLevel: 0},
            {name: 'hitman-na-zamowienie', description: 'Hitman na zamówienie', isHidden: false, requiredLevel: 0},
            {name: 'dziwki-na-wage', description: 'Dziwki na wage', isHidden: false, requiredLevel: 0},
            {name: 'lista-pandziakow', description: 'Lista pandziakow', isHidden: false, requiredLevel: 0},
            {name: 'anonimowe-zamawianie-wegla', description: 'Anonimowe zamawianie wegla', isHidden: false, requiredLevel: 0},
            {name: 'anonimowy-donos-na-policje-za-makowca', description: 'Anonimowy donos na policje za makowca', isHidden: false, requiredLevel: 0},
            {name: 'tablica-ouja-do-hitlera', description: 'Tablica ouja do hitlera', isHidden: false, requiredLevel: 0},
            {name: 'ddos-serverow-aternos', description: 'Ddos serverow aternos', isHidden: false, requiredLevel: 0},
            {name: 'nukowanie-dc', description: 'Nukowanie dc', isHidden: false, requiredLevel: 0},
            {name: 'pirackie-anime', description: 'Pirackie anime', isHidden: false, requiredLevel: 0},
            {name: 'link-do-pobrania-huzuni-3.5-vip-maltiego', description: 'Link do pobrania huzuni 3.5 vip maltiego', isHidden: false, requiredLevel: 0},
            {name: 'tutoriale-starych-dziadkow-do-minecrafta', description: 'Tutoriale starych dziadkow do minecrafta', isHidden: false, requiredLevel: 0},
            {name: 'tutorial-jak-shackowac-pentagon', description: 'Tutorial jak shackowac pentagon', isHidden: false, requiredLevel: 0},
            {name: 'narzedzia-do-doxowania-ludzi', description: 'Narzedzia do doxowania ludzi', isHidden: false, requiredLevel: 0},
            {name: 'rosyjska-propaganda-', description: 'Rosyjska propaganda-', isHidden: false, requiredLevel: 0},
            {name: 'excluve-rang-dla-bezrobotnych-', description: 'Excluve rang dla bezrobotnych-', isHidden: false, requiredLevel: 0},
            {name: 'lq-bez-akcyzy', description: 'Lq bez akcyzy', isHidden: false, requiredLevel: 0},
            {name: 'sprzedaż-niewolników-', description: 'Sprzedaż niewolników-', isHidden: false, requiredLevel: 0},
            {name: 'bitcoin-miner', description: 'Bitcoin miner', isHidden: false, requiredLevel: 0},
            {name: 'kasyno', description: 'Kasyno', isHidden: true, requiredLevel: 100},
            {name: 'marihuana-na-zamowienie', description: 'Marihuana na zamowienie', isHidden: true, requiredLevel: 100},
            {name: 'bankomat-przy-kasynie', description: 'Bankomat przy kasynie', isHidden: true, requiredLevel: 100}
        ];
        localStorage.setItem(BOARDS_KEY, JSON.stringify(defaultBoards));
        return defaultBoards;
    }

    function handleViewBoard(e) {
        const boardName = e.target.dataset.boardName;
        window.open(`b/${boardName}.html`, '_blank');
    }

    async function handleAddBoard() {
        const newBoard = await showEditBoardModal({name: '', description: '', isHidden: false, requiredLevel: 0});
        if (newBoard && newBoard.name.trim()) {
            const boards = JSON.parse(localStorage.getItem(BOARDS_KEY)) || [];
            boards.push(newBoard);
            localStorage.setItem(BOARDS_KEY, JSON.stringify(boards));
            loadBoards();
            logAction(`Board ${newBoard.name} added by admin`);
            showToast('Board dodany', 'success');
        }
    }

    async function handleEditBoard(e) {
        const boardName = e.target.dataset.boardName;
        const boards = JSON.parse(localStorage.getItem(BOARDS_KEY)) || [];
        const boardIndex = boards.findIndex(b => b.name === boardName);
        if (boardIndex !== -1) {
            const board = boards[boardIndex];
            const newBoard = await showEditBoardModal(board);
            if (newBoard) {
                boards[boardIndex] = newBoard;
                localStorage.setItem(BOARDS_KEY, JSON.stringify(boards));
                loadBoards();
                logAction(`Board ${boardName} edited by admin`);
                showToast('Board zaktualizowany', 'success');
            }
        }
    }

    async function handleDeleteBoard(e) {
        const boardName = e.target.dataset.boardName;
        const confirmed = await showConfirm(`Czy na pewno chcesz usunąć board ${boardName}?`);
        if (confirmed) {
            const boards = JSON.parse(localStorage.getItem(BOARDS_KEY)) || [];
            const filteredBoards = boards.filter(b => b.name !== boardName);
            localStorage.setItem(BOARDS_KEY, JSON.stringify(filteredBoards));
            loadBoards();
            logAction(`Board ${boardName} deleted by admin`);
            showToast('Board usunięty', 'success');
        }
    }

    // Logs management
    function loadLogs() {
        const logs = JSON.parse(localStorage.getItem(LOGS_KEY)) || [];
        const logsContent = document.getElementById('logs-content');
        logsContent.textContent = logs.map(log => `[${new Date(log.timestamp).toLocaleString()}] ${log.action}`).join('\n');

        document.getElementById('logs-search').addEventListener('input', (e) => {
            const searchTerm = e.target.value.toLowerCase();
            const filteredLogs = logs.filter(log => log.action.toLowerCase().includes(searchTerm));
            logsContent.textContent = filteredLogs.map(log => `[${new Date(log.timestamp).toLocaleString()}] ${log.action}`).join('\n');
        });
    }

    function logAction(action) {
        const logs = JSON.parse(localStorage.getItem(LOGS_KEY)) || [];
        logs.push({action, timestamp: Date.now()});
        localStorage.setItem(LOGS_KEY, JSON.stringify(logs.slice(-1000))); // Keep last 1000 logs
        loadLogs();
    }

    // Settings management
    function loadSettings() {
        const settings = JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {
            enableRegistration: true,
            enableHiddenBoards: true,
            hiddenBoardsLevel: 100
        };

        document.getElementById('enable-registration').checked = settings.enableRegistration;
        document.getElementById('enable-hidden-boards').checked = settings.enableHiddenBoards;
        document.getElementById('hidden-boards-level').value = settings.hiddenBoardsLevel;

        document.getElementById('save-settings').addEventListener('click', () => {
            const newSettings = {
                enableRegistration: document.getElementById('enable-registration').checked,
                enableHiddenBoards: document.getElementById('enable-hidden-boards').checked,
                hiddenBoardsLevel: parseInt(document.getElementById('hidden-boards-level').value) || 100
            };
            localStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));
            logAction('Settings updated by admin');
            showToast('Ustawienia zapisane', 'success');
        });
    }
});
