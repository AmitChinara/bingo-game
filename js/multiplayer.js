(() => {
    const listeners = new Map();

    let socket = null;

    function emit(eventName, payload) {
        const callbacks = listeners.get(eventName);

        if (!callbacks) {
            return;
        }

        for (const callback of callbacks) {
            callback(payload);
        }
    }

    function on(eventName, callback) {
        if (typeof callback !== "function") {
            throw new TypeError("Callback must be a function");
        }

        if (!listeners.has(eventName)) {
            listeners.set(eventName, new Set());
        }

        listeners.get(eventName).add(callback);

        return () => {
            listeners.get(eventName)?.delete(callback);
        };
    }

    function connect(url) {
        if (typeof url !== "string" || !url.trim()) {
            return Promise.reject(new Error("WebSocket URL is required"));
        }

        if (
            socket &&
            (socket.readyState === WebSocket.OPEN ||
                socket.readyState === WebSocket.CONNECTING)
        ) {
            return Promise.reject(
                new Error("A WebSocket connection is already active")
            );
        }

        return new Promise((resolve, reject) => {
            const nextSocket = new WebSocket(url);
            socket = nextSocket;

            nextSocket.addEventListener("open", () => {
                emit("connected");
                resolve();
            }, { once: true });

            nextSocket.addEventListener("message", event => {
                let message;

                try {
                    message = JSON.parse(event.data);
                } catch {
                    emit("protocol_error", {
                        message: "Server sent invalid JSON"
                    });
                    return;
                }

                if (
                    !message ||
                    typeof message.type !== "string"
                ) {
                    emit("protocol_error", {
                        message: "Server sent an invalid message"
                    });
                    return;
                }

                emit(message.type, message.data ?? {});
            });

            nextSocket.addEventListener("close", event => {
                if (socket === nextSocket) {
                    socket = null;
                }

                emit("disconnected", {
                    code: event.code,
                    reason: event.reason,
                    wasClean: event.wasClean
                });
            });

            nextSocket.addEventListener("error", () => {
                emit("connection_error", {
                    message: "WebSocket connection failed"
                });

                if (nextSocket.readyState !== WebSocket.OPEN) {
                    reject(new Error("WebSocket connection failed"));
                }
            }, { once: true });
        });
    }

    function send(type, data = {}) {
        if (!socket || socket.readyState !== WebSocket.OPEN) {
            throw new Error("WebSocket is not connected");
        }

        socket.send(JSON.stringify({ type, data }));
    }

    function disconnect() {
        if (socket) {
            socket.close(1000, "Client disconnected");
            socket = null;
        }
    }

    function isConnected() {
        return Boolean(socket && socket.readyState === WebSocket.OPEN);
    }

    window.BingoMultiplayer = Object.freeze({
        connect,
        send,
        on,
        disconnect,
        isConnected
    });
})();
