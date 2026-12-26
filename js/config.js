/*
 * NAS Tailscale Serve backend.
 * Frontend clients must be connected to the same Tailnet to reach this API.
 * Keep the trailing slash off. Public index.html does not load this config.
 */
window.BINGO_CONFIG = Object.freeze({
    API_BASE_URL: "https://sarba-nas.taile14d72.ts.net"
});
