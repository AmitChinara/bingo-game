(() => {
    console.info('[BINGO FLOW] 01 - startup.js entered');

    const startupStatus = document.getElementById('startupStatus');
    const onlineLobby = document.getElementById('onlineLobby');
    const apiBaseUrl = window.BINGO_CONFIG?.API_BASE_URL?.trim().replace(/\/$/, '');

    console.info('[BINGO FLOW] 02 - Startup elements found:', {
        startupStatus: Boolean(startupStatus),
        onlineLobby: Boolean(onlineLobby),
        apiBaseUrl: apiBaseUrl || '(missing)'
    });

    function openOffline(reason) {
        console.warn('[BINGO FLOW] Redirecting to offline.html. Reason:', reason);
        window.location.replace('offline.html');
    }

    function loadLobby() {
        console.info('[BINGO FLOW] Backend healthy. Revealing online lobby.');
        startupStatus.hidden = true;
        onlineLobby.hidden = false;

        const script = document.createElement('script');
        script.src = 'js/lobby.js';
        script.onload = () => console.info('[BINGO FLOW] 05 - lobby.js loaded successfully');
        script.onerror = () => openOffline('Could not load js/lobby.js');
        document.body.appendChild(script);
        console.info('[BINGO FLOW] 04 - Requested js/lobby.js');
    }

    async function checkBackend() {
        console.info('[BINGO FLOW] 03 - Starting backend health check');
        if (!apiBaseUrl) {
            openOffline('API_BASE_URL is missing');
            return;
        }

        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => {
            console.warn('[BINGO FLOW] Health check timed out after 4 seconds');
            controller.abort();
        }, 4000);

        try {
            const healthUrl = apiBaseUrl + '/generic/health';
            console.info('[BINGO FLOW] Checking:', healthUrl);
            const response = await fetch(healthUrl, {
                method: 'GET',
                cache: 'no-store',
                signal: controller.signal
            });
            console.info('[BINGO FLOW] Health endpoint HTTP status:', response.status);
            if (!response.ok) throw new Error('Health check returned HTTP ' + response.status);

            const result = await response.json();
            console.info('[BINGO FLOW] Health response:', result);
            if (result.status !== 'healthy') throw new Error('Backend response status was not healthy');

            loadLobby();
        } catch (error) {
            console.error('[BINGO FLOW] Health check failed:', error);
            openOffline(error.name === 'AbortError' ? 'Health check timed out' : (error.message || 'Network/CORS error'));
        } finally {
            window.clearTimeout(timeoutId);
        }
    }

    checkBackend();
})();
