(function() {
    const home = document.getElementById('home');
    const title = document.getElementById('hero-title');
    const lead = document.getElementById('hero-lead');
    const shape = document.getElementById('hero-shape');
    const cta = home.querySelector('.cta-button');
    const textEl = document.getElementById('hero-text');
    const phraseEl = document.getElementById('hero-phrase');
    const body = shape.querySelector('.hero-shape-body');
    const eyes = shape.querySelector('.hero-eyes');
    const [eyeL, eyeR] = eyes.children;
    const [pupilL, pupilR] = shape.querySelectorAll('.hero-pupil');

    const mobile = window.matchMedia('(max-width: 768px), (max-aspect-ratio: 1/1)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

    const HOLD = 2700;      // durata di ogni frase
    const MORPH = 1000;     // durata della deformazione
    const SAMPLES = 360;    // punti del contorno

    // ---------- Costruzione delle sagome ----------
    // Ogni sagoma è una lista di punti [x, y, spigolo] dentro un riquadro W x H
    const arc = (cx, cy, r, from, to) => {
        const pts = [];
        for (let i = 0; i <= 14; i++) {
            const a = from + (to - from) * i / 14;
            pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
        }
        return pts;
    };

    // Rettangolo stondato in senso orario; extra = punti aggiunti sui lati
    const roundRect = (x, y, w, h, r, extra = {}) => {
        const P = Math.PI;
        return [
            ...arc(x + r, y + r, r, P, P * 1.5),
            ...(extra.top || []),
            ...arc(x + w - r, y + r, r, P * 1.5, P * 2),
            ...(extra.right || []),
            ...arc(x + w - r, y + h - r, r, 0, P / 2),
            ...(extra.bottom || []),
            ...arc(x + r, y + h - r, r, P / 2, P)
        ];
    };

    // Distribuisce i punti lungo il contorno, mantenendo vivi gli spigoli
    const resample = (poly) => {
        const n = poly.length;
        const lengths = [0];
        for (let i = 0; i < n; i++) {
            const a = poly[i], b = poly[(i + 1) % n];
            lengths.push(lengths[i] + Math.hypot(b[0] - a[0], b[1] - a[1]));
        }
        const total = lengths[n];
        const out = [];
        let seg = 0;
        for (let k = 0; k < SAMPLES; k++) {
            const d = total * k / SAMPLES;
            while (lengths[seg + 1] < d) seg++;
            const a = poly[seg], b = poly[(seg + 1) % n];
            const t = (d - lengths[seg]) / ((lengths[seg + 1] - lengths[seg]) || 1);
            out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        }
        poly.forEach((p, i) => {
            if (p[2]) out[Math.round(lengths[i] / total * SAMPLES) % SAMPLES] = [p[0], p[1]];
        });
        return out;
    };

    const shapes = {
        // Brand: i petali irregolari della mascotte, che escono dal riquadro
        flower(W, H) {
            const u = Math.min(W, H);
            const inset = u * 0.075;
            const base = resample(roundRect(inset, inset, W - inset * 2, H - inset * 2, u * 0.34));
            const length = [0.27, 0.34, 0.22, 0.33, 0.24, 0.2, 0.31, 0.23, 0.34, 0.21, 0.3, 0.24];
            const count = length.length;
            const pts = [];
            for (let i = 0; i < count; i++) {
                const a = base[Math.floor(i / count * SAMPLES)];
                const b = base[Math.floor((i + 1) / count * SAMPLES) % SAMPLES];
                const dx = b[0] - a[0], dy = b[1] - a[1];
                const len = Math.hypot(dx, dy) || 1;
                const out = u * length[i];
                pts.push([a[0], a[1], true]);
                for (let j = 1; j < 20; j++) {
                    const t = j / 20 * Math.PI;
                    const along = 0.5 - 0.53 * Math.sign(Math.cos(t)) * Math.pow(Math.abs(Math.cos(t)), 0.9);
                    const up = Math.pow(Math.sin(t), 0.8) * out;
                    pts.push([a[0] + dx * along + dy / len * up, a[1] + dy * along - dx / len * up]);
                }
            }
            return pts;
        },
        // App: un telefono, con i tasti laterali
        phone(W, H) {
            const u = Math.min(W, H);
            const b = u * 0.035;
            const key = (y1, y2) => [[W, y1, true], [W + b, y1, true], [W + b, y2, true], [W, y2, true]];
            return roundRect(0, 0, W, H, u * 0.17, {
                right: [...key(H * 0.26, H * 0.4), ...key(H * 0.46, H * 0.6)]
            });
        },
        // Social: un fumetto
        bubble(W, H) {
            const u = Math.min(W, H);
            const x = u * 0.42;
            return roundRect(-u * 0.04, 0, W + u * 0.08, H, u * 0.4, {
                bottom: [[x + u * 0.16, H, true], [x - u * 0.14, H + u * 0.2, true], [x, H, true]]
            });
        },
        // Idea: una massa ancora senza forma, che non sta mai ferma
        blob(W, H, time) {
            const u = Math.min(W, H);
            const pts = [];
            for (let i = 0; i < 180; i++) {
                const a = Math.PI + i / 180 * Math.PI * 2;
                const c = Math.cos(a), s = Math.sin(a);
                const wave = u * (0.04 * Math.sin(a * 3 + time * 1.3) + 0.03 * Math.sin(a * 5 - time * 1.7 + 1) + 0.018 * Math.sin(a * 8 + time));
                pts.push([
                    W / 2 + Math.sign(c) * Math.pow(Math.abs(c), 0.55) * (W / 2 + u * 0.05) + c * wave,
                    H / 2 + Math.sign(s) * Math.pow(Math.abs(s), 0.55) * (H / 2 + u * 0.05) + s * wave
                ]);
            }
            return pts;
        }
    };
    const order = ['flower', 'phone', 'bubble', 'blob'];

    // ---------- Misure ----------
    const ctx = document.createElement('canvas').getContext('2d');
    const measure = (text, weight, spacing) => {   // larghezza in em
        ctx.font = `${weight} 100px "Jost", sans-serif`;
        return ctx.measureText(text).width / 100 + text.length * spacing;
    };
    let index = 0;
    let box = [0, 0];     // riquadro comune a tutte le sagome
    let points = null;    // contorno disegnato in questo momento
    let from = null;      // contorno di partenza della deformazione
    let morphStart = 0;
    let lastChange = 0;
    let still = {};       // contorni gia' calcolati delle sagome ferme
    let drawn = null;     // ultimo contorno scritto nella pagina
    let size = '';

    const phrases = () => I18n.t('hero.phrases');

    function layout() {
        const small = mobile.matches;
        const height = home.clientHeight - parseFloat(getComputedStyle(home).paddingTop);
        const widest = Math.max(measure(I18n.t('hero.lead'), 800, -0.04), ...phrases().map(p => measure(p, 800, -0.04)));

        // Proporzioni in em: margini, occhi, due righe di testo, spazio per il pulsante
        const side = small ? 0.7 : 0.85;
        const top = 0.55, eyeH = 1.2, gap = 0.22, bottom = small ? 1.05 : 0.95;   // bottom = aria sopra e sotto il pulsante
        const button = cta.offsetHeight;
        const wEm = widest + side * 2;
        const hEm = top + eyeH + gap + 2 + bottom;
        const f = Math.min(home.clientWidth * (small ? 0.72 : 0.48) / wEm, (height * 0.53 - button) / hEm);

        box = [wEm * f, hEm * f + button];
        still = {};
        cta.style.bottom = bottom * 0.58 * f + 'px';
        title.style.fontSize = f + 'px';
        shape.style.width = box[0] + 'px';
        shape.style.height = box[1] + 'px';
        // Scritta un po' piu' piccola del suo spazio, centrata in altezza: la mascotte non cambia
        const textScale = 0.88;
        textEl.style.fontSize = textScale + 'em';
        textEl.style.top = (top + eyeH + gap + 1 - textScale) * f + 'px';

        // Occhi: stesse proporzioni della mascotte, centrati sopra la frase
        const scale = eyeH * f / 22.3;
        eyes.setAttribute('transform', `translate(${box[0] / 2 - 218.5 * scale} ${top * f - 287.5 * scale}) scale(${scale})`);
        body.style.strokeWidth = 0.1 * f;

        lead.textContent = I18n.t('hero.lead');
        setPhrase(false);
    }

    // Solo la massa informe si muove di continuo: le altre sagome si calcolano una volta
    const target = (time) => {
        const name = order[index % order.length];
        if (name === 'blob' && !reduced.matches) return resample(shapes.blob(...box, time / 1000));
        if (!still[name]) still[name] = resample(shapes[name](...box, 0));
        return still[name];
    };

    function setPhrase(animate) {
        const text = phrases()[index];
        if (!animate || reduced.matches || !phraseEl.animate) {
            phraseEl.getAnimations?.().forEach(a => a.cancel());
            phraseEl.textContent = text;
            return;
        }
        const out = phraseEl.animate(
            [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-25%) scale(0.94)', opacity: 0 }],
            { duration: 130, easing: 'ease-in' }
        );
        out.onfinish = () => {
            phraseEl.textContent = phrases()[index];
            phraseEl.animate(
                [{ transform: 'translateY(45%) rotate(4deg)', opacity: 0 }, { transform: 'none', opacity: 1 }],
                { duration: 460, easing: 'cubic-bezier(0.2, 1.7, 0.4, 1)' }
            );
        };
    }

    function next(now) {
        index = (index + 1) % phrases().length;
        lastChange = now;
        from = points;
        morphStart = now;
        setPhrase(true);
    }

    // ---------- Occhi ----------
    let mouse = null;
    let look = [0, 0];
    window.addEventListener('mousemove', (e) => { mouse = [e.clientX, e.clientY]; }, { passive: true });

    // Scrive un attributo solo se e' cambiato
    const written = new Map([eyeL, eyeR, pupilL, pupilR].map(el => [el, {}]));
    const setAttr = (el, name, value) => {
        if (typeof value === 'number') value = value.toFixed(2);
        if (written.get(el)[name] === value) return;
        written.get(el)[name] = value;
        el.setAttribute(name, value);
    };

    function updateEyes(now) {
        const sinceChange = now - lastChange;
        let goal;
        if (sinceChange < 750 || !mouse || !finePointer.matches) {
            // Guarda la frase
            goal = [0, 1];
            if (sinceChange > 1500) goal = [Math.sin(now / 900) * 0.6, 0.3];
        } else {
            const r = eyes.getBoundingClientRect();
            const dx = mouse[0] - (r.left + r.width / 2), dy = mouse[1] - (r.top + r.height / 2);
            const d = Math.hypot(dx, dy) || 1;
            const k = Math.min(1, d / 160);
            goal = [dx / d * k, dy / d * k];
        }
        look = look.map((v, i) => v + (goal[i] - v) * 0.16);
        const blink = now % 3400 < 130 && !reduced.matches ? 0.1 : 1;
        [[eyeL, pupilL, 207.5, 309.77], [eyeR, pupilR, 244.6, 309.77]].forEach(([eye, pupil, cx, lid]) => {
            setAttr(eye, 'transform', `translate(0 ${lid * (1 - blink)}) scale(1 ${blink})`);
            setAttr(pupil, 'cx', cx - 5 + look[0] * 6);
            setAttr(pupil, 'cy', 303 + look[1] * 4);
        });
    }

    // ---------- Ciclo di animazione ----------
    let visible = true;
    let frame = 0;
    const draw = () => {
        if (points === drawn) return;
        drawn = points;
        const d = 'M' + points.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z';
        body.setAttribute('d', d);
    };

    function tick(now) {
        frame = 0;
        if (!visible) return;
        if (now - lastChange > HOLD) next(now);

        const goal = target(now);
        const t = (now - morphStart) / MORPH;
        if (from && t < 1 && !reduced.matches) {
            const e = 1 - Math.exp(-6 * t) * Math.cos(11 * t);   // scatto elastico
            points = goal.map((p, i) => [from[i][0] + (p[0] - from[i][0]) * e, from[i][1] + (p[1] - from[i][1]) * e]);
        } else {
            from = null;
            points = goal;
        }
        draw();
        updateEyes(now);
        frame = requestAnimationFrame(tick);
    }
    const play = () => { if (!frame) frame = requestAnimationFrame(tick); };

    new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) { lastChange = performance.now(); play(); }
    }).observe(home);

    // Un clic su Spiky lo fa cambiare subito
    shape.addEventListener('click', () => next(performance.now()));

    function refresh() {
        title.setAttribute('aria-label', I18n.t('hero.lead') + ' ' + phrases().join(', '));
        from = null;
        size = `${home.clientWidth}x${home.clientHeight}`;
        layout();
    }

    I18n.init();
    refresh();
    points = target(0);
    draw();
    lastChange = performance.now();
    play();

    // Sui telefoni "resize" scatta anche quando la barra del browser si nasconde: ricalcola solo se serve
    window.addEventListener('resize', () => {
        if (size !== `${home.clientWidth}x${home.clientHeight}`) refresh();
    });
    // Il font arriva dopo: a quel punto le misure vanno rifatte
    if (document.fonts) {
        document.fonts.load('800 100px "Jost"').then(refresh, () => {});
    }
})();
