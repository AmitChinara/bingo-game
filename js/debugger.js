(() => {
    console.info('[BINGO FLOW] debugger.js entered');
    const apiBase = window.BINGO_CONFIG?.API_BASE_URL?.trim().replace(/\/$/, '');
    const connectButton = document.getElementById('connectDebuggerButton');
    const flipButton = document.getElementById('flipBoardButton');
    const board = document.getElementById('board');
    const status = document.getElementById('status');
    const feedNotice = document.getElementById('feedNotice');
    const currentNumber = document.getElementById('currentNumber');
    const setupButtons = document.getElementById('setupButtons');
    const gameButtons = document.getElementById('gameButtons');
    const message = document.getElementById('message');
    const roomSession = JSON.parse(sessionStorage.getItem('BINGO_ROOM_SESSION') || 'null');
    let roomCode = roomSession?.userName?.toLowerCase() === 'zendacrox' ? roomSession.roomCode : '';
    let debuggerSecret = '';
    let showingOpponent = false;
    let pollTimer = null;
    let polling = false;
    let connected = false;
    let opponentSnapshot = null;
    let ownSnapshotBeforeFlip = null;

    console.info('[BINGO FLOW] Debugger initialized:', { hasApiBase: Boolean(apiBase), hasRoomCode: Boolean(roomCode) });

    function setFeedNotice(state, detail) {
        if (!feedNotice) return;
        const config = {
            connecting: ['feed-connecting', 'FEED NOT CONNECTED', 'Connect to a room to check the opponent\'s live feed.'],
            live: ['feed-live', 'LIVE FEED', 'Opponent is connected and board updates are arriving.'],
            paused: ['feed-paused', 'FEED PAUSED', 'No board heartbeat received recently. The player may have left the game or lost Tailscale connection. Showing the last received board.'],
            unavailable: ['feed-unavailable', 'FEED UNAVAILABLE', 'Cannot reach the live feed right now. Check the debugger connection, backend, and Tailscale. Showing the last received board if available.']
        };
        const [className, title, description] = config[state] || config.connecting;
        feedNotice.className = 'feed-notice ' + className;
        feedNotice.replaceChildren();
        const heading = document.createElement('strong');
        heading.textContent = title;
        const body = document.createElement('span');
        body.textContent = detail || description;
        feedNotice.append(heading, body);
    }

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
        if (!snapshot || !Array.isArray(snapshot.numbers) || snapshot.numbers.length !== 25) return;
        snapshot.numbers.forEach((number, index) => {
            const cell = board.children[index];
            if (!cell) return;
            cell.textContent = number == null ? '' : String(number);
            cell.classList.toggle('crossed', Array.isArray(snapshot.crossed) && snapshot.crossed.includes(index));
        });
        setupButtons.classList.toggle('hidden', Boolean(snapshot.gameStarted));
        gameButtons.classList.toggle('hidden', !snapshot.gameStarted);
        currentNumber.textContent = snapshot.currentNumber == null ? '-' : String(snapshot.currentNumber);
        status.textContent = snapshot.statusText || 'Opponent board — live mirror';
        message.textContent = snapshot.messageText || '';
    }

    async function pollOpponent() {
        if (!connected || polling || !roomCode || !debuggerSecret || !apiBase) return;
        polling = true;
        try {
            const response = await fetch(apiBase + '/games/bingo/debugger-board', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                cache: 'no-store',
                body: JSON.stringify({ roomCode, userName: 'ZendaCroX', debuggerSecret })
            });
            const payload = await response.json();
            if (!response.ok || payload.status !== 'success') {
                throw new Error(payload.message || 'Debugger request failed');
            }

            opponentSnapshot = payload.board;
            flipButton.disabled = false;
            if (payload.feedStatus === 'paused') {
                const seconds = Number.isFinite(payload.lastSeenSeconds) ? Math.max(1, Math.round(payload.lastSeenSeconds)) : null;
                setFeedNotice('paused', seconds
                    ? 'No board heartbeat for about ' + seconds + ' seconds. The player may have left the game or lost Tailscale connection. Showing the last received board.'
                    : undefined);
            } else {
                setFeedNotice('live');
            }
            if (showingOpponent) renderSnapshot(opponentSnapshot);
            console.info('[BINGO FLOW] Latest opponent snapshot received:', opponentSnapshot.updatedAt || 'timestamp unavailable', payload.feedStatus || 'live');
        } catch (error) {
            console.warn('[BINGO FLOW] Debugger mirror poll failed:', error);
            setFeedNotice('unavailable', 'Live feed request failed: ' + (error.message || 'waiting to reconnect') + '. Retrying automatically.');
            if (showingOpponent) status.textContent = 'Mirror disconnected — retrying: ' + (error.message || 'waiting to reconnect');
        } finally {
            polling = false;
            // Schedule the next poll only after this one finishes: no overlapping requests.
            if (connected) pollTimer = window.setTimeout(pollOpponent, 1500);
        }
    }

    connectButton.addEventListener('click', async () => {
        console.info('[BINGO FLOW] Debugger Connect room clicked');
        if (!apiBase) {
            status.textContent = 'Set the NAS Tailnet HTTPS URL in js/config.js first.';
            return;
        }
        if (!roomCode) roomCode = (window.prompt('Enter the family room code:') || '').trim().toUpperCase();
        if (!roomCode) return;
        debuggerSecret = window.prompt('Enter the debugger secret configured on the NAS:') || '';
        if (!debuggerSecret) return;

        connected = true;
        setFeedNotice('connecting', 'Connecting to the room and checking the opponent feed...');
        connectButton.textContent = 'Reconnect';
        connectButton.disabled = false;
        if (pollTimer) window.clearTimeout(pollTimer);
        await pollOpponent();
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
        connected = false;
        setFeedNotice('unavailable', 'Debugger page closed; live feed polling has stopped.');
        if (pollTimer) window.clearTimeout(pollTimer);
    });
})();
