/*
 * Local Tailscale testing backend.
 * Frontend is served from this PC; phones on the same Tailnet can reach it
 * through the PC's Tailscale IPv4 address.
 * For NAS deployment, replace this with the NAS Tailscale Serve HTTPS URL.
 * Keep the trailing slash off. Public index.html does not load this config.
 */
window.BINGO_CONFIG = Object.freeze({
    API_BASE_URL: "http://100.71.28.86:6001"
});
