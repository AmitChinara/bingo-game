/*
 * Local development backend.
 * For NAS deployment, replace this with the NAS Tailscale Serve HTTPS URL.
 * Keep the trailing slash off. Public index.html does not load this config.
 */
window.BINGO_CONFIG = Object.freeze({
    API_BASE_URL: "http://localhost:6001"
});
