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

    // Audio Elements
    const bgMusic = document.getElementById('bg-music');
    const soundToggle = document.getElementById('sound-toggle');
    const soundOnIcon = document.getElementById('sound-on');
    const soundOffIcon = document.getElementById('sound-off');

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
    let gameState = Array(16).fill("");
    let gameActive = true;
    let scores = { X: 0, O: 0 };
    let currentRound = 1;
    const TOTAL_ROUNDS = 3;
    let currentRoomId = null;

    // --- MULTIPLAYER LOGIC (PeerJS) ---
    let peer = null;
    let conn = null; // This will hold the active data connection

    function initPeer(id = null) {
        peer = id ? new Peer(id) : new Peer();
        
        peer.on('open', (myId) => {
            console.log('My peer ID is: ' + myId + ' (Host)');
            currentRoomId = myId;
            displayRoomId.innerText = myId;
        });

        peer.on('connection', (connection) => {
            console.log('Host: Received connection from client.');
            conn = connection; // Store the incoming connection
            setupConnection(conn); // Set up listeners for this incoming connection
        });

        peer.on('error', (err) => {
            console.error(err);
            if (err.type === 'peer-unavailable') {
                alert("Room ID not found. Please check the code and try again.");
            } else {
                alert("Connection error occurred. Refreshing...");
            }
            location.reload();
        });
    }

    function setupConnection(connection) {
        console.log('Setting up connection listeners for:', connection);
        connection.on('data', (data) => {
            console.log('Received data:', data);
            if (data.type === 'JOIN') {
                // This is received by the host when a client joins
                if (mySymbol === 'X') { // I am the host
                    console.log('Host: Received JOIN from client:', data.name);
                    playerNames.O = data.name;
                    p1Display.innerText = playerNames.X;
                    p2Display.innerText = playerNames.O;
                    console.log('Host: Transitioning to game and starting tournament.');
                    transitionTo('game');
                    startNewTournament(); // This starts the game for the host
                    connection.send({ type: 'NAME', name: playerNames.X }); // Send host's name to client
                    console.log('Host: Sent NAME to client:', playerNames.X);
                }
            } else if (data.type === 'NAME') {
                // This is received by the client from the host
                if (mySymbol === 'O') { // I am the client
                    console.log('Client: Received NAME from host:', data.name);
                    playerNames.X = data.name;
                    p1Display.innerText = playerNames.X;
                    p2Display.innerText = playerNames.O;
                    console.log('Client: Transitioning to game and starting tournament.');
                    transitionTo('game');
                    startNewTournament(); // This starts the game for the client
                }
            } else if (data.type === 'MOVE') {
                makeMove(data.index, data.player);
            } else if (data.type === 'RESTART') {
                restartRound(true);
            } else if (data.type === 'NEXT_ROUND') {
                handleNextAction(true);
            }
        });

        connection.on('close', () => {
            alert("Opponent disconnected.");
            location.reload();
        });
    }

    // --- NAVIGATION & INPUTS ---
    function transitionTo(view) {
        console.log(`Transitioning to view: ${view}`);
        document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));
        if (view === 'game') {
            gamePage.classList.remove('hidden');
        } else if (view === 'local-setup') {
            localLanding.classList.remove('hidden');
        } else if (view === 'online-setup') {
            onlineLobby.classList.remove('hidden');
        } else if (view === 'menu') {
            modeSelection.classList.remove('hidden');
            overlay.classList.add('hidden');
        }
    }

    localModeBtn.addEventListener('click', () => {
        gameMode = 'local';
        transitionTo('local-setup');
    });

    onlineModeBtn.addEventListener('click', () => {
        gameMode = 'online';
        transitionTo('online-setup');
    });

    startLocalBtn.addEventListener('click', () => {
        playerNames.X = p1Input.value.trim() || 'Player 1';
        playerNames.O = p2Input.value.trim() || 'Player 2';
        p1Display.innerText = playerNames.X;
        p2Display.innerText = playerNames.O;
        saveNames();
        transitionTo('game');
        startNewTournament();
    });

    createRoomBtn.addEventListener('click', () => {
        const name = onlinePlayerNameInput.value.trim();
        if (!name) return alert('Please enter your name');
        
        playerNames.X = name;
        mySymbol = 'X';
        saveNames();
        
        console.log('Host: Creating room. Hiding onlineSetup, showing waitingRoom. Explicitly hiding gamePage.');
        onlineSetup.classList.add('hidden');
        waitingRoom.classList.remove('hidden');
        gamePage.classList.add('hidden'); // Defensive: ensure gamePage is hidden
        initPeer();
    });

    joinRoomBtn.addEventListener('click', () => {
        const name = onlinePlayerNameInput.value.trim();
        const code = roomIdInput.value.trim(); // Removed .toUpperCase() to maintain case sensitivity
        if (!name || !code) return alert('Please enter name and room ID');
        
        playerNames.O = name;
        mySymbol = 'O';
        currentRoomId = code;
        saveNames();
        
        console.log('Client: Joining room. My symbol is O.');
        
        // Cleanup existing peer if any to avoid conflicts
        if (peer) {
            peer.destroy();
        }

        peer = new Peer();
        peer.on('open', (myId) => {
            console.log('Client: My peer ID is: ' + myId + ' (Client)');
            const outgoingConn = peer.connect(code);
            conn = outgoingConn;
            setupConnection(outgoingConn);
            
            outgoingConn.on('open', () => {
                console.log('Client: Outgoing connection opened. Sending JOIN message.');
                outgoingConn.send({ type: 'JOIN', name: playerNames[mySymbol] });
            });

            outgoingConn.on('error', (err) => {
                console.error('Client connection error:', err);
                alert("Failed to connect to room. Please check the ID and try again.");
            });
        });

        peer.on('error', (err) => {
            console.error('Client peer error:', err);
            if (err.type === 'peer-unavailable') {
                alert("Room ID not found. Please check the ID and try again.");
            } else {
                alert("Failed to initialize peer for joining. Please check your internet connection.");
            }
        });
    });

    // --- GAME LOGIC ---
    function handleCellClick(e) {
        const clickedCell = e.target;
        const index = parseInt(clickedCell.getAttribute('data-index'));

        if (gameState[index] !== "" || !gameActive) return;
        
        if (gameMode === 'online' && currentPlayer !== mySymbol) {
            return;
        }

        makeMove(index, currentPlayer);
    }

    function makeMove(index, player) {
        if (gameState[index] !== "") return;
        
        gameState[index] = player;
        const cell = cells[index];
        cell.classList.add(player.toLowerCase(), 'taken');
        
        cell.style.transform = 'scale(0.9)';
        setTimeout(() => cell.style.transform = '', 100);

        if (gameMode === 'online' && player === mySymbol && conn) {
            conn.send({ type: 'MOVE', index, player });
        }

        checkResult();
    }

    function checkResult() {
        const winningConditions = [
            [0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11], [12, 13, 14, 15], // Rows
            [0, 4, 8, 12], [1, 5, 9, 13], [2, 6, 10, 14], [3, 7, 11, 15], // Cols
            [0, 5, 10, 15], [3, 6, 9, 12]                                 // Diagonals
        ];

        let roundWon = false;
        let winningLine = null;

        for (let condition of winningConditions) {
            let a = gameState[condition[0]];
            let b = gameState[condition[1]];
            let c = gameState[condition[2]];
            let d = gameState[condition[3]];
            if (a !== '' && a === b && b === c && c === d) {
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
        }
        else if (scores.O > scores.X) {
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
        console.log('Starting new tournament.');
        currentRound = 1;
        scores = { X: 0, O: 0 };
        updateScoreUI();
        restartRound();
    }

    function restartRound(fromPeer = false) {
        if (gameMode === 'online' && conn && !fromPeer) {
            conn.send({ type: 'RESTART' });
        }
        gameActive = true;
        currentPlayer = "X";
        gameState = Array(16).fill("");
        updateStatus();
        
        overlay.classList.add('hidden');
        tournamentBadge.classList.add('hidden');
        finalStats.classList.add('hidden');
        exitBtn.classList.add('hidden');
        cells.forEach(cell => {
            cell.classList.remove('x', 'o', 'taken', 'winning-cell');
        });
    }

    function handleNextAction(fromPeer = false) {
        if (gameMode === 'online' && conn && !fromPeer) {
            conn.send({ type: 'NEXT_ROUND' });
        }
        if (currentRound >= TOTAL_ROUNDS) {
            startNewTournament();
        } else {
            currentRound++;
            restartRound(true);
        }
    }

    // --- PERSISTENCE ---
    function loadSavedNames() {
        const saved = JSON.parse(localStorage.getItem('suheal_xox_names') || '{}');
        if (saved.p1) p1Input.value = saved.p1;
        if (saved.p2) p2Input.value = saved.p2;
        if (saved.online) onlinePlayerNameInput.value = saved.online;
    }

    function saveNames() {
        const data = {
            p1: p1Input.value,
            p2: p2Input.value,
            online: onlinePlayerNameInput.value
        };
        localStorage.setItem('suheal_xox_names', JSON.stringify(data));
    }

    // --- INITIALIZATION ---
    loadSavedNames();
    cells.forEach(cell => cell.addEventListener('click', handleCellClick));
    resetBtn.addEventListener('click', () => restartRound());
    playAgainBtn.addEventListener('click', () => handleNextAction());
    backBtn.addEventListener('click', () => location.reload());
    exitBtn.addEventListener('click', () => location.reload());

    // Sound Toggle Logic
    let isMusicPlaying = false;
    soundToggle.addEventListener('click', () => {
        if (isMusicPlaying) {
            bgMusic.pause();
            soundOnIcon.classList.add('hidden');
            soundOffIcon.classList.remove('hidden');
        } else {
            bgMusic.play().catch(e => console.log("Audio play blocked until interaction."));
            soundOnIcon.classList.remove('hidden');
            soundOffIcon.classList.add('hidden');
        }
        isMusicPlaying = !isMusicPlaying;
    });

    // Start music on first interaction if not already playing
    document.addEventListener('click', () => {
        if (!isMusicPlaying && bgMusic.paused) {
            // Optional: Auto-play logic could go here if user clicks anywhere
            // But usually better to let the user toggle it.
        }
    }, { once: true });

    document.getElementById('copy-room-btn').addEventListener('click', () => {
        navigator.clipboard.writeText(currentRoomId);
        const btn = document.getElementById('copy-room-btn');
        const originalIcon = btn.innerHTML;
        btn.innerHTML = '✅';
        setTimeout(() => btn.innerHTML = originalIcon, 2000);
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
