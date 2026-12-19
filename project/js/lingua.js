(function() {
    const button = document.querySelector('.hero-head .cta-button');
    const tongue = button.querySelector('.cta-tongue');
    const body = button.querySelector('.tongue-body');
    const groove = button.querySelector('.tongue-groove');
    const shine = button.querySelector('.tongue-shine');
    const wet = button.querySelector('.cta-wet');
    const labels = button.querySelectorAll('.cta-label');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

    // Molla: v = valore, s = velocita', to = arrivo, k = forza, c = attrito
    const spring = (k, c) => ({ v: 0, s: 0, to: 0, k, c });
    const rise = spring(230, 15);     // quanto e' salita (0-1)
    const spread = spring(120, 11);   // quanto si e' allargata: parte dopo, cosi' prima si allunga
    const root = spring(110, 15);     // base, entra dal lato del mouse
    const tip = spring(85, 7);        // punta: la piu' molle, resta indietro e oscilla
    const springs = [rise, spread, root, tip];

    let W = 0, H = 0, inside = false, frame = 0, last = 0;

    const step = (dt) => {
        spread.to = inside ? Math.max(0, Math.min(1, (rise.v - 0.45) * 2)) : 0;
        springs.forEach(p => {
            p.s += ((p.to - p.v) * p.k - p.s * p.c) * dt;
            p.v += p.s * dt;
        });
    };

    function draw() {
        const n = (x) => x.toFixed(1);
        const half = W * (0.2 + 0.26 * spread.v);          // mezza larghezza
        const top = H * (1.12 - 1.04 * rise.v);            // altezza della punta
        const floor = H + 14;
        const len = floor - top;
        const cx = W / 2 + root.v;
        const tx = cx + tip.v;                             // la punta si piega rispetto alla base

        // Punta unica e tonda
        const d = `M${n(cx - half)} ${n(floor)}`
            + `C${n(cx - half)} ${n(top + len * 0.24)} ${n(tx - half * 0.8)} ${n(top)} ${n(tx)} ${n(top)}`
            + `C${n(tx + half * 0.8)} ${n(top)} ${n(cx + half)} ${n(top + len * 0.24)} ${n(cx + half)} ${n(floor)}Z`;
        body.setAttribute('d', d);
        wet.style.clipPath = `path("${d}")`;
        groove.setAttribute('d', `M${n((tx + cx) / 2)} ${n(top + len * 0.5)}Q${n((tx + cx * 3) / 4)} ${n(top + len * 0.75)} ${n(cx)} ${n(floor)}`);
        shine.setAttribute('d', `M${n(tx - half * 0.66)} ${n(top + len * 0.2)}Q${n(tx - half * 0.5)} ${n(top + len * 0.11)} ${n(tx - half * 0.3)} ${n(top + len * 0.1)}`);

        // La lingua, rimbalzando, spinge in su la scritta
        const push = Math.max(-5, Math.min(2, (1 - rise.v) * H * 0.55)) * Math.min(1, Math.max(0, rise.v * 4 - 3));
        labels.forEach(l => { l.style.transform = `translateY(${push.toFixed(2)}px)`; });
    }

    function tick(now) {
        let time = Math.min(0.05, (now - last) / 1000);
        last = now;
        for (; time > 0; time -= 0.004) step(Math.min(0.004, time));
        draw();
        const still = springs.every(p => Math.abs(p.to - p.v) < 0.004 && Math.abs(p.s) < 0.02);
        frame = still ? 0 : requestAnimationFrame(tick);
    }

    function wake() {
        if (reduced.matches) {
            rise.v = rise.to;
            spread.v = inside ? 1 : 0;
            root.v = tip.v = 0;
            springs.forEach(p => { p.s = 0; });
            draw();
        } else if (!frame) {
            last = performance.now();
            frame = requestAnimationFrame(tick);
        }
    }

    // Posizione del mouse rispetto al centro, da -1 a 1
    const side = (e) => {
        const r = button.getBoundingClientRect();
        return Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width * 2 - 1));
    };

    function show(from) {
        if (!tongue.offsetWidth) return;   // nascosta su telefoni e tablet (style.css)
        W = button.offsetWidth;
        H = button.offsetHeight;
        if (rise.v < 0.05) {               // nasce dove entra il mouse
            root.v = from * W * 0.26;
            tip.v = 0;
        }
        inside = true;
        rise.k = 230; rise.c = 15;
        rise.to = 1;
        tip.s = -from * W * 1.6;           // colpo di frusta verso il centro
        wake();
    }
    function hide() {
        inside = false;
        rise.k = 190; rise.c = 24;         // rientra senza rimbalzare
        rise.to = 0;
        tip.to = 0;
        wake();
    }

    button.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'mouse') return;
        show(side(e));
    });
    button.addEventListener('pointermove', (e) => {
        if (!inside || e.pointerType !== 'mouse') return;
        tip.to = side(e) * W * 0.06;       // la punta segue il mouse
        wake();
    });
    button.addEventListener('pointerleave', hide);
    button.addEventListener('focus', () => { if (button.matches(':focus-visible')) show(0); });
    button.addEventListener('blur', hide);
})();
