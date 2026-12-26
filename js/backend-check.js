(() => {
    const apiBaseUrl = window.BINGO_CONFIG?.API_BASE_URL?.trim();

    // No backend URL configured: the game remains fully offline.
    if (!apiBaseUrl) return;

    // This is a one-time availability check only. It never starts an online
    // session, creates a room, sends player information, or redirects the user.
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 2500);

    fetch(`${apiBaseUrl.replace(/\/$/, "")}/generic/health`, {
        method: "GET",
        mode: "cors",
        cache: "no-store",
        signal: controller.signal
    })
        .then(response => {
            if (!response.ok) {
                throw new Error(`Health check failed: HTTP ${response.status}`);
            }
            return response.json();
        })
        .then(payload => {
            if (payload?.status !== "healthy") {
                throw new Error("Backend did not report a healthy status");
            }

            // Diagnostic result only; never interrupt offline gameplay.
            console.info("[Bingo] NAS backend health check: healthy");
        })
        .catch(error => {
            // Unreachable, timed out, or blocked by CORS/mixed-content.
            // Offline gameplay remains available and unchanged.
            console.info("[Bingo] NAS backend health check unavailable:", error.message);
        })
        .finally(() => window.clearTimeout(timeoutId));
})();
