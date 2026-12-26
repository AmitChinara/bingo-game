(() => {
    console.info('[BINGO FLOW] debugger.js entered');
    const apiBase = window.BINGO_CONFIG?.API_BASE_URL?.trim().replace(/\/$/, '');
    const connectButton = document.getElementById('connectDebuggerButton');
    const flipButton = document.getElementById('flipBoardButton');
    const board = document.getElementById('board');
    const status = document.getElementById('status');
    const currentNumber = document.getElementById('currentNumber');
    const setupButtons = document.getElementById('setupButtons');
    const gameButtons = document.getElementById('gameButtons');
    const message = document.getElementById('message');
    const roomSession = JSON.parse(sessionStorage.getItem('BINGO_ROOM_SESSION') || 'null');
    let roomCode = roomSession?.userName?.toLowerCase() === 'zendacrox' ? roomSession.roomCode : '';
    let debuggerSecret = '';
    let showingOpponent = false;
    let pollTimer = null;
    let opponentSnapshot = null;
    let ownSnapshotBeforeFlip = null;
    console.info('[BINGO FLOW] Debugger initialized:', { hasApiBase: Boolean(apiBase), hasRoomCode: Boolean(roomCode) });

    function captureOwnBoard() {
        return {
            numbers: Array.from(board.children).map(cell => cell.textContent.trim() ? Number(cell.textContent.trim()) : null),
            crossed: Array.from(board.children).map((cell, i) => cell.classList.contains('crossed') ? i : -1).filter(i => i >= 0),
            gameStarted: !gameButtons.classList.contains('hidden'),
            currentNumber: currentNumber.textContent === '-' ? null : Number(currentNumber.textContent),
            statusText: status.textContent,
            messageText: message.textContent
        };
    }
    function renderSnapshot(snapshot) {
        snapshot.numbers.forEach((number, index) => {
            const cell = board.children[index];
            cell.textContent = number == null ? '' : String(number);
            cell.classList.toggle('crossed', snapshot.crossed.includes(index));
        });
        setupButtons.classList.toggle('hidden', snapshot.gameStarted);
        gameButtons.classList.toggle('hidden', !snapshot.gameStarted);
        currentNumber.textContent = snapshot.currentNumber == null ? '-' : String(snapshot.currentNumber);
        status.textContent = snapshot.statusText || 'Opponent board — live mirror';
        message.textContent = snapshot.messageText || '';
    }
    async function pollOpponent() {
        if (!roomCode || !debuggerSecret) return;
        try {
            const response = await fetch(apiBase + '/games/bingo/debugger-board', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ roomCode, userName: 'ZendaCroX', debuggerSecret })
            });
            const payload = await response.json();
            if (!response.ok || payload.status !== 'success') throw new Error(payload.message || 'Debugger request failed');
            opponentSnapshot = payload.board;
            flipButton.disabled = false;
            console.info('[BINGO FLOW] Debugger mirror received an updated board snapshot');
            if (showingOpponent) renderSnapshot(opponentSnapshot);
        } catch (error) {
            console.error('[BINGO FLOW] Debugger mirror poll failed:', error);
            if (showingOpponent) status.textContent = 'Mirror disconnected — ' + (error.message || 'waiting to reconnect');
        }
    }
    connectButton.addEventListener('click', async () => {
        console.info('[BINGO FLOW] Debugger Connect room clicked');
        if (!apiBase) { status.textContent = 'Set the NAS Tailnet HTTPS URL in js/config.js first.'; return; }
        if (!roomCode) roomCode = (window.prompt('Enter the family room code:') || '').trim().toUpperCase();
        if (!roomCode) return;
        debuggerSecret = window.prompt('Enter the debugger secret configured on the NAS:') || '';
        if (!debuggerSecret) return;
        connectButton.textContent = 'Connected';
        if (pollTimer) window.clearInterval(pollTimer);
        await pollOpponent();
        pollTimer = window.setInterval(pollOpponent, 1500);
        console.info('[BINGO FLOW] Debugger polling started (1500 ms)');
    });
    flipButton.addEventListener('click', () => {
        showingOpponent = !showingOpponent;
        console.info('[BINGO FLOW] Board flip:', showingOpponent ? 'showing opponent' : 'showing own board');
        if (showingOpponent) {
            ownSnapshotBeforeFlip = captureOwnBoard();
            board.style.pointerEvents = 'none';
            board.style.opacity = '0.9';
            setupButtons.style.pointerEvents = 'none';
            gameButtons.style.pointerEvents = 'none';
            if (opponentSnapshot) renderSnapshot(opponentSnapshot);
            flipButton.textContent = 'Show my board';
        } else {
            board.style.pointerEvents = '';
            board.style.opacity = '';
            setupButtons.style.pointerEvents = '';
            gameButtons.style.pointerEvents = '';
            if (ownSnapshotBeforeFlip) renderSnapshot(ownSnapshotBeforeFlip);
            ownSnapshotBeforeFlip = null;
            flipButton.textContent = 'Flip board';
        }
    });
    window.addEventListener('pagehide', () => {
        console.info('[BINGO FLOW] Leaving debugger page; stopping polling');
        if (pollTimer) window.clearInterval(pollTimer);
    });
})();
