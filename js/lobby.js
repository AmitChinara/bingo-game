(() => {
    const apiBaseUrl = window.BINGO_CONFIG?.API_BASE_URL?.trim().replace(/\/$/, "");
    const userNameInput = document.getElementById("userName");
    const roomCodeInput = document.getElementById("roomCode");
    const createButton = document.getElementById("createRoomButton");
    const joinButton = document.getElementById("joinRoomButton");
    const feedback = document.getElementById("feedback");
    const roomCard = document.getElementById("roomCard");
    const roomCodeDisplay = document.getElementById("roomCodeDisplay");
    const roomStatus = document.getElementById("roomStatus");
    const copyButton = document.getElementById("copyRoomCodeButton");

    if (!apiBaseUrl) {
        setFeedback("Backend URL is not configured yet. Add it in js/config.js, or play offline.", false);
        createButton.disabled = true;
        joinButton.disabled = true;
    }

    function setFeedback(message, success = false) {
        feedback.textContent = message;
        feedback.classList.toggle("success", success);
    }

    function getUserName() {
        const value = userNameInput.value.trim();
        if (value.length < 2 || value.length > 24) {
            throw new Error("Username must be between 2 and 24 characters.");
        }
        return value;
    }

    async function apiRequest(path, body) {
        const response = await fetch(`${apiBaseUrl}${path}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
        });

        let payload;
        try { payload = await response.json(); }
        catch { throw new Error(`Server returned an invalid response (HTTP ${response.status}).`); }

        if (!response.ok || payload.status !== "success") {
            throw new Error(payload.message || `Request failed (HTTP ${response.status}).`);
        }
        return payload;
    }

    async function registerUser(userName) {
        await apiRequest("/games/bingo/set-user-name", { userName });
    }

    function setBusy(isBusy) {
        createButton.disabled = isBusy || !apiBaseUrl;
        joinButton.disabled = isBusy || !apiBaseUrl;
        createButton.textContent = isBusy ? "Please wait…" : "Create a room";
    }

    createButton.addEventListener("click", async () => {
        setFeedback("");
        roomCard.classList.add("hidden");
        try {
            const userName = getUserName();
            setBusy(true);
            await registerUser(userName);
            const result = await apiRequest("/games/bingo/get-room-code", { userName });
            roomCodeDisplay.textContent = result.roomCode;
            roomStatus.textContent = `Room created by ${result.player1}. Share the code with your friend.`;
            roomCard.classList.remove("hidden");
            setFeedback("Your room is ready.", true);
        } catch (error) {
            setFeedback(error.message || "Could not create the room.");
        } finally {
            setBusy(false);
        }
    });

    joinButton.addEventListener("click", async () => {
        setFeedback("");
        roomCard.classList.add("hidden");
        try {
            const userName = getUserName();
            const roomCode = roomCodeInput.value.trim().toUpperCase();
            if (!roomCode) throw new Error("Enter the room code first.");
            setBusy(true);
            await registerUser(userName);
            const result = await apiRequest("/games/bingo/join-room", { userName, roomCode });
            roomCodeDisplay.textContent = result.roomCode;
            roomStatus.textContent = `You joined ${result.player1}'s room. Player 2: ${result.player2}.`;
            roomCard.classList.remove("hidden");
            setFeedback("Successfully joined the room.", true);
        } catch (error) {
            setFeedback(error.message || "Could not join the room.");
        } finally {
            setBusy(false);
        }
    });

    copyButton.addEventListener("click", async () => {
        const code = roomCodeDisplay.textContent;
        try {
            await navigator.clipboard.writeText(code);
            copyButton.textContent = "Copied!";
            window.setTimeout(() => { copyButton.textContent = "Copy room code"; }, 1600);
        } catch {
            setFeedback("Copy is unavailable in this browser. Select the room code and copy it manually.");
        }
    });

    document.getElementById("offlineButton").addEventListener("click", () => {
        window.location.href = "index.html";
    });

    roomCodeInput.addEventListener("input", () => {
        roomCodeInput.value = roomCodeInput.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
    });
})();
