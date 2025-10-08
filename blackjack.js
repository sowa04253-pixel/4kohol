document.addEventListener('DOMContentLoaded', () => {
    const USERS_KEY = 'forum_users';
    const SESSION_KEY = 'forum_session';

    const getSession = () => JSON.parse(sessionStorage.getItem(SESSION_KEY));
    const getUsers = () => JSON.parse(localStorage.getItem(USERS_KEY)) || [];
    const saveUsers = (users) => localStorage.setItem(USERS_KEY, JSON.stringify(users));

    const balanceEl = document.getElementById('balance');
    const betAmountInput = document.getElementById('bet-amount');
    const placeBetBtn = document.getElementById('place-bet-btn');
    const dealerCardsEl = document.getElementById('dealer-cards');
    const playerCardsEl = document.getElementById('player-cards');
    const dealerScoreEl = document.getElementById('dealer-score');
    const playerScoreEl = document.getElementById('player-score');
    const hitBtn = document.getElementById('hit-btn');
    const standBtn = document.getElementById('stand-btn');
    const newGameBtn = document.getElementById('new-game-btn');
    const messageEl = document.getElementById('message');

    let deck = [];
    let playerCards = [];
    let dealerCards = [];
    let playerBalance = 0;
    let currentBet = 0;
    let currentUser = null;

    const suits = ['♥️', '♦️', '♣️', '♠️'];
    const ranks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

    function createDeck() {
        deck = [];
        for (let suit of suits) {
            for (let rank of ranks) {
                deck.push({ rank, suit });
            }
        }
        shuffleDeck();
    }

    function shuffleDeck() {
        for (let i = deck.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [deck[i], deck[j]] = [deck[j], deck[i]];
        }
    }

    function getCardValue(card) {
        if (['J', 'Q', 'K'].includes(card.rank)) {
            return 10;
        }
        if (card.rank === 'A') {
            return 11; // Will handle soft aces later
        }
        return parseInt(card.rank);
    }

    function calculateScore(cards) {
        let score = 0;
        let numAces = 0;
        for (let card of cards) {
            score += getCardValue(card);
            if (card.rank === 'A') {
                numAces++;
            }
        }
        while (score > 21 && numAces > 0) {
            score -= 10;
            numAces--;
        }
        return score;
    }

    function renderCards(cards, element, hideFirst = false) {
        element.innerHTML = '';
        cards.forEach((card, index) => {
            const cardDiv = document.createElement('div');
            cardDiv.classList.add('card');
            if (hideFirst && index === 0) {
                cardDiv.classList.add('hidden');
                cardDiv.textContent = '?';
            } else {
                cardDiv.textContent = `${card.rank}${card.suit}`;
            }
            element.appendChild(cardDiv);
        });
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

    function dealInitialCards() {
        createDeck();
        playerCards = [deck.pop(), deck.pop()];
        dealerCards = [deck.pop(), deck.pop()];

        renderCards(playerCards, playerCardsEl);
        renderCards(dealerCards, dealerCardsEl, true); // Hide dealer's first card

        playerScoreEl.textContent = calculateScore(playerCards);
        dealerScoreEl.textContent = getCardValue(dealerCards[1]); // Only show visible card's value

        messageEl.textContent = 'Dobierz kartę lub zostań.';
        hitBtn.disabled = false;
        standBtn.disabled = false;
        placeBetBtn.disabled = true;
        betAmountInput.disabled = true;

        if (calculateScore(playerCards) === 21) {
            messageEl.textContent = 'Blackjack! Czekaj na krupiera.';
            stand();
        }
    }

    function hit() {
        playerCards.push(deck.pop());
        renderCards(playerCards, playerCardsEl);
        const score = calculateScore(playerCards);
        playerScoreEl.textContent = score;

        if (score > 21) {
            endGame('Przegrałeś! Za dużo punktów.');
        }
    }

    async function stand() {
        hitBtn.disabled = true;
        standBtn.disabled = true;

        renderCards(dealerCards, dealerCardsEl); // Reveal dealer's hidden card
        dealerScoreEl.textContent = calculateScore(dealerCards);

        while (calculateScore(dealerCards) < 17) {
            await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate dealer thinking
            dealerCards.push(deck.pop());
            renderCards(dealerCards, dealerCardsEl);
            dealerScoreEl.textContent = calculateScore(dealerCards);
        }

        determineWinner();
    }

    function determineWinner() {
        const playerScore = calculateScore(playerCards);
        const dealerScore = calculateScore(dealerCards);

        if (playerScore > 21) {
            endGame('Przegrałeś! Za dużo punktów.', false);
        } else if (dealerScore > 21) {
            endGame('Wygrałeś! Krupier przekroczył 21 punktów.', true);
        } else if (playerScore > dealerScore) {
            endGame('Wygrałeś! Masz więcej punktów niż krupier.', true);
        } else if (dealerScore > playerScore) {
            endGame('Przegrałeś! Krupier ma więcej punktów.', false);
        } else {
            endGame('Remis!', false);
        }
    }

    function endGame(msg, playerWins = false) {
        messageEl.textContent = msg;
        messageEl.style.color = playerWins ? 'green' : (msg === 'Remis!' ? 'orange' : 'red');
        hitBtn.disabled = true;
        standBtn.disabled = true;
        newGameBtn.disabled = false;
        placeBetBtn.disabled = false;
        betAmountInput.disabled = false;

        if (playerWins) {
            playerBalance += currentBet * 2; // Double the bet for win
        } else if (msg === 'Remis!') {
            playerBalance += currentBet; // Return bet for a push
        }
        // Bet is already deducted for loss, no change needed
        
        saveUserBalance();
        updateBalanceDisplay();
    }

    function startNewGame() {
        messageEl.textContent = 'Postaw zakład, aby rozpocząć nową grę.';
        dealerCardsEl.innerHTML = '';
        playerCardsEl.innerHTML = '';
        dealerScoreEl.textContent = '0';
        playerScoreEl.textContent = '0';
        hitBtn.disabled = true;
        standBtn.disabled = true;
        newGameBtn.disabled = true;
        placeBetBtn.disabled = false;
        betAmountInput.disabled = false;
        currentBet = 0;
        updateBalanceDisplay();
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

        currentBet = bet;
        playerBalance -= currentBet;
        saveUserBalance();
        updateBalanceDisplay();
        messageEl.textContent = `Postawiono ${currentBet} PLN. Rozdaj karty!`;
        messageEl.style.color = 'green';
        dealInitialCards();
    });

    hitBtn.addEventListener('click', hit);
    standBtn.addEventListener('click', stand);
    newGameBtn.addEventListener('click', startNewGame);

    // Initialize game
    const session = getSession();
    if (session) {
        currentUser = session;
        let users = getUsers();
        const user = users.find(u => u.username === currentUser.username);
        if (user) {
            playerBalance = user.plnBalance || 0;
            updateBalanceDisplay();
            startNewGame();
        } else {
            messageEl.textContent = 'Błąd: Nie znaleziono danych użytkownika.';
            messageEl.style.color = 'red';
        }
    } else {
        messageEl.textContent = 'Zaloguj się, aby zagrać w Blackjacka.';
        messageEl.style.color = 'red';
        placeBetBtn.disabled = true;
        betAmountInput.disabled = true;
    }
});
