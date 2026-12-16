/**
 * Testi del sito: prende le stringhe da it.js e le inserisce nella pagina.
 */
const I18n = (() => {
    const t = (key) => it[key] !== undefined ? it[key] : key;

    function init() {
        document.querySelectorAll('[data-i18n]').forEach(el => {
            el.innerHTML = t(el.getAttribute('data-i18n'));
        });

        // Descrizioni dei progetti
        document.querySelectorAll('[data-i18n-desc]').forEach(el => {
            el.setAttribute('data-description', t(el.getAttribute('data-i18n-desc')));
        });
    }

    return { init, t };
})();
