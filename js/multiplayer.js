(() => {
    const byId = id => document.getElementById(id);

    const elements = {
        serverUrl: byId("serverUrl"),
        playerName: byId("playerName"),
        connectButton: byId("connectButton"),
        connectionStatus: byId("connectionStatus"),
        roomActions: byId("roomActions"),
        createRoomButton: byId("createRoomButton"),
        roomCodeInput: byId("roomCodeInput"),
        joinRoomButton: byId("joinRoomButton"),
        roomInfo: byId("roomInfo"),
        roomCodeDisplay: byId("roomCodeDisplay"),
        hostStatus: byId("hostStatus"),
        playerList: byId("playerList"),
        message: byId("multiplayerMessage")
    };

    let currentRoom = null;
    let currentPlayerId = null;

    function showMessage(message) {
        elements.message.textContent = message;
    }

    function setConnectionStatus(connected) {
        elements.connectionStatus.textContent =
            connected ? "Connected" : "Offline";

        elements.connectionStatus.classList.toggle("online", connected);
        elements.roomActions.classList.toggle("hidden", !connected);
        elements.createRoomButton.disabled = !connected;
        elements.joinRoomButton.disabled = !connected;
        elements.connectButton.disabled = connected;
    }

    function renderRoom(room) {
        if (!room) return;

        currentRoom = room;
        elements.roomInfo.classList.remove("hidden");
        elements.roomCodeDisplay.textContent = room.roomCode;

        const isHost = room.hostPlayerId === currentPlayerId;
        const host = room.players.find(
            player => player.playerId === room.hostPlayerId
        );

        elements.hostStatus.textContent = isHost
            ? "You are the host"
            : "Host: " + (host?.username || "Unknown");

        elements.playerList.replaceChildren();

        for (const player of room.players) {
            const item = document.createElement("li");
            const hostLabel =
                player.playerId === room.hostPlayerId ? " (Host)" : "";
            const connectionLabel =
                player.connected ? "" : " — reconnecting";

            item.textContent =
                player.username + hostLabel + connectionLabel;

            elements.playerList.appendChild(item);
        }
    }

    function validatePlayerName() {
        const username = elements.playerName.value.trim();

        if (!username) {
            showMessage("Enter your name first.");
            elements.playerName.focus();
            return null;
        }

        return username;
    }

    function connect() {
        const url = elements.serverUrl.value.trim();

        if (!url) {
            showMessage("Enter the WebSocket server URL.");
            elements.serverUrl.focus();
            return;
        }

        if (!/^wss?:\/\//i.test(url)) {
            showMessage("URL must start with ws:// or wss://");
            return;
        }

        elements.connectButton.disabled = true;
        showMessage("Connecting...");

        BingoMultiplayer.connect(url)
            .then(() => {
                setConnectionStatus(true);
                showMessage("Connected. Create a room or join one.");
            })
            .catch(error => {
                setConnectionStatus(false);
                showMessage(error.message);
            });
    }

    function createRoom() {
        const username = validatePlayerName();
        if (!username) return;

        try {
            BingoMultiplayer.send("create_room", { username });
            showMessage("Creating room...");
        } catch (error) {
            showMessage(error.message);
        }
    }

    function joinRoom() {
        const username = validatePlayerName();
        if (!username) return;

        const roomCode = elements.roomCodeInput.value.trim().toUpperCase();

        if (!/^[A-HJ-NP-Z2-9]{6}$/.test(roomCode)) {
            showMessage("Enter a valid 6-character room code.");
            elements.roomCodeInput.focus();
            return;
        }

        try {
            BingoMultiplayer.send("join_room", { roomCode, username });
            showMessage("Joining room...");
        } catch (error) {
            showMessage(error.message);
        }
    }

    elements.connectButton.addEventListener("click", connect);
    elements.createRoomButton.addEventListener("click", createRoom);
    elements.joinRoomButton.addEventListener("click", joinRoom);

    elements.roomCodeInput.addEventListener("input", () => {
        elements.roomCodeInput.value =
            elements.roomCodeInput.value.toUpperCase();
    });

    BingoMultiplayer.on("connected", () => setConnectionStatus(true));

    BingoMultiplayer.on("disconnected", () => {
        setConnectionStatus(false);
        showMessage("Disconnected from server.");
    });

    BingoMultiplayer.on("connection_error", event => {
        setConnectionStatus(false);
        showMessage(event.message || "Connection failed.");
    });

    BingoMultiplayer.on("protocol_error", event => {
        showMessage(event.message || "Invalid server response.");
    });

    BingoMultiplayer.on("room_created", result => {
        currentPlayerId = result.playerId;
        renderRoom(result.room);
        showMessage("Room created. Share the room code with players.");
    });

    BingoMultiplayer.on("room_joined", result => {
        currentPlayerId = result.playerId;
        renderRoom(result.room);
        showMessage("You joined the room.");
    });

    BingoMultiplayer.on("player_joined", event => {
        renderRoom(event.room);
        showMessage(
            (event.player?.username || "A player") + " joined the room."
        );
    });

    BingoMultiplayer.on("player_reconnected", room => {
        renderRoom(room);
        showMessage("A player reconnected.");
    });

    BingoMultiplayer.on("player_disconnected", event => {
        renderRoom(event.room);
        showMessage("A player disconnected. Reconnect grace period started.");
    });

    BingoMultiplayer.on("host_changed", event => {
        renderRoom(event.room);
        showMessage(
            event.host?.playerId === currentPlayerId
                ? "You are now the host."
                : (event.host?.username || "A player") + " is now the host."
        );
    });

    BingoMultiplayer.on("error", event => {
        showMessage(event.message || "Server error.");
    });

    setConnectionStatus(false);
})();
