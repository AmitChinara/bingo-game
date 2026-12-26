(() => {
    const startupMessage = document.getElementById('startupMessage');
    const startupStatus = document.getElementById('startupStatus');
    const onlineLobby = document.getElementById('onlineLobby');
    const apiBaseUrl = window.BINGO_CONFIG?.API_BASE_URL?.trim().replace(/\\/$/, '');

    function openOffline() {
        window.location.replace('offline.html');
    }

    function loadLobby() {
        startupStatus.hidden = true;
        onlineLobby.hidden = false;

        const script = document.createElement('script');
        script.src = 'js/lobby.js';
        script.onerror = openOffline;
        document.body.appendChild(script);
    }

    async function checkBackend() {
        if (!apiBaseUrl) {
            openOffline();
            return;
        }

        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), 4000);

        try {
            const response = await fetch(apiBaseUrl + '/generic/health', {
                method: 'GET',
                cache: 'no-store',
                signal: controller.signal
            });
            if (!response.ok) throw new Error('Health check returned HTTP ' + response.status);

            const result = await response.json();
            if (result.status !== 'healthy') throw new Error('Backend is not healthy');

            loadLobby();
        } catch (error) {
            openOffline();
        } finally {
            window.clearTimeout(timeoutId);
        }
    }

    checkBackend();
})();
