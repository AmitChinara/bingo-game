/*
 * NAS Tailscale Serve backend.
 * Frontend clients must be connected to the same Tailnet to reach this API.
 * Used by the startup lobby and online game pages.
 * Keep the trailing slash off.
 */
window.BINGO_CONFIG = Object.freeze({
    API_BASE_URL: "https://sarba-nas.taile14d72.ts.net"
});
