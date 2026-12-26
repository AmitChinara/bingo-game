(() => {
    const apiBaseUrl = window.BINGO_CONFIG?.API_BASE_URL?.trim();

    // No backend URL configured: keep the original single-player experience.
    if (!apiBaseUrl) return;

    let playerHasStartedInteracting = false;
    const markInteraction = () => {
        playerHasStartedInteracting = true;
    };

    window.addEventListener("pointerdown", markInteraction, { once: true });
    window.addEventListener("keydown", markInteraction, { once: true });

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 2500);

    fetch(`${apiBaseUrl.replace(/\/$/, "")}/generic/health`, {
        method: "GET",
        mode: "cors",
        cache: "no-store",
        signal: controller.signal
    })
        .then(response => {
            if (!response.ok) throw new Error(`Health check failed: HTTP ${response.status}`);
            return response.json();
        })
        .then(payload => {
            if (payload?.status !== "healthy") {
                throw new Error("Backend did not report a healthy status");
            }

            // Never interrupt a player who has already started the offline game.
            if (!playerHasStartedInteracting) {
                window.location.replace("lobby.html");
            }
        })
        .catch(() => {
            // Backend offline, unreachable, timed out, or blocked by CORS:
            // intentionally do nothing. The original game remains available.
        })
        .finally(() => window.clearTimeout(timeoutId));
})();
