(() => {
    const apiBase = window.BINGO_CONFIG?.API_BASE_URL?.trim().replace(/\/$/, '');
    const session = JSON.parse(sessionStorage.getItem('BINGO_ROOM_SESSION') || 'null');
    if (!apiBase || !session?.roomCode || !session?.playerToken) return;

    let active = true;
    let inFlight = false;
    let lastSnapshot = '';
    let retryDelay = 1500;

    async function sendSnapshot(snapshot) {
        if (!active || inFlight) return;
        const serialized = JSON.stringify(snapshot);
        if (serialized === lastSnapshot) return;
        inFlight = true;
        try {
            const response = await fetch(apiBase + '/games/bingo/sync-board', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ roomCode: session.roomCode, playerToken: session.playerToken, board: snapshot })
            });
            if (!response.ok) throw new Error('Board sync failed');
            lastSnapshot = serialized;
            retryDelay = 1500;
        } catch (_) {
            // Mirroring is best-effort. Local Bingo gameplay is never blocked.
            retryDelay = Math.min(retryDelay * 2, 15000);
        } finally {
            inFlight = false;
        }
    }

    window.addEventListener('bingo:board-updated', event => sendSnapshot(event.detail));
    window.addEventListener('online', () => {
        lastSnapshot = '';
        window.dispatchEvent(new CustomEvent('bingo:request-snapshot'));
    });
    const originalDispatch = window.dispatchEvent.bind(window);
    window.addEventListener('bingo:request-snapshot', () => {
        const board = document.getElementById('board');
        if (!board) return;
        const numbers = Array.from(board.children).map(cell => cell.textContent.trim() ? Number(cell.textContent.trim()) : null);
        const crossed = Array.from(board.children).map((cell, i) => cell.classList.contains('crossed') ? i : -1).filter(i => i >= 0);
        sendSnapshot({ numbers, crossed, gameStarted: !document.getElementById('gameButtons').classList.contains('hidden'), currentNumber: document.getElementById('currentNumber').textContent === '-' ? null : Number(document.getElementById('currentNumber').textContent) });
    });
    window.addEventListener('pagehide', () => { active = false; });
    // Send the initial empty board, then each actual game-state change.
    window.dispatchEvent(new CustomEvent('bingo:request-snapshot'));
})();
