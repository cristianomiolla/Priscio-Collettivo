// Mascotte del footer: sbuca quando si arriva in fondo e segue il mouse con gli occhi
(function() {
    const peek = document.querySelector('.footer-peek');
    const pupils = [...peek.querySelectorAll('ellipse')].map(el => ({ el, x: Number(el.getAttribute('cx')) }));
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    let out = false;

    new IntersectionObserver(([entry]) => {
        out = entry.isIntersecting;
        peek.classList.toggle('is-out', out);
    }, { threshold: 0.4 }).observe(peek.parentElement);

    window.addEventListener('mousemove', (e) => {
        if (!out || !finePointer.matches) return;
        const r = peek.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height * 0.6);
        const d = Math.hypot(dx, dy) || 1;
        const k = Math.min(1, d / 160) / d;
        pupils.forEach(({ el, x }) => {
            el.setAttribute('cx', (x - 5 + dx * k * 6).toFixed(2));
            el.setAttribute('cy', (303 + dy * k * 4).toFixed(2));
        });
    }, { passive: true });
})();
