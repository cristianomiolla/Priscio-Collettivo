document.addEventListener('DOMContentLoaded', () => {
    // ===== COMPARSA DELLE IMMAGINI =====
    // Il caricamento lo decide il browser (loading="lazy"): quelle nelle sezioni nascoste non partono
    document.querySelectorAll('.work-item img, .team-member img').forEach(img => {
        const show = () => {
            img.classList.add('loaded');
            img.parentElement.classList.add('image-loaded');
        };
        if (img.complete && img.naturalWidth) show();
        else {
            img.addEventListener('load', show);
            img.addEventListener('error', show);
        }
    });

    // ===== VIDEO HERO =====
    // Si scaricano e girano solo quelli in vista; sugli schermi verticali si usa la versione leggera.
    // Entrambe le versioni sono gia' grigie e scurite: i file in hero/ restano a colori per i Servizi
    const heroWrapper = document.querySelector('.home-bg-wrapper');
    const verticalScreen = window.matchMedia('(max-width: 768px), (max-aspect-ratio: 1/1)');
    const heroInView = new Set();
    let heroVisible = true;

    const updateHeroVideo = (video) => {
        if (!heroVisible || !heroInView.has(video)) {
            video.pause();
            return;
        }
        const src = `project/asset/hero/${verticalScreen.matches ? 'mobile/' : 'desktop/'}${video.dataset.hero}.webm`;
        if (video.getAttribute('src') !== src) video.src = src;
        video.muted = true;
        video.play().catch((error) => {
            // Riproduzione bloccata (es. risparmio energetico): mostra almeno il primo fotogramma
            if (error.name === 'NotAllowedError') video.preload = 'auto';
        });
    };

    const heroObserver = new IntersectionObserver((entries) => {
        entries.forEach(({ target, isIntersecting }) => {
            if (isIntersecting) heroInView.add(target);
            else heroInView.delete(target);
            updateHeroVideo(target);
        });
    }, { root: heroWrapper, rootMargin: '0px 15%' });

    const updateHeroVideos = () => {
        heroWrapper.querySelectorAll('video').forEach(video => {
            heroObserver.observe(video);
            updateHeroVideo(video);
        });
    };
    updateHeroVideos();
    verticalScreen.addEventListener('change', updateHeroVideos);

    // Ferma le file che scorrono quando non si vedono
    const rowsObserver = new IntersectionObserver((entries) => {
        entries.forEach(({ target, isIntersecting }) => {
            target.classList.toggle('is-offscreen', !isIntersecting);
            if (target === heroWrapper && heroVisible !== isIntersecting) {
                heroVisible = isIntersecting;
                updateHeroVideos();
            }
        });
    });
    [heroWrapper, document.querySelector('.sticker-strip')].forEach(row => rowsObserver.observe(row));

    // ===== RITMO DELLA PAGINA =====
    // Con due o piu' video in riproduzione Chrome porta tutta la pagina al loro ritmo (24-30 fps)
    // e le animazioni vanno a scatti. Un video minuscolo a 60 fps, del colore della navbar,
    // la tiene a 60. Solo su computer: sui telefoni consumerebbe batteria
    if (window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 769px)').matches) {
        const pace = document.createElement('video');
        pace.className = 'page-pace';
        pace.muted = pace.loop = pace.playsInline = true;
        pace.preload = 'none';
        pace.tabIndex = -1;
        pace.setAttribute('aria-hidden', 'true');
        pace.src = 'project/asset/ritmo.webm';
        document.body.append(pace);

        const updatePace = (e) => {
            if (e.target === pace) return;
            const playing = [...document.querySelectorAll('video')].filter(v => v !== pace && !v.paused).length;
            if (playing < 2) pace.pause();
            else if (pace.paused) pace.play().catch(() => {});
        };
        // Gli eventi dei video non risalgono la pagina: si ascoltano in fase di cattura
        ['play', 'pause'].forEach(type => document.addEventListener(type, updatePace, true));
    }

    // ===== GESTIONE OVERLAY PROGETTI =====
    const workItems = document.querySelectorAll('#work .work-item');
    const overlay = document.querySelector('#project-overlay');

    if (overlay) {
        const overlayTitle = overlay.querySelector('#overlay-title');
        const overlayMediaContainer = overlay.querySelector('#overlay-media-container');
        const overlayDescription = overlay.querySelector('#overlay-description');
        const closeButton = overlay.querySelector('#close-overlay');

        // Contenuti di ogni tipo di progetto: attributi data-* in ordine di comparsa
        const overlayMedia = {
            'image': ['content'],
            'video': ['video'],
            'video-video-video-video': ['video', 'video2', 'video3', 'video4'],
            'image-video': ['image', 'video'],
            'video-image': ['video', 'image'],
            'image-video-video-image': ['image', 'video2', 'video', 'image2']
        };

        const createMedia = (key, src, title) => {
            const isVideo = key.startsWith('video');
            const el = document.createElement(isVideo ? 'video' : 'img');
            el.className = isVideo ? 'overlay-media-video' : 'overlay-media-image';
            if (isVideo) el.autoplay = el.loop = el.muted = el.playsInline = true;
            else el.alt = title;
            el.src = src;
            return el;
        };

        const openOverlay = (item) => {
            const title = item.dataset.title;
            const description = item.dataset.description;
            const type = item.dataset.type;

            // Aggiorna testo
            overlayTitle.textContent = title;

            // Converti markdown links in HTML e newline in <br> per la descrizione
            const descriptionWithLinks = description.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>').replace(/\n/g, '<br>');
            overlayDescription.innerHTML = descriptionWithLinks;

            // Su schermi stretti usa la versione verticale, se il progetto ne ha una (data-*-mobile)
            const isMobile = window.matchMedia('(max-width: 768px)').matches;
            overlayMediaContainer.replaceChildren(
                ...overlayMedia[type].map(key =>
                    createMedia(key, (isMobile && item.dataset[key + 'Mobile']) || item.dataset[key], title))
            );

            // Resetta scroll all'inizio
            overlayMediaContainer.scrollTop = 0;

            // Apri overlay
            overlay.classList.add('active');
            document.body.style.overflow = 'hidden';
        };

        const closeOverlay = () => {
            overlay.classList.remove('active');
            document.body.style.overflow = 'auto';

            // Ferma video se presenti
            const videos = overlayMediaContainer.querySelectorAll('video');
            videos.forEach(video => {
                video.pause();
                video.currentTime = 0;
            });

            // Reset stato expanded su mobile
            const textContainer = overlay.querySelector('.overlay-text-container');
            if (textContainer) {
                textContainer.classList.remove('expanded');
                overlay.classList.remove('has-expanded-text');
            }

            // Reset scroll indicator desktop
            const scrollIndicator = document.getElementById('scroll-indicator-desktop');
            if (scrollIndicator) {
                scrollIndicator.classList.remove('hidden');
            }
        };

        // Gestione scroll indicator desktop
        const scrollIndicator = document.getElementById('scroll-indicator-desktop');
        if (scrollIndicator) {
            overlayMediaContainer.addEventListener('scroll', () => {
                if (overlayMediaContainer.scrollTop > 50) {
                    scrollIndicator.classList.add('hidden');
                } else {
                    scrollIndicator.classList.remove('hidden');
                }
            });
        }

        workItems.forEach(item => {
            item.addEventListener('click', () => openOverlay(item));
        });

        closeButton.addEventListener('click', closeOverlay);

        // Chiudi overlay con ESC
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && overlay.classList.contains('active')) {
                closeOverlay();
            }
        });
    }

    // ===== GESTIONE NAVBAR MOBILE =====
    const hamburger = document.querySelector('.hamburger-menu');
    const navLinksList = document.querySelectorAll('.navbar .nav-links li a');

    if (hamburger) {
        hamburger.addEventListener('click', () => {
            document.body.classList.toggle('menu-open');
        });

        navLinksList.forEach(link => {
            link.addEventListener('click', () => {
                document.body.classList.remove('menu-open');
            });
        });
    }

    // ===== HIGHLIGHT SEZIONE ATTIVA =====
    // E' attiva la sezione che attraversa il centro dello schermo
    const sectionObserver = new IntersectionObserver((entries) => {
        entries.forEach(({ target, isIntersecting }) => {
            navLinksList.forEach(link => {
                if (link.getAttribute('href') === '#' + target.id) link.classList.toggle('active-link', isIntersecting);
            });
        });
    }, { rootMargin: '-50% 0px' });
    document.querySelectorAll('section').forEach(section => sectionObserver.observe(section));

    // ===== GESTIONE CTA MOBILE =====
    const homeSection = document.querySelector('#home');
    const mobileCta = document.querySelector('#mobile-cta');

    if (homeSection && mobileCta) {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                mobileCta.classList.toggle('is-hidden', entry.isIntersecting);
            });
        }, { root: null, threshold: 0.1 });

        observer.observe(homeSection);
    }

    // ===== CURSORE PERSONALIZZATO (ottimizzato con RAF) =====
    const cursor = document.getElementById('custom-cursor');
    if (cursor && window.matchMedia("(pointer: fine)").matches) {
        let rafId = null;
        let mouseX = 0;
        let mouseY = 0;

        // Throttle con requestAnimationFrame per performance
        const updateCursorPosition = () => {
            cursor.style.left = mouseX + 'px';
            cursor.style.top = mouseY + 'px';
            rafId = null;
        };

        window.addEventListener('mousemove', (e) => {
            mouseX = e.clientX;
            mouseY = e.clientY;
            if (!rafId) {
                rafId = requestAnimationFrame(updateCursorPosition);
            }
        });

        const interactiveElements = document.querySelectorAll('a, button, .work-item, .hero-shape');
        interactiveElements.forEach(el => {
            el.addEventListener('mouseenter', () => cursor.classList.add('hover-effect'));
            el.addEventListener('mouseleave', () => cursor.classList.remove('hover-effect'));
        });
    }

    // ===== SERVIZI: CARD SOVRAPPOSTE =====
    // L'incastro lo fa il CSS (position: sticky), qui ci sono solo le animazioni
    const initServices = () => {
        const stack = document.getElementById('servizi-stack');
        if (!stack) return;

        gsap.registerPlugin(ScrollTrigger);
        const cards = gsap.utils.toArray('.service-card', stack);
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        // Identita': audio del video, attivabile solo con un clic
        const brandVideo = document.getElementById('brand-video');
        const soundButton = document.getElementById('brand-sound');
        const setSound = (on) => {
            brandVideo.muted = !on;
            soundButton.setAttribute('aria-pressed', on);
            soundButton.setAttribute('aria-label', on ? 'Disattiva audio' : 'Attiva audio');
        };
        soundButton.addEventListener('click', () => {
            const on = brandVideo.muted;
            setSound(on);
            if (on) {
                brandVideo.currentTime = 0;
                brandVideo.play().catch(() => {});
            }
        });

        // La card resta ferma sotto le successive: i suoi video (e l'audio)
        // si fermano quando la successiva la copre per meta' o quando esce dallo schermo
        const brandCard = brandVideo.closest('.service-card');
        const brandVideos = brandCard.querySelectorAll('video');
        ScrollTrigger.create({
            trigger: brandCard,
            start: 'top 85%',
            endTrigger: brandCard.nextElementSibling,
            end: 'top 50%',
            onToggle: ({ isActive }) => {
                if (!isActive) setSound(false);
                brandVideos.forEach(video => {
                    if (!isActive) video.pause();
                    else if (!reducedMotion) video.play().catch(() => {});
                });
            }
        });

        if (reducedMotion) return;

        // Punto in cui una card si ferma
        const pinned = (card) => () => `top ${parseFloat(getComputedStyle(card).top) || window.innerHeight * 0.15}px`;

        // Ogni card arretra mentre la successiva la copre
        if (!window.matchMedia('(max-height: 540px)').matches) {
            cards.slice(0, -1).forEach((card, i) => {
                gsap.to(card, {
                    scale: 1 - (cards.length - 1 - i) * 0.03,
                    ease: 'none',
                    scrollTrigger: { trigger: cards[i + 1], start: 'top bottom', end: pinned(cards[i + 1]), scrub: true, invalidateOnRefresh: true }
                });
            });
        }

        // UI: la schermata finita sale dal basso, come un edificio in costruzione
        const uiCard = document.getElementById('service-ui');
        const done = document.getElementById('bp-done-rect');
        const todo = document.getElementById('bp-todo-rect');
        const edge = document.getElementById('bp-edge');
        const level = { y: 800 };
        const drawLevel = () => {
            done.setAttribute('y', level.y);
            done.setAttribute('height', 890 - level.y);
            todo.setAttribute('height', Math.max(0, level.y + 10)); // il wireframe parte da y -10
            edge.setAttribute('transform', `translate(0 ${level.y})`);
            edge.style.opacity = gsap.utils.clamp(0, 1, (level.y + 24) / 50); // a lavori finiti la linea sparisce
        };
        drawLevel();
        gsap.to(level, {
            y: -24,
            ease: 'none',
            onUpdate: drawLevel,
            // Si completa a card gia' ferma, poco prima che la sezione riparta
            scrollTrigger: {
                trigger: uiCard,
                start: 'top 55%',
                end: () => `+=${window.innerHeight * 0.75 - parseFloat(getComputedStyle(uiCard).top || 0)}`,
                scrub: 0.6,
                invalidateOnRefresh: true
            }
        });

        // Motion: i video girano finche' la card si vede (la successiva la copre);
        // cursore e timecode della timeline seguono il primo, a 24 fotogrammi al secondo
        const motionCard = document.getElementById('service-motion');
        const motionVideos = motionCard.querySelectorAll('video');
        const main = document.getElementById('motion-main');
        const playhead = document.getElementById('motion-playhead');
        const timecode = document.getElementById('ae-time');
        const followVideo = () => {
            if (!main.duration) return;
            playhead.style.transform = `translateX(${main.currentTime / main.duration * 100}%)`;
            const frame = Math.floor(main.currentTime * 24);
            const code = `0:00:0${Math.floor(frame / 24)}:${String(frame % 24).padStart(2, '0')}`;
            if (timecode.textContent !== code) timecode.textContent = code;
        };
        ScrollTrigger.create({
            trigger: motionCard,
            start: 'top 90%',
            endTrigger: motionCard.nextElementSibling,
            end: 'top 35%',
            onToggle: ({ isActive }) => {
                motionVideos.forEach(video => {
                    if (isActive) video.play().catch(() => {});
                    else video.pause();
                });
                gsap.ticker[isActive ? 'add' : 'remove'](followVideo);
            }
        });
    };

    initServices();

    // ===== SPIKY SCROLL-SYNCED =====
    const initSpikyScrollAnimation = () => {
        const container = document.getElementById('spiky-scroll-container');
        const spiky = document.getElementById('spiky-animated');
        const serviziSection = document.getElementById('servizi');
        const workSection = document.getElementById('work');

        if (!container || !spiky || !serviziSection) return;

        const isMobile = window.innerWidth <= 768;
        const spikySize = isMobile ? 80 : 120;

        // Waypoints per il percorso di Spiky - SOLO AI BORDI per non sovrapporsi al contenuto
        const waypoints = [
            { progress: 0, x: 105, y: 50, rotation: -15, scale: 1 },
            { progress: 0.08, x: 92, y: 45, rotation: 10, scale: 1.05 },
            { progress: 0.2, x: 95, y: 60, rotation: -5, scale: 0.95 },
            { progress: 0.32, x: 90, y: 75, rotation: 15, scale: 1 },
            // Attraversa lo schermo in un tratto lungo: se e' corto, ogni scatto di rotella diventa un salto
            { progress: 0.44, x: 88, y: 90, rotation: -10, scale: 1.1 },
            { progress: 0.66, x: 4, y: 85, rotation: 20, scale: 1 },
            { progress: 0.76, x: 3, y: 60, rotation: -12, scale: 0.95 },
            { progress: 0.87, x: 5, y: 35, rotation: 8, scale: 1.05 },
            { progress: 1, x: 4, y: 15, rotation: -15, scale: 1 }
        ];

        // Interpola tra waypoints
        const interpolateWaypoints = (progress) => {
            let wpStart = waypoints[0];
            let wpEnd = waypoints[waypoints.length - 1];

            for (let i = 0; i < waypoints.length - 1; i++) {
                if (progress >= waypoints[i].progress && progress <= waypoints[i + 1].progress) {
                    wpStart = waypoints[i];
                    wpEnd = waypoints[i + 1];
                    break;
                }
            }

            const localProgress = (progress - wpStart.progress) / (wpEnd.progress - wpStart.progress);
            const eased = localProgress < 0.5
                ? 2 * localProgress * localProgress
                : 1 - Math.pow(-2 * localProgress + 2, 2) / 2;

            return {
                x: wpStart.x + (wpEnd.x - wpStart.x) * eased,
                y: wpStart.y + (wpEnd.y - wpStart.y) * eased,
                rotation: wpStart.rotation + (wpEnd.rotation - wpStart.rotation) * eased,
                scale: wpStart.scale + (wpEnd.scale - wpStart.scale) * eased
            };
        };

        const eyes = ['left', 'right'].map((side, i) => ({
            eye: document.getElementById(`spiky-eye-${side}`),
            pupil: document.getElementById(`spiky-pupil-${side}`),
            x: i ? 244.6 : 207.5,
            lid: i ? 309.77 : 309.77
        }));

        // Centro di Spiky e posizione del mouse, per far seguire il cursore alle pupille (solo desktop)
        let centerX = 0, centerY = 0;
        let mouseX = window.innerWidth / 2;
        let mouseY = window.innerHeight / 2;

        if (!isMobile) {
            document.addEventListener('mousemove', (e) => {
                mouseX = e.clientX;
                mouseY = e.clientY;
            }, { passive: true });
        }

        // Scrive nella pagina solo quando qualcosa cambia
        let lastBlink = null, lastLook = '';
        const updateEyes = (timestamp) => {
            const blink = timestamp % 3000 < 150 ? 0.1 : 1;
            if (blink !== lastBlink) {
                lastBlink = blink;
                // L'occhio si chiude verso la palpebra
                eyes.forEach(({ eye, lid }) => {
                    eye.setAttribute('transform', `translate(0 ${lid * (1 - blink)}) scale(1 ${blink})`);
                });
            }
            if (isMobile) return;

            const dx = mouseX - centerX, dy = mouseY - centerY;
            const distance = Math.hypot(dx, dy) || 1;
            const offset = Math.min(1, distance / 200);
            const lookX = (dx / distance * offset).toFixed(2), lookY = (dy / distance * offset).toFixed(2);
            if (lookX + lookY === lastLook) return;
            lastLook = lookX + lookY;
            eyes.forEach(({ pupil, x }) => {
                pupil.setAttribute('cx', x - 5 + Number(lookX) * 6);
                pupil.setAttribute('cy', 303 + Number(lookY) * 4);
            });
        };

        // ScrollTrigger per Spiky
        const lastSection = workSection && !workSection.hidden ? workSection : serviziSection;
        const scrollEnd = lastSection.offsetTop + lastSection.offsetHeight;
        const scrollStart = serviziSection.offsetTop;
        const scrollRange = scrollEnd - scrollStart;

        let isVisible = false;

        // Lo scroll decide solo la meta: Spiky la insegue un po' a ogni fotogramma
        const FOLLOW = 110;     // ritardo dell'inseguimento in ms: piu' alto = piu' morbido
        let goal = null;
        let current = null;
        let lastTime = 0;
        let lastTransform = '';
        const moveSpiky = (timestamp) => {
            if (!current) current = { ...goal };     // appena compare parte gia' al suo posto
            else {
                const k = 1 - Math.exp(-Math.max(0, timestamp - lastTime) / FOLLOW);
                for (const key in goal) current[key] += (goal[key] - current[key]) * k;
            }
            lastTime = timestamp;

            centerX = (current.x / 100) * window.innerWidth;
            centerY = (current.y / 100) * window.innerHeight;
            const transform = `translate(${(centerX - spikySize / 2).toFixed(2)}px, ${(centerY - spikySize / 2).toFixed(2)}px) rotate(${current.rotation.toFixed(2)}deg) scale(${current.scale.toFixed(3)})`;
            if (transform === lastTransform) return;
            lastTransform = transform;
            spiky.style.transform = transform;
        };

        // Spiky si anima solo mentre e' in vista
        const animateSpiky = (timestamp) => {
            if (!isVisible) return;
            moveSpiky(timestamp);
            updateEyes(timestamp);
            requestAnimationFrame(animateSpiky);
        };

        ScrollTrigger.create({
            trigger: serviziSection,
            start: 'top 80%',
            end: () => `+=${scrollRange}`,
            onUpdate: (self) => {
                const progress = self.progress;

                if (progress > 0.05 && progress < 0.98) {
                    if (!isVisible) {
                        container.classList.add('visible');
                        isVisible = true;
                        current = null;
                        requestAnimationFrame(animateSpiky);
                    }
                } else {
                    if (isVisible) {
                        container.classList.remove('visible');
                        isVisible = false;
                    }
                }

                if (!isVisible) return;

                const normalizedProgress = (progress - 0.05) / 0.93;
                goal = interpolateWaypoints(Math.max(0, Math.min(1, normalizedProgress)));
            }
        });

    };

    initSpikyScrollAnimation();

    // ===== GESTIONE SWIPE SU OVERLAY (SOLO MOBILE) =====
    if (window.matchMedia("(max-width: 768px)").matches && overlay) {
        const textContainer = overlay.querySelector('.overlay-text-container');
        let startY = 0;
        let currentY = 0;
        let isDragging = false;
        let startTime = 0;
        const maxDragDistance = window.innerHeight * 0.6; // 60vh massimo di spostamento

        textContainer.addEventListener('touchstart', (e) => {
            startY = e.touches[0].clientY;
            currentY = startY;
            isDragging = true;
            startTime = Date.now();
            textContainer.classList.remove('animating');
        }, { passive: true });

        textContainer.addEventListener('touchmove', (e) => {
            if (!isDragging) return;

            currentY = e.touches[0].clientY;
            const deltaY = startY - currentY;
            const isExpanded = textContainer.classList.contains('expanded');

            // Calcola il movimento in base allo stato
            let translateY = 0;

            if (!isExpanded) {
                // Stato compresso: trascina verso l'alto (valori negativi)
                translateY = Math.max(-maxDragDistance, Math.min(0, -deltaY));
            } else {
                // Stato espanso: trascina verso il basso (valori positivi)
                translateY = Math.min(maxDragDistance, Math.max(0, -deltaY));
            }

            // Applica il transform in tempo reale
            textContainer.style.transform = `translateY(${translateY}px)`;

            // Gestisci opacità delle immagini in base alla posizione
            const progress = Math.abs(translateY) / maxDragDistance;
            const imageContainer = overlay.querySelector('.overlay-image-container');
            if (imageContainer) {
                imageContainer.style.opacity = isExpanded ? progress : 1 - progress;
            }
        }, { passive: true });

        textContainer.addEventListener('touchend', () => {
            if (!isDragging) return;

            const deltaY = startY - currentY;
            const deltaTime = Date.now() - startTime;
            const velocity = Math.abs(deltaY) / deltaTime; // pixel per millisecondo
            const threshold = 80; // Pixel minimi per attivare lo swipe
            const velocityThreshold = 0.5; // Soglia di velocità per swipe rapido

            const isExpanded = textContainer.classList.contains('expanded');
            const imageContainer = overlay.querySelector('.overlay-image-container');

            // Determina se completare l'azione in base a distanza o velocità
            const shouldToggle = Math.abs(deltaY) > threshold || velocity > velocityThreshold;

            isDragging = false;

            // Doppio requestAnimationFrame per assicurare che il browser registri prima la posizione
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    textContainer.classList.add('animating');

                    if (!isExpanded) {
                        // Stato compresso: swipe up per espandere
                        if (deltaY > 0 && shouldToggle) {
                            textContainer.classList.add('expanded');
                            overlay.classList.add('has-expanded-text');
                            textContainer.style.transform = '';
                            if (imageContainer) imageContainer.style.opacity = '0';
                        } else {
                            // Ritorna alla posizione iniziale
                            textContainer.style.transform = '';
                            if (imageContainer) imageContainer.style.opacity = '1';
                        }
                    } else {
                        // Stato espanso: swipe down per comprimere
                        if (deltaY < 0 && shouldToggle) {
                            textContainer.classList.remove('expanded');
                            overlay.classList.remove('has-expanded-text');
                            textContainer.style.transform = '';
                            if (imageContainer) imageContainer.style.opacity = '1';
                        } else {
                            // Ritorna alla posizione espansa
                            textContainer.style.transform = '';
                            if (imageContainer) imageContainer.style.opacity = '0';
                        }
                    }
                });
            });
        }, { passive: true });
    }
});
