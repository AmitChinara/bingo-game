(() => {
    const apiBaseUrl = window.BINGO_CONFIG?.API_BASE_URL?.trim().replace(/\/$/, '');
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
        const response = await fetch(apiBaseUrl + path, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        const payload = await response.json().catch(() => ({}));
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
        setFeedback('');
        try {
            if (!apiBaseUrl) throw new Error('Backend URL is not configured in js/config.js.');
            const userName = getUserName();
            setBusy(true);
            const result = await apiRequest('/games/bingo/get-room-code', { userName });
            showRoom(result, userName);
        } catch (error) {
            setFeedback(error.message || 'Could not create room.');
        } finally {
            setBusy(false);
        }
    });

    joinButton.addEventListener('click', async () => {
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
            setFeedback(error.message || 'Could not join room.');
        } finally {
            setBusy(false);
        }
    });

    enterRoomButton.addEventListener('click', () => {
        if (!pendingSession) return;
        sessionStorage.setItem('BINGO_ROOM_SESSION', JSON.stringify(pendingSession));
        const isDebugger = pendingSession.userName.toLowerCase() === 'zendacrox';
        window.location.href = isDebugger ? 'debugger.html' : 'family.html';
    });

    copyButton.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(roomCodeDisplay.textContent);
            copyButton.textContent = 'Copied!';
        } catch {
            setFeedback('Copy is unavailable. Select the room code and copy it manually.');
        }
    });

    offlineButton.addEventListener('click', () => {
        window.location.href = 'offline.html';
    });

    roomCodeInput.addEventListener('input', () => {
        roomCodeInput.value = roomCodeInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    });
})();