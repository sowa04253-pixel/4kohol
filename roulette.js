document.addEventListener('DOMContentLoaded', () => {
    const USERS_KEY = 'forum_users';
    const SESSION_KEY = 'forum_session';

    const getSession = () => JSON.parse(sessionStorage.getItem(SESSION_KEY));
    const getUsers = () => JSON.parse(localStorage.getItem(USERS_KEY)) || [];
    const saveUsers = (users) => localStorage.setItem(USERS_KEY, JSON.stringify(users));

    const balanceEl = document.getElementById('balance');
    const betAmountInput = document.getElementById('bet-amount');
    const placeBetBtn = document.getElementById('place-bet-btn');
    const betOptionsContainer = document.getElementById('bet-options');
    const rouletteWheel = document.getElementById('roulette-wheel');
    const spinBtn = document.getElementById('spin-btn');
    const newRoundBtn = document.getElementById('new-round-btn');
    const messageEl = document.getElementById('message');

    let playerBalance = 0;
    let currentBet = 0;
    let selectedBet = null; // { type: 'number' | 'color' | 'parity', value: any }
    let currentUser = null;

    const rouletteNumbers = [
        { number: 0, color: 'green' },
        { number: 32, color: 'red' }, { number: 15, color: 'black' }, { number: 19, color: 'red' }, { number: 4, color: 'black' },
        { number: 21, color: 'red' }, { number: 2, color: 'black' }, { number: 25, color: 'red' }, { number: 17, color: 'black' },
        { number: 34, color: 'red' }, { number: 6, color: 'black' }, { number: 27, color: 'red' }, { number: 13, color: 'black' },
        { number: 36, color: 'red' }, { number: 11, color: 'black' }, { number: 30, color: 'red' }, { number: 8, color: 'black' },
        { number: 23, color: 'red' }, { number: 10, color: 'black' }, { number: 5, color: 'red' }, { number: 24, color: 'black' },
        { number: 16, color: 'red' }, { number: 33, color: 'black' }, { number: 1, color: 'red' }, { number: 20, color: 'black' },
        { number: 14, color: 'red' }, { number: 31, color: 'black' }, { number: 9, color: 'red' }, { number: 22, color: 'black' },
        { number: 18, color: 'red' }, { number: 29, color: 'black' }, { number: 7, color: 'red' }, { number: 28, color: 'black' },
        { number: 12, color: 'red' }, { number: 35, color: 'black' }, { number: 3, color: 'red' }, { number: 26, color: 'black' }
    ];

    function createRouletteWheel() {
        rouletteWheel.innerHTML = '';
        const segmentAngle = 360 / rouletteNumbers.length;
        
        rouletteNumbers.forEach((num, index) => {
            const segment = document.createElement('div');
            segment.className = 'wheel-segment';
            
            // Set background color based on number color
            const bgColor = num.color === 'green' ? '#0a8f0a' : (num.color === 'red' ? '#c41e3a' : '#000000');
            segment.style.background = bgColor;
            
            // Rotate segment to its position
            const rotation = index * segmentAngle;
            segment.style.transform = `rotate(${rotation}deg)`;
            
            // Add number label
            const numberLabel = document.createElement('span');
            numberLabel.className = 'wheel-number';
            numberLabel.textContent = num.number;
            segment.appendChild(numberLabel);
            
            rouletteWheel.appendChild(segment);
        });
        
        // Add inner decorative circle
        const innerCircle = document.createElement('div');
        innerCircle.className = 'wheel-inner-circle';
        rouletteWheel.appendChild(innerCircle);
        
        // Add center circle with result
        const center = document.createElement('div');
        center.className = 'wheel-center';
        center.textContent = '';
        center.id = 'wheel-result';
        rouletteWheel.appendChild(center);
    }

    function updateBalanceDisplay() {
        balanceEl.textContent = `Twoje saldo: ${playerBalance} PLN`;
    }

    function saveUserBalance() {
        if (currentUser) {
            let users = getUsers();
            const userIndex = users.findIndex(u => u.username === currentUser.username);
            if (userIndex !== -1) {
                users[userIndex].plnBalance = playerBalance;
                saveUsers(users);
            }
        }
    }

    function resetGame() {
        messageEl.textContent = 'Wybierz zakład i postaw kwotę.';
        rouletteWheel.style.transform = 'rotate(0deg)';
        const wheelResult = document.getElementById('wheel-result');
        if (wheelResult) wheelResult.textContent = '';
        spinBtn.disabled = true;
        newRoundBtn.disabled = true;
        placeBetBtn.disabled = false;
        betAmountInput.disabled = false;
        selectedBet = null;
        document.querySelectorAll('.bet-option').forEach(option => option.classList.remove('selected'));
        currentBet = 0;
        updateBalanceDisplay();
    }

    function handleBetSelection(event) {
        document.querySelectorAll('.bet-option').forEach(option => option.classList.remove('selected'));
        const selectedOption = event.target.closest('.bet-option');
        if (selectedOption) {
            selectedOption.classList.add('selected');
            selectedBet = {
                type: selectedOption.dataset.betType,
                value: selectedOption.dataset.value
            };
            messageEl.textContent = `Wybrano zakład: ${selectedOption.textContent}. Postaw kwotę.`;
            spinBtn.disabled = false;
        }
    }

    function spinWheel() {
        if (!selectedBet || currentBet === 0) {
            messageEl.textContent = 'Musisz wybrać zakład i postawić kwotę!';
            messageEl.style.color = 'red';
            return;
        }

        spinBtn.disabled = true;
        placeBetBtn.disabled = true;
        betAmountInput.disabled = true;
        messageEl.textContent = 'Koło się kręci...';
        messageEl.style.color = 'black';

        const randomIndex = Math.floor(Math.random() * rouletteNumbers.length);
        const winningNumber = rouletteNumbers[randomIndex];

        // Calculate rotation for the winning number
        // Each number takes 360 / 37 degrees (approx 9.73 degrees)
        // We want the pointer to land on the center of the winning number
        const degreesPerNumber = 360 / rouletteNumbers.length;
        const targetRotation = 360 * 5 + (randomIndex * degreesPerNumber); // Spin 5 full rotations + target

        rouletteWheel.style.transition = 'transform 4s cubic-bezier(0.2, 0.8, 0.2, 1)';
        rouletteWheel.style.transform = `rotate(-${targetRotation}deg)`;

        setTimeout(() => {
            displayResult(winningNumber);
        }, 4000); // Match CSS transition duration
    }

    function displayResult(winningNumber) {
        // Display the winning number in the center
        const wheelResult = document.getElementById('wheel-result');
        if (wheelResult) {
            wheelResult.textContent = winningNumber.number;
        }

        let win = false;
        let payoutMultiplier = 0;

        if (selectedBet.type === 'number' && parseInt(selectedBet.value) === winningNumber.number) {
            win = true;
            payoutMultiplier = 35; // 35:1 payout for single number
        } else if (selectedBet.type === 'color' && selectedBet.value === winningNumber.color) {
            win = true;
            payoutMultiplier = 2; // 1:1 payout for color (double the bet)
        } else if (selectedBet.type === 'parity') {
            const isEven = winningNumber.number !== 0 && winningNumber.number % 2 === 0;
            const isOdd = winningNumber.number !== 0 && winningNumber.number % 2 !== 0;
            if ((selectedBet.value === 'even' && isEven) || (selectedBet.value === 'odd' && isOdd)) {
                win = true;
                payoutMultiplier = 2; // 1:1 payout for parity
            }
        }

        if (win) {
            const winnings = currentBet * payoutMultiplier;
            playerBalance += winnings;
            messageEl.textContent = `Wygrałeś! Wylosowano ${winningNumber.number} (${winningNumber.color}). Otrzymujesz ${winnings} PLN.`;
            messageEl.style.color = 'green';
        } else {
            messageEl.textContent = `Przegrałeś! Wylosowano ${winningNumber.number} (${winningNumber.color}).`;
            messageEl.style.color = 'red';
        }

        saveUserBalance();
        updateBalanceDisplay();
        newRoundBtn.disabled = false;
    }

    placeBetBtn.addEventListener('click', () => {
        const bet = parseInt(betAmountInput.value);
        if (isNaN(bet) || bet <= 0) {
            messageEl.textContent = 'Wprowadź poprawną kwotę zakładu.';
            messageEl.style.color = 'red';
            return;
        }
        if (bet > playerBalance) {
            messageEl.textContent = 'Niewystarczające saldo!';
            messageEl.style.color = 'red';
            return;
        }
        if (!selectedBet) {
            messageEl.textContent = 'Wybierz typ zakładu!';
            messageEl.style.color = 'red';
            return;
        }

        currentBet = bet;
        playerBalance -= currentBet;
        saveUserBalance();
        updateBalanceDisplay();
        messageEl.textContent = `Postawiono ${currentBet} PLN na ${document.querySelector('.bet-option.selected').textContent}. Zakręć kołem!`;
        messageEl.style.color = 'green';
        spinBtn.disabled = false;
        placeBetBtn.disabled = true;
        betAmountInput.disabled = true;
    });

    betOptionsContainer.addEventListener('click', handleBetSelection);
    spinBtn.addEventListener('click', spinWheel);
    newRoundBtn.addEventListener('click', resetGame);

    // Initialize game
    createRouletteWheel();
    
    const session = getSession();
    if (session) {
        currentUser = session;
        let users = getUsers();
        const user = users.find(u => u.username === currentUser.username);
        if (user) {
            playerBalance = user.plnBalance || 0;
            updateBalanceDisplay();
            resetGame();
        } else {
            messageEl.textContent = 'Błąd: Nie znaleziono danych użytkownika.';
            messageEl.style.color = 'red';
        }
    } else {
        messageEl.textContent = 'Zaloguj się, aby zagrać w Ruletkę.';
        messageEl.style.color = 'red';
        placeBetBtn.disabled = true;
        betAmountInput.disabled = true;
        spinBtn.disabled = true;
    }
});
