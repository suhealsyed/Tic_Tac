document.addEventListener('DOMContentLoaded', () => {
    // --- UI ELEMENTS ---
    const modeSelection = document.getElementById('mode-selection');
    const localLanding = document.getElementById('landing-page');
    const onlineLobby = document.getElementById('online-lobby');
    const gamePage = document.getElementById('game-page');
    const waitingRoom = document.getElementById('waiting-room');
    const onlineSetup = document.getElementById('online-setup');

    // Buttons
    const localModeBtn = document.getElementById('local-mode-btn');
    const onlineModeBtn = document.getElementById('online-mode-btn');
    const startLocalBtn = document.getElementById('start-game-btn');
    const createRoomBtn = document.getElementById('create-room-btn');
    const joinRoomBtn = document.getElementById('join-room-btn');
    const backBtn = document.getElementById('back-to-menu');
    const exitBtn = document.getElementById('exit-game-btn');
    const playAgainBtn = document.getElementById('play-again-btn');
    const resetBtn = document.getElementById('reset-btn');

    // Inputs/Displays
    const p1Input = document.getElementById('p1-name');
    const p2Input = document.getElementById('p2-name');
    const onlinePlayerNameInput = document.getElementById('online-player-name');
    const roomIdInput = document.getElementById('room-id-input');
    const displayRoomId = document.getElementById('display-room-id');
    const statusText = document.getElementById('status');
    const roundTracker = document.getElementById('round-tracker');
    const p1Display = document.getElementById('p1-display');
    const p2Display = document.getElementById('p2-display');
    const scoreXElement = document.getElementById('score-x');
    const scoreOElement = document.getElementById('score-o');
    const winnerMessage = document.getElementById('winner-message');
    const finalStats = document.getElementById('final-stats');
    const tournamentBadge = document.getElementById('tournament-badge');
    const overlay = document.getElementById('overlay');
    const cells = document.querySelectorAll('.cell');

    // --- STATE ---
    let gameMode = 'local';
    let mySymbol = 'X';
    let currentPlayer = 'X';
    let playerNames = { X: 'Player 1', O: 'Player 2' };
    let gameState = ["", "", "", "", "", "", "", "", ""];
    let gameActive = true;
    let scores = { X: 0, O: 0 };
    let currentRound = 1;
    const TOTAL_ROUNDS = 3;
    let currentRoomId = null;

    // --- SUPABASE REALTIME (Placeholder) ---
    // To play with friends over long distance, follow these steps:
    // 1. Create a free project at supabase.com
    // 2. Replace the URL and KEY below with your own
    const SUPABASE_URL = 'YOUR_SUPABASE_URL';
    const SUPABASE_KEY = 'YOUR_SUPABASE_ANON_KEY';
    
    // Check if keys are set
    const isOnlineReady = SUPABASE_URL !== 'YOUR_SUPABASE_URL';

    // --- NAVIGATION ---
    localModeBtn.addEventListener('click', () => {
        gameMode = 'local';
        modeSelection.classList.add('hidden');
        localLanding.classList.remove('hidden');
    });

    onlineModeBtn.addEventListener('click', () => {
        gameMode = 'online';
        modeSelection.classList.add('hidden');
        onlineLobby.classList.remove('hidden');
    });

    startLocalBtn.addEventListener('click', () => {
        playerNames.X = p1Input.value.trim() || 'Player 1';
        playerNames.O = p2Input.value.trim() || 'Player 2';
        p1Display.innerText = playerNames.X;
        p2Display.innerText = playerNames.O;
        transitionTo('game');
        startNewTournament();
    });

    createRoomBtn.addEventListener('click', () => {
        const name = onlinePlayerNameInput.value.trim();
        if (!name) return alert('Please enter your name');
        
        playerNames.X = name;
        mySymbol = 'X';
        currentRoomId = Math.random().toString(36).substring(2, 8).toUpperCase();
        
        onlineSetup.classList.add('hidden');
        waitingRoom.classList.remove('hidden');
        displayRoomId.innerText = currentRoomId;
        
        if (!isOnlineReady) {
            console.log("Demo Mode: Simulating opponent join...");
            setTimeout(() => {
                playerNames.O = "Guest Friend";
                p1Display.innerText = playerNames.X;
                p2Display.innerText = playerNames.O;
                transitionTo('game');
                startNewTournament();
            }, 2500);
        }
    });

    joinRoomBtn.addEventListener('click', () => {
        const name = onlinePlayerNameInput.value.trim();
        const code = roomIdInput.value.trim();
        if (!name || !code) return alert('Please enter name and room ID');
        
        playerNames.X = "Host Player";
        playerNames.O = name;
        mySymbol = 'O';
        currentRoomId = code;
        
        p1Display.innerText = playerNames.X;
        p2Display.innerText = playerNames.O;
        transitionTo('game');
        startNewTournament();
    });

    function transitionTo(view) {
        document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));
        if (view === 'game') {
            gamePage.classList.remove('hidden');
        } else if (view === 'landing') {
            modeSelection.classList.remove('hidden');
            overlay.classList.add('hidden');
        }
    }

    // --- GAME LOGIC ---
    function handleCellClick(e) {
        const clickedCell = e.target;
        const index = parseInt(clickedCell.getAttribute('data-index'));

        if (gameState[index] !== "" || !gameActive) return;
        
        // In online mode, you can only move if it's your turn
        if (gameMode === 'online' && currentPlayer !== mySymbol) {
            statusText.innerText = "Wait for opponent's turn!";
            setTimeout(updateStatus, 1500);
            return;
        }

        makeMove(index, currentPlayer);
        
        // If in Demo Mode (no Supabase), simulate opponent move
        if (gameMode === 'online' && gameActive && !isOnlineReady) {
            setTimeout(simulateOpponentMove, 1000);
        }
    }

    function makeMove(index, player) {
        if (gameState[index] !== "") return;
        
        gameState[index] = player;
        const cell = cells[index];
        cell.classList.add(player.toLowerCase(), 'taken');
        
        cell.style.transform = 'scale(0.9)';
        setTimeout(() => cell.style.transform = '', 100);

        checkResult();
    }

    function simulateOpponentMove() {
        if (!gameActive) return;
        const available = gameState.map((v, i) => v === "" ? i : null).filter(v => v !== null);
        if (available.length > 0) {
            const randomIndex = available[Math.floor(Math.random() * available.length)];
            makeMove(randomIndex, currentPlayer);
        }
    }

    function checkResult() {
        const winningConditions = [
            [0, 1, 2], [3, 4, 5], [6, 7, 8],
            [0, 3, 6], [1, 4, 7], [2, 5, 8],
            [0, 4, 8], [2, 4, 6]
        ];

        let roundWon = false;
        let winningLine = null;

        for (let condition of winningConditions) {
            let a = gameState[condition[0]];
            let b = gameState[condition[1]];
            let c = gameState[condition[2]];
            if (a !== '' && a === b && b === c) {
                roundWon = true;
                winningLine = condition;
                break;
            }
        }

        if (roundWon) {
            endRound(false, winningLine);
        } else if (!gameState.includes("")) {
            endRound(true);
        } else {
            currentPlayer = currentPlayer === "X" ? "O" : "X";
            updateStatus();
        }
    }

    function updateStatus() {
        const isMyTurn = (gameMode === 'online') ? (currentPlayer === mySymbol) : true;
        const turnText = isMyTurn ? "Your Turn" : `${playerNames[currentPlayer]}'s Turn`;
        statusText.innerText = turnText;
        statusText.style.color = currentPlayer === "X" ? "var(--primary)" : "var(--secondary)";
        roundTracker.innerText = `Round ${currentRound}/${TOTAL_ROUNDS}`;
    }

    function endRound(draw, line) {
        gameActive = false;
        if (draw) {
            winnerMessage.innerText = "Round Draw!";
        } else {
            winnerMessage.innerText = `${playerNames[currentPlayer]} wins this round!`;
            scores[currentPlayer]++;
            updateScoreUI();
            line.forEach(i => cells[i].classList.add('winning-cell'));
        }

        if (currentRound >= TOTAL_ROUNDS) {
            setTimeout(showTournamentResults, 1000);
        } else {
            playAgainBtn.innerText = "Next Round";
            exitBtn.classList.add('hidden');
            setTimeout(() => overlay.classList.remove('hidden'), 1000);
        }
    }

    function showTournamentResults() {
        tournamentBadge.classList.remove('hidden');
        finalStats.classList.remove('hidden');
        exitBtn.classList.remove('hidden');
        
        let tournamentWinner = "";
        if (scores.X > scores.O) {
            tournamentWinner = `${playerNames.X} is the Champion!`;
        } else if (scores.O > scores.X) {
            tournamentWinner = `${playerNames.O} is the Champion!`;
        } else {
            tournamentWinner = "It's a Tournament Draw!";
        }

        winnerMessage.innerText = tournamentWinner;
        finalStats.innerText = `Final Score: ${scores.X} - ${scores.O}`;
        playAgainBtn.innerText = "Restart Tournament";
        overlay.classList.remove('hidden');
    }

    function updateScoreUI() {
        scoreXElement.innerText = scores.X;
        scoreOElement.innerText = scores.O;
    }

    function startNewTournament() {
        currentRound = 1;
        scores = { X: 0, O: 0 };
        updateScoreUI();
        restartRound();
    }

    function restartRound() {
        gameActive = true;
        currentPlayer = "X";
        gameState = ["", "", "", "", "", "", "", "", ""];
        updateStatus();
        
        overlay.classList.add('hidden');
        tournamentBadge.classList.add('hidden');
        finalStats.classList.add('hidden');
        exitBtn.classList.add('hidden');
        cells.forEach(cell => {
            cell.classList.remove('x', 'o', 'taken', 'winning-cell');
        });
    }

    function handleNextAction() {
        if (currentRound >= TOTAL_ROUNDS) {
            startNewTournament();
        } else {
            currentRound++;
            restartRound();
        }
    }

    // --- INITIALIZATION ---
    cells.forEach(cell => cell.addEventListener('click', handleCellClick));
    resetBtn.addEventListener('click', restartRound);
    playAgainBtn.addEventListener('click', handleNextAction);
    backBtn.addEventListener('click', () => transitionTo('landing'));
    exitBtn.addEventListener('click', () => transitionTo('landing'));

    // Copy Room ID
    document.getElementById('copy-room-btn').addEventListener('click', () => {
        navigator.clipboard.writeText(currentRoomId);
        alert('Room ID copied! Share this with your friend.');
    });

    // Particles
    const particlesContainer = document.getElementById('particles');
    for (let i = 0; i < 30; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        particle.style.cssText = `
            position: absolute; width: ${Math.random()*3+1}px; height: ${Math.random()*3+1}px;
            background: rgba(255,255,255,${Math.random()*0.3}); top: ${Math.random()*100}%;
            left: ${Math.random()*100}%; border-radius: 50%; pointer-events: none;
            animation: move ${Math.random()*10+10}s linear infinite;
        `;
        particlesContainer.appendChild(particle);
    }
});

const styleSheet = document.createElement('style');
styleSheet.textContent = `@keyframes move { from { transform: translateY(0); } to { transform: translateY(-100vh); } }`;
document.head.appendChild(styleSheet);
