document.addEventListener('DOMContentLoaded', () => {
    const $ = (id) => document.getElementById(id);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* --- Device detection ------------------------------------------------ */
    function detectDeviceType() {
        const userAgent = navigator.userAgent || navigator.vendor || window.opera;
        if (/android/i.test(userAgent) || /iPad|iPhone|iPod/.test(userAgent) && !window.MSStream) {
            document.body.classList.add('is-mobile');
            document.body.classList.remove('is-desktop');
        } else {
            document.body.classList.add('is-desktop');
            document.body.classList.remove('is-mobile');
        }
    }
    detectDeviceType();
    window.addEventListener('resize', detectDeviceType);

    /* --- Smooth scroll for on-page anchors ------------------------------- */
    const nav = document.querySelector('.nav');
    const menuToggle = document.querySelector('.menu-toggle');
    const header = document.querySelector('.header');

    function scrollToTarget(targetId) {
        const targetElement = document.querySelector(targetId);
        if (!targetElement) return;
        const headerOffset = header ? header.offsetHeight : 0;
        const top = targetElement.getBoundingClientRect().top + window.pageYOffset - headerOffset - 20;
        window.scrollTo({ top, behavior: 'smooth' });
    }

    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            if (targetId.length > 1) scrollToTarget(targetId);
            if (nav && nav.classList.contains('active')) {
                nav.classList.remove('active');
                menuToggle.classList.remove('active');
            }
        });
    });

    /* --- Page transitions ------------------------------------------------ */
    const pageTransitionOverlay = $('page-transition-overlay');

    function goTo(url) {
        if (!pageTransitionOverlay) { window.location.href = url; return; }
        pageTransitionOverlay.style.visibility = 'visible';
        pageTransitionOverlay.style.opacity = '1';
        setTimeout(() => { window.location.href = url; }, 300);
    }

    document.querySelectorAll('a[href]').forEach(link => {
        const href = link.getAttribute('href');
        if (href && !href.startsWith('#') && !link.target && !link.hasAttribute('download')) {
            link.addEventListener('click', function (e) {
                e.preventDefault();
                goTo(this.href);
            });
        }
    });

    if (pageTransitionOverlay) {
        window.addEventListener('load', () => {
            pageTransitionOverlay.style.opacity = '0';
            pageTransitionOverlay.style.visibility = 'hidden';
        });
        // Coming back via the browser's back button
        window.addEventListener('pageshow', () => {
            pageTransitionOverlay.style.opacity = '0';
            pageTransitionOverlay.style.visibility = 'hidden';
        });
    }

    /* --- Header + mobile menu -------------------------------------------- */
    if (header) {
        let scrolled = null;
        window.addEventListener('scroll', () => {
            const now = window.scrollY > 50;
            if (now !== scrolled) { scrolled = now; header.classList.toggle('scrolled', now); }
        }, { passive: true });
    }
    if (menuToggle && nav) {
        menuToggle.addEventListener('click', () => {
            nav.classList.toggle('active');
            menuToggle.classList.toggle('active');
        });
    }

    /* --- Rotating hero text ---------------------------------------------- */
    const rotatingTexts = [
        "CTF Enthusiast",
        "Infosec Student",
        "Threat Hunter",
        "Ethical Hacker",
        "Puzzle Breaker",
        "Linux Tinkerer",
        "Digital Sleuth"
    ];
    const rotatingTextElement = $('rotating-text');
    if (rotatingTextElement) {
        let currentTextIndex = 0;
        let charIndex = 0;
        const typeHeroText = () => {
            const currentText = rotatingTexts[currentTextIndex];
            if (charIndex < currentText.length) {
                rotatingTextElement.textContent += currentText.charAt(charIndex++);
                setTimeout(typeHeroText, 70);
            } else {
                setTimeout(eraseHeroText, 1500);
            }
        };
        const eraseHeroText = () => {
            const currentText = rotatingTexts[currentTextIndex];
            if (charIndex > 0) {
                rotatingTextElement.textContent = currentText.substring(0, --charIndex);
                setTimeout(eraseHeroText, 40);
            } else {
                currentTextIndex = (currentTextIndex + 1) % rotatingTexts.length;
                setTimeout(typeHeroText, 500);
            }
        };
        setTimeout(typeHeroText, 1500);
    }

    /* --- Logo typing ----------------------------------------------------- */
    const logoTexts = ["exo-exe", "Olly Wright"];
    const logo = $('header-logo');
    if (logo) {
        const logoTextElement = logo.querySelector('.logo-text');
        let currentLogoIndex = 0;
        let logoCharIndex = 0;
        const typeLogoText = () => {
            const t = logoTexts[currentLogoIndex];
            if (logoCharIndex < t.length) {
                logoTextElement.textContent += t.charAt(logoCharIndex++);
                setTimeout(typeLogoText, 100);
            } else {
                setTimeout(eraseLogoText, 2500);
            }
        };
        const eraseLogoText = () => {
            const t = logoTexts[currentLogoIndex];
            if (logoCharIndex > 0) {
                logoTextElement.textContent = t.substring(0, --logoCharIndex);
                setTimeout(eraseLogoText, 50);
            } else {
                currentLogoIndex = (currentLogoIndex + 1) % logoTexts.length;
                setTimeout(typeLogoText, 1000);
            }
        };
        setTimeout(typeLogoText, 500);
    }

    /* --- Make the hero name fill the flyer's width ----------------------- */
    const handle = $('handle');
    function fitHandle() {
        if (!handle) return;
        const m = document.createElement('canvas').getContext('2d');
        m.font = `400 100px ${getComputedStyle(handle).fontFamily}`;
        const size = (handle.parentElement.clientWidth - 8) / m.measureText(handle.textContent).width * 100;
        handle.style.fontSize = Math.min(size, 170) + 'px';
    }

    /* --- Hexdump wall: mostly null bytes, with the bio surfacing through --
       Performance: every column is drawn ONCE into an image, and the columns are
       moved with CSS transform animations, which the GPU runs on its own. Nothing
       is redrawn while the page is idle, so scrolling stays smooth. */
    const css = getComputedStyle(document.documentElement);
    const toner = css.getPropertyValue('--toner').trim() || '#0b0b0a';
    const bone = css.getPropertyValue('--bone').trim() || '#dcd6c6';
    const message = 'exo-exe Olly Wright infosec student CTF threat hunter host: 0xNULL ';
    const bytes = Array.from(message, (c) => c.charCodeAt(0) & 255);
    const ROW_H = 16, LENS = 130;
    let STRIP_ROWS = 96;
    const FONT = '12px "IBM Plex Mono", ui-monospace, Menlo, Consolas, monospace';

    const rand = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

    function row(i) {
        const carries = rand(i) > .86;
        const b = [];
        for (let k = 0; k < 16; k++) {
            if (carries) b.push(bytes[(Math.floor(rand(i + 3) * bytes.length) + k) % bytes.length]);
            else b.push(rand(i * 17 + k) > .97 ? Math.floor(rand(i + k * 31) * 256) : 0);
        }
        const hex = b.map((v, k) => v.toString(16).padStart(2, '0') + (k === 7 ? '  ' : ' ')).join('');
        const asc = b.map((v) => (v > 31 && v < 127 ? String.fromCharCode(v) : '.')).join('');
        return { text: `${(i * 16).toString(16).padStart(8, '0')}  ${hex} |${asc}|`, carries };
    }

    // Replace the placeholder <canvas id="matrix-background"> with the layered wall
    let wall = $('matrix-background');
    let lens = null, lensInner = null, texture = null, glitch = () => {};
    if (wall) {
        const div = document.createElement('div');
        div.id = 'matrix-background';
        div.setAttribute('aria-hidden', 'true');
        wall.replaceWith(div);
        wall = div;
    }

    let W = 0, H = 0, ratio = 1, colW = 560, stripURLs = [];

    function stripImage(boost) {
        const stripH = STRIP_ROWS * ROW_H;
        const c = document.createElement('canvas');
        c.width = Math.ceil(colW * ratio);
        c.height = Math.ceil(stripH * ratio);
        const x = c.getContext('2d');
        x.scale(ratio, ratio);
        x.font = FONT;
        x.fillStyle = bone;
        for (let n = 0; n < STRIP_ROWS; n++) {
            const r = row(n);
            x.globalAlpha = boost ? (r.carries ? 1 : .62) : (r.carries ? .5 : .17);
            x.fillText(r.text, 0, n * ROW_H + 12);
        }
        return new Promise((res) => c.toBlob((b) => res(URL.createObjectURL(b))));
    }

    function columns(url, parent) {
        const stripH = STRIP_ROWS * ROW_H;
        const cols = Math.ceil(W / colW) + 1;
        for (let c = 0; c < cols; c++) {
            const speed = 5 + rand(c + 2) * 7;             // px per second
            const dur = stripH / speed;
            const wrap = document.createElement('div');
            wrap.className = 'wall-wrap';
            wrap.style.left = Math.round(c * colW - rand(c + 9) * 40) + 'px';
            const col = document.createElement('div');
            col.className = 'wall-col';
            // Two strips tall; the animation moves it up by exactly one strip (-50%) and loops
            col.style.cssText = `width:${colW}px;height:${stripH * 2}px;` +
                `background-image:url(${url});background-size:${colW}px ${stripH}px;` +
                `animation-duration:${dur.toFixed(2)}s;animation-delay:-${((rand(c) * 40000 / speed) % dur).toFixed(2)}s`;
            wrap.append(col);
            parent.append(wrap);
        }
    }

    /* Photocopier damage: toner blotches, drum streaks, a halftone disc, dust (drawn once) */
    function buildTexture() {
        texture.width = Math.round(W * ratio); texture.height = Math.round(H * ratio);
        const c = texture.getContext('2d');
        c.setTransform(ratio, 0, 0, ratio, 0, 0);
        let seed = 7;
        const r = () => rand(seed++);
        for (let i = 0; i < 9; i++) {
            const x = r() * W, y = r() * H, s = (0.12 + r() * 0.26) * Math.max(W, H);
            const g = c.createRadialGradient(x, y, 0, x, y, s);
            g.addColorStop(0, 'rgba(0,0,0,.5)');
            g.addColorStop(1, 'rgba(0,0,0,0)');
            c.fillStyle = g;
            c.fillRect(0, 0, W, H);
        }
        const cx = W * .16, cy = H * .78, radius = Math.max(W, H) * .34, step = 10;
        c.fillStyle = bone;
        c.save();
        c.translate(cx, cy);
        c.rotate(Math.PI / 12);
        c.globalAlpha = .17;
        for (let y = -radius; y < radius; y += step) {
            for (let x = -radius; x < radius; x += step) {
                const d = Math.hypot(x, y) / radius;
                if (d > 1) continue;
                c.beginPath();
                c.arc(x, y, (1 - d) * step * .55, 0, 7);
                c.fill();
            }
        }
        c.restore();
        for (let i = 0; i < 26; i++) {
            c.globalAlpha = .03 + r() * .09;
            c.fillRect(r() * W, 0, r() < .85 ? 1 : 2 + r() * 3, H);
        }
        const dust = Math.floor(W * H / 900);
        for (let i = 0; i < dust; i++) {
            c.globalAlpha = .05 + r() * .3;
            const s = r() < .95 ? 1 : 1 + r() * 2.5;
            c.fillRect(r() * W, r() * H, s, s);
        }
        c.strokeStyle = bone;
        for (let i = 0; i < 9; i++) {
            c.globalAlpha = .1 + r() * .16;
            c.lineWidth = r() < .7 ? .6 : 1.2;
            let x = r() * W, y = r() * H;
            c.beginPath();
            c.moveTo(x, y);
            for (let k = 0; k < 4; k++) { x += (r() - .5) * 90; y += 20 + r() * 90; c.lineTo(x, y); }
            c.stroke();
        }
        c.globalAlpha = 1;
    }

    async function sizeWall() {
        if (!wall) return;
        W = innerWidth; H = innerHeight;
        ratio = Math.min(devicePixelRatio || 1, document.body.classList.contains('is-mobile') ? 1 : 1.5);
        const m = document.createElement('canvas').getContext('2d');
        m.font = FONT;
        colW = Math.ceil(m.measureText('0'.repeat(78)).width) + 22;
        STRIP_ROWS = Math.max(96, Math.ceil(H / ROW_H) + 1);   // a strip must be at least a screen tall

        stripURLs.forEach((u) => URL.revokeObjectURL(u));
        stripURLs = await Promise.all([stripImage(false), stripImage(true)]);

        wall.textContent = '';
        const main = document.createElement('div');
        main.className = 'wall-layer';
        columns(stripURLs[0], main);

        lens = document.createElement('div');
        lens.className = 'wall-lens';
        lens.style.width = lens.style.height = LENS * 2 + 'px';
        lensInner = document.createElement('div');
        lensInner.className = 'wall-layer';
        lensInner.style.width = W + 'px';
        lensInner.style.height = H + 'px';
        columns(stripURLs[1], lensInner);
        lens.append(lensInner);

        texture = document.createElement('canvas');
        texture.className = 'wall-texture';
        buildTexture();

        wall.append(main, lens, texture);
    }

    // Pointer lens: two transforms per frame at most, no redrawing
    let px = -999, py = -999, lensQueued = false;
    function moveLens() {
        lensQueued = false;
        if (!lens) return;
        const x = px - LENS, y = py - LENS;
        lens.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        lensInner.style.transform = `translate3d(${-x}px, ${-y}px, 0)`;
    }
    if (wall) {
        addEventListener('pointermove', (e) => {
            if (e.pointerType === 'touch' || !lens) return;
            px = e.clientX; py = e.clientY;
            lens.classList.add('on');
            if (!lensQueued) { lensQueued = true; requestAnimationFrame(moveLens); }
        }, { passive: true });
        document.documentElement.addEventListener('pointerleave', () => { if (lens) lens.classList.remove('on'); });

        // Occasional "torn photocopy" jolt on a column
        glitch = (ms = 160) => {
            const wraps = wall.querySelectorAll('.wall-layer > .wall-wrap');
            if (!wraps.length) return;
            const pick = Math.floor(Math.random() * (wraps.length / 2 || 1));
            [pick, pick + wraps.length / 2].forEach((i) => {
                const w = wraps[Math.floor(i)];
                if (!w) return;
                w.style.transform = `translate3d(${(Math.random() - .5) * 70}px, 0, 0)`;
                setTimeout(() => { w.style.transform = ''; }, ms);
            });
        };
        if (!calm) {
            const tick = () => { if (!document.hidden) glitch(); setTimeout(tick, 4000 + Math.random() * 6000); };
            setTimeout(tick, 3000);
        }
    }

    let resizeTimer = 0, lastW = innerWidth;
    addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            fitHandle();
            // Mobile browsers fire resize when the address bar hides; only rebuild on real changes
            if (Math.abs(innerWidth - lastW) > 0 || innerHeight > H + 120) { lastW = innerWidth; sizeWall(); }
        }, 200);
    });

    /* --- Terminal (hero) -------------------------------------------------- */
    const log = $('log');
    function print(text, cls) {
        if (!log) return;
        const el = document.createElement('span');
        el.className = 'line' + (cls ? ' ' + cls : '');
        el.textContent = text;
        log.classList.remove('boot');
        log.append(el);
        log.scrollTop = log.scrollHeight;
    }

    function xxd(str) {
        const b = Array.from(str, (c) => c.charCodeAt(0) & 255);
        const out = [];
        for (let i = 0; i < b.length; i += 8) {
            const part = b.slice(i, i + 8);
            const hex = part.map((v) => v.toString(16).padStart(2, '0')).join(' ').padEnd(23);
            const asc = part.map((v) => (v > 31 && v < 127 ? String.fromCharCode(v) : '.')).join('');
            out.push(`${i.toString(16).padStart(4, '0')}: ${hex}  ${asc}`);
        }
        return out;
    }

    const commands = {
        help: () => print('whoami  id  about  projects  blog  cv  contact  github  linkedin  xxd  sudo  clear'),
        whoami: () => print('exo-exe (Olly Wright) // infosec student @ Sheffield Hallam'),
        id: () => print('uid=1337(exo-exe) gid=1337(infosec) groups=27(sudo?),1337(ctf)'),
        about: () => { print('jumping to About.me()'); scrollToTarget('#about'); },
        projects: () => { print('jumping to Projects.execute()'); scrollToTarget('#projects'); },
        contact: () => { print('jumping to Contact.init()'); scrollToTarget('#contact'); },
        blog: () => { print('opening Blog.archive() ...'); setTimeout(() => goTo('blog_research.html'), 300); },
        cv: () => {
            print('downloading CV.pdf ...');
            const a = document.createElement('a');
            a.href = 'documents/CV.pdf';
            a.download = '';
            document.body.append(a);
            a.click();
            a.remove();
        },
        github: () => { print('https://github.com/exo-exe'); window.open('https://github.com/exo-exe', '_blank', 'noopener'); },
        linkedin: () => { print('https://www.linkedin.com/in/olivertwright/'); window.open('https://www.linkedin.com/in/olivertwright/', '_blank', 'noopener'); },
        xxd: () => xxd('Check the source for clues.').forEach((l) => print(l)),
        nmap: () => print('22/tcp  filtered  ssh\n443/tcp open      https\n1337/tcp open     ???'),
        sudo: () => print('exo-exe is not in the sudoers file. This incident will be reported.', 'err'),
        ls: () => print('index.html  portfolio.html  blog_research.html  robots.txt  sitemap.xml  images/  documents/'),
        cat: () => print('cat: try viewing the source instead.', 'err'),
        rm: () => {
            print("rm: cannot remove '/': permission denied", 'err');
            const f = $('flyer');
            if (!f) return;
            f.classList.remove('torn-up');
            void f.offsetWidth;
            f.classList.add('torn-up');
            glitch(500);
        },
        clear: () => { if (log) log.textContent = ''; },
    };

    const promptForm = $('prompt');
    if (promptForm) {
        promptForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const input = $('cmd');
            const raw = input.value.trim();
            input.value = '';
            if (!raw) return;
            print('$ ' + raw, 'cmd');
            const name = raw.split(/\s+/)[0].toLowerCase();
            if (Object.prototype.hasOwnProperty.call(commands, name)) commands[name]();
            else print(`${name}: command not found. Type help.`, 'err');
        });
    }

    /* --- Sound: built-in static and drone --------------------------------- */
    const soundBtn = $('sound');
    let ac = null, master = null, crackle = null, playing = false;

    function noiseBuffer(seconds, brown) {
        const buf = ac.createBuffer(1, ac.sampleRate * seconds, ac.sampleRate);
        const d = buf.getChannelData(0);
        let lastOut = 0;
        for (let i = 0; i < d.length; i++) {
            const w = Math.random() * 2 - 1;
            if (brown) { lastOut = (lastOut + .02 * w) / 1.02; d[i] = lastOut * 3.5; }
            else d[i] = w;
        }
        return buf;
    }

    function buildSynth() {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        master = ac.createGain();
        master.gain.value = 0;
        master.connect(ac.destination);

        const hiss = ac.createBufferSource();
        hiss.buffer = noiseBuffer(4, true);
        hiss.loop = true;
        const lp = ac.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 380;
        const lfo = ac.createOscillator();
        lfo.frequency.value = .07;
        const lfoAmt = ac.createGain();
        lfoAmt.gain.value = 180;
        lfo.connect(lfoAmt).connect(lp.frequency);
        hiss.connect(lp).connect(master);
        hiss.start(); lfo.start();

        const droneLp = ac.createBiquadFilter();
        droneLp.type = 'lowpass';
        droneLp.frequency.value = 120;
        const droneGain = ac.createGain();
        droneGain.gain.value = .3;
        [41.2, 41.7, 82.1].forEach((f) => {
            const o = ac.createOscillator();
            o.type = 'sawtooth';
            o.frequency.value = f;
            o.connect(droneLp);
            o.start();
        });
        droneLp.connect(droneGain).connect(master);

        const white = noiseBuffer(1, false);
        crackle = () => {
            if (!playing) return;
            const s = ac.createBufferSource();
            s.buffer = white;
            const g = ac.createGain();
            const hp = ac.createBiquadFilter();
            hp.type = 'highpass';
            hp.frequency.value = 2400;
            const now = ac.currentTime;
            g.gain.setValueAtTime(.05 + Math.random() * .22, now);
            g.gain.exponentialRampToValueAtTime(.0001, now + .02 + Math.random() * .05);
            s.connect(hp).connect(g).connect(master);
            s.start(now, Math.random() * .9, .1);
            setTimeout(crackle, 80 + Math.random() * 1400);
        };
    }

    async function toggleSound() {
        playing = !playing;
        soundBtn.setAttribute('aria-pressed', String(playing));
        soundBtn.textContent = playing ? '[ sound: on ]' : '[ sound: off ]';
        if (!ac) buildSynth();
        await ac.resume();
        const now = ac.currentTime;
        master.gain.cancelScheduledValues(now);
        master.gain.setValueAtTime(master.gain.value, now);
        master.gain.linearRampToValueAtTime(playing ? .24 : 0, now + .6);
        if (playing) crackle();
    }
    if (soundBtn) soundBtn.addEventListener('click', toggleSound);

    /* --- Reveal on scroll ------------------------------------------------- */
    const revealItems = document.querySelectorAll('.reveal-item');
    const observer = new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                obs.unobserve(entry.target);
            }
        });
    }, { root: null, rootMargin: '0px', threshold: 0.1 });
    revealItems.forEach(item => observer.observe(item));

    /* --- Start once fonts are in ----------------------------------------- */
    function start() {
        fitHandle();
        sizeWall();
    }
    const fontsReady = document.fonts
        ? Promise.all([
            document.fonts.load('12px "IBM Plex Mono"'),
            document.fonts.load('200px "Rubik Dirt"'),
            document.fonts.load('20px Anton'),
            document.fonts.load('20px "Special Elite"')
        ]).catch(() => {})
        : Promise.resolve();
    Promise.race([fontsReady, new Promise((r) => setTimeout(r, 1500))]).then(start);
    if (document.fonts) document.fonts.ready.then(fitHandle);

    /* --- Console whispers ------------------------------------------------- */
    console.log("%cSystem.log: Initiating connection to digital matrix...", "color: #dcd6c6; font-family: 'IBM Plex Mono', monospace; font-size: 1.2em;");
    console.log("%cSystem.log: Access granted. Keep your eyes open, agent.", "color: #d9786f; font-family: 'IBM Plex Mono', monospace; font-size: 1.1em;");
    console.log("%cSystem.log: Some secrets are not meant for the surface web. Check the source for clues.", "color: #8d8a80; font-family: 'IBM Plex Mono', monospace; font-size: 0.9em;");

    /* --- Konami code ------------------------------------------------------ */
    const konamiCode = [
        'arrowup', 'arrowup',
        'arrowdown', 'arrowdown',
        'arrowleft', 'arrowright',
        'arrowleft', 'arrowright',
        'b', 'a'
    ];
    let konamiCodePosition = 0;

    document.addEventListener('keydown', (e) => {
        if (e.target && e.target.tagName === 'INPUT') return;
        const pressedKey = e.key.toLowerCase();
        if (pressedKey === konamiCode[konamiCodePosition]) {
            konamiCodePosition++;
            if (konamiCodePosition === konamiCode.length) {
                console.log("%cKonami Code Activated!", "color: #d9786f; font-size: 2em;");
                const messageBox = document.createElement('div');
                messageBox.className = 'flyer';
                messageBox.style.cssText = `
                    position: fixed;
                    top: 50%;
                    left: 50%;
                    transform: translate(-50%, -50%) rotate(-1.5deg);
                    z-index: 10000;
                    max-width: min(90vw, 420px);
                    text-align: center;
                `;
                messageBox.innerHTML = `
                    <span class="tape c"></span>
                    <p style="margin: 0 0 16px; font: 400 26px/1.15 var(--display); letter-spacing: .05em; text-transform: uppercase;">// ACCESS GRANTED //</p>
                    <p style="margin: 0 0 18px; font: 400 17px/1.4 var(--type);">Well done on finding this easter egg.</p>
                    <button type="button" class="btn solid">OK</button>
                `;
                messageBox.querySelector('button').addEventListener('click', () => messageBox.remove());
                document.body.appendChild(messageBox);
                konamiCodePosition = 0;
            }
        } else {
            konamiCodePosition = pressedKey === konamiCode[0] ? 1 : 0;
        }
    });
});
