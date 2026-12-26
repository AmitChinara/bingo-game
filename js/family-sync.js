(() => {
    console.info('[BINGO FLOW] family-sync.js entered');
    const apiBase = window.BINGO_CONFIG?.API_BASE_URL?.trim().replace(/\/$/, '');
    const session = JSON.parse(sessionStorage.getItem('BINGO_ROOM_SESSION') || 'null');
    if (!apiBase || !session?.roomCode || !session?.playerToken) {
        console.warn('[BINGO FLOW] Board sync not started: missing API URL or room session', {
            hasApiBase: Boolean(apiBase),
            hasRoomCode: Boolean(session?.roomCode),
            hasPlayerToken: Boolean(session?.playerToken)
        });
        return;
    }

    console.info('[BINGO FLOW] Board sync initialized for room:', session.roomCode);
    let active = true;
    let inFlight = false;

    async function sendSnapshot(snapshot) {
        if (!active || inFlight) return;
        inFlight = true;
        try {
            const response = await fetch(apiBase + '/games/bingo/sync-board', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ roomCode: session.roomCode, playerToken: session.playerToken, board: snapshot })
            });
            if (!response.ok) throw new Error('Board sync failed with HTTP ' + response.status);
        } catch (error) {
            console.warn('[BINGO FLOW] Board mirror sync unavailable; local game continues:', error);
        } finally {
            inFlight = false;
        }
    }

    window.addEventListener('bingo:board-updated', event => sendSnapshot(event.detail));
    window.addEventListener('online', () => {
        console.info('[BINGO FLOW] Browser is online; requesting a fresh board snapshot');
        window.dispatchEvent(new CustomEvent('bingo:request-snapshot'));
    });
    window.addEventListener('bingo:request-snapshot', () => {
        const board = document.getElementById('board');
        if (!board) return;
        const numbers = Array.from(board.children).map(cell => cell.textContent.trim() ? Number(cell.textContent.trim()) : null);
        const crossed = Array.from(board.children).map((cell, i) => cell.classList.contains('crossed') ? i : -1).filter(i => i >= 0);
        sendSnapshot({ numbers, crossed, gameStarted: !document.getElementById('gameButtons').classList.contains('hidden'), currentNumber: document.getElementById('currentNumber').textContent === '-' ? null : Number(document.getElementById('currentNumber').textContent) });
    });
    const heartbeat = window.setInterval(() => window.dispatchEvent(new CustomEvent('bingo:request-snapshot')), 3000);
    window.addEventListener('pagehide', () => {
        console.info('[BINGO FLOW] Leaving family game page; stopping board sync');
        active = false;
        window.clearInterval(heartbeat);
    });
    window.dispatchEvent(new CustomEvent('bingo:request-snapshot'));
})();
