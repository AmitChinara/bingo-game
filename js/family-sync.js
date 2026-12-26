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
    let pendingSnapshot = null;

    async function sendSnapshot(snapshot) {
        if (!active || !snapshot) return;

        // Keep the newest state if a previous network request is still running.
        pendingSnapshot = snapshot;
        if (inFlight) return;

        inFlight = true;
        try {
            while (active && pendingSnapshot) {
                const latestSnapshot = pendingSnapshot;
                pendingSnapshot = null;

                try {
                    const response = await fetch(apiBase + '/games/bingo/sync-board', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        cache: 'no-store',
                        body: JSON.stringify({
                            roomCode: session.roomCode,
                            playerToken: session.playerToken,
                            board: latestSnapshot
                        })
                    });
                    const payload = await response.json();
                    if (!response.ok || payload.status !== 'success') {
                        throw new Error(payload.message || 'Board sync failed with HTTP ' + response.status);
                    }
                    console.info('[BINGO FLOW] Board snapshot synced:', payload.syncedAt);
                } catch (error) {
                    console.warn('[BINGO FLOW] Board mirror sync unavailable; local game continues:', error);
                    // Do not spin on a failed request. The next board event or heartbeat retries.
                    pendingSnapshot = null;
                    break;
                }
            }
        } finally {
            inFlight = false;
            // A new snapshot may have arrived just as the loop was finishing.
            if (active && pendingSnapshot) sendSnapshot(pendingSnapshot);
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
        const status = document.getElementById('status');
        const message = document.getElementById('message');
        const currentNumber = document.getElementById('currentNumber');
        const gameButtons = document.getElementById('gameButtons');
        const numbers = Array.from(board.children).map(cell => cell.textContent.trim() ? Number(cell.textContent.trim()) : null);
        const crossed = Array.from(board.children).map((cell, i) => cell.classList.contains('crossed') ? i : -1).filter(i => i >= 0);
        sendSnapshot({
            numbers,
            crossed,
            gameStarted: !gameButtons.classList.contains('hidden'),
            currentNumber: currentNumber.textContent === '-' ? null : Number(currentNumber.textContent),
            statusText: status.textContent,
            messageText: message.textContent
        });
    });

    const heartbeat = window.setInterval(() => window.dispatchEvent(new CustomEvent('bingo:request-snapshot')), 3000);
    window.addEventListener('pagehide', () => {
        console.info('[BINGO FLOW] Leaving family game page; stopping board sync');
        active = false;
        pendingSnapshot = null;
        window.clearInterval(heartbeat);
    });
    window.dispatchEvent(new CustomEvent('bingo:request-snapshot'));
})();
