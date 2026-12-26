/*
 * Set this to the public HTTPS base URL of your NAS backend.
 * Example: https://bingo-api.example.com
 *
 * Do not add /generic/health here; the health-check script adds the route.
 * Leave empty to keep the existing single-player game without a backend check.
 */
window.BINGO_CONFIG = Object.freeze({
    API_BASE_URL: ""
});
