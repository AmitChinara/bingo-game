(() => {
    console.info('[BINGO FLOW] 06 - lobby.js entered');
    const apiBaseUrl = window.BINGO_CONFIG?.API_BASE_URL?.trim().replace(/\/$/, '');
    console.info('[BINGO FLOW] Lobby API base URL:', apiBaseUrl || '(missing)');
    const userNameInput = document.getElementById('userName');
    const roomCodeInput = document.getElementById('roomCode');
    const createButton = document.getElementById('createRoomButton');
    const joinButton = document.getElementById('joinRoomButton');
    const feedback = document.getElementById('feedback');
    const roomCard = document.getElementById('roomCard');
    const roomCodeDisplay = document.getElementById('roomCodeDisplay');
    const roomStatus = document.getElementById('roomStatus');
    const copyButton = document.getElementById('copyRoomCodeButton');
    const enterRoomButton = document.getElementById('enterRoomButton');
    const offlineButton = document.getElementById('offlineButton');
    let pendingSession = null;

    function setFeedback(message, success = false) {
        console.info('[BINGO FLOW] Lobby feedback:', message);
        feedback.textContent = message;
        feedback.classList.toggle('success', success);
    }

    function getUserName() {
        const value = userNameInput.value.trim();
        if (value.length < 2 || value.length > 24) {
            throw new Error('Username must be between 2 and 24 characters.');
        }
        return value;
    }

    async function apiRequest(path, body) {
        console.info('[BINGO FLOW] Lobby API request:', path);
        const response = await fetch(apiBaseUrl + path, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        const payload = await response.json().catch(() => ({}));
        console.info('[BINGO FLOW] Lobby API response:', { path, httpStatus: response.status, payload });
        if (!response.ok || payload.status !== 'success') {
            throw new Error(payload.message || 'Request failed (' + response.status + ').');
        }
        return payload;
    }

    function setBusy(busy) {
        createButton.disabled = busy || !apiBaseUrl;
        joinButton.disabled = busy || !apiBaseUrl;
        createButton.textContent = busy ? 'Please wait…' : 'Create a room';
    }

    function showRoom(result, userName) {
        console.info('[BINGO FLOW] Room ready:', { roomCode: result.roomCode, userName });
        pendingSession = {
            roomCode: result.roomCode,
            userName,
            playerToken: result.playerToken
        };
        roomCodeDisplay.textContent = result.roomCode;
        roomStatus.textContent = 'Room ready. Share this code, then enter Bingo.';
        roomCard.classList.remove('hidden');
        setFeedback('Room is ready. Share the code with the other player.', true);
    }

    if (!apiBaseUrl) {
        setFeedback('Backend URL is not configured in js/config.js. You can still play offline.');
        createButton.disabled = true;
        joinButton.disabled = true;
    }

    createButton.addEventListener('click', async () => {
        console.info('[BINGO FLOW] Create room clicked');
        setFeedback('');
        try {
            if (!apiBaseUrl) throw new Error('Backend URL is not configured in js/config.js.');
            const userName = getUserName();
            setBusy(true);
            const result = await apiRequest('/games/bingo/get-room-code', { userName });
            showRoom(result, userName);
        } catch (error) {
            console.error('[BINGO FLOW] Create room failed:', error);
            setFeedback(error.message || 'Could not create room.');
        } finally {
            setBusy(false);
        }
    });

    joinButton.addEventListener('click', async () => {
        console.info('[BINGO FLOW] Join room clicked');
        setFeedback('');
        try {
            if (!apiBaseUrl) throw new Error('Backend URL is not configured in js/config.js.');
            const userName = getUserName();
            const roomCode = roomCodeInput.value.trim().toUpperCase();
            if (!roomCode) throw new Error('Enter the room code first.');
            setBusy(true);
            const result = await apiRequest('/games/bingo/join-room', { userName, roomCode });
            showRoom(result, userName);
        } catch (error) {
            console.error('[BINGO FLOW] Join room failed:', error);
            setFeedback(error.message || 'Could not join room.');
        } finally {
            setBusy(false);
        }
    });

    enterRoomButton.addEventListener('click', () => {
        if (!pendingSession) {
            console.warn('[BINGO FLOW] Enter Bingo clicked without a pending room session');
            return;
        }
        sessionStorage.setItem('BINGO_ROOM_SESSION', JSON.stringify(pendingSession));
        const isDebugger = pendingSession.userName.toLowerCase() === 'zendacrox';
        const destination = isDebugger ? 'debugger.html' : 'family.html';
        console.info('[BINGO FLOW] Entering game page:', destination);
        window.location.href = destination;
    });

    copyButton.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(roomCodeDisplay.textContent);
            copyButton.textContent = 'Copied!';
            console.info('[BINGO FLOW] Room code copied');
        } catch (error) {
            console.warn('[BINGO FLOW] Clipboard copy failed:', error);
            setFeedback('Copy is unavailable. Select the room code and copy it manually.');
        }
    });

    offlineButton.addEventListener('click', () => {
        console.info('[BINGO FLOW] User selected Play offline instead');
        window.location.href = 'offline.html';
    });

    roomCodeInput.addEventListener('input', () => {
        roomCodeInput.value = roomCodeInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    });

    console.info('[BINGO FLOW] 07 - Lobby initialized and event handlers attached');
})();
