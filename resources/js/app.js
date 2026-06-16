/* ============================================================
   app.js — Portfolio Laravel
   JavaScript adapté depuis le site statique original.
   Vanilla JS, aucune dépendance externe.
   ============================================================ */

'use strict';

/* ============================================================
   UTILS
   ============================================================ */

const $ = (selector, ctx = document) => ctx.querySelector(selector);
const $$ = (selector, ctx = document) => [...ctx.querySelectorAll(selector)];

const onReady = fn => {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn, { once: true });
};

/* ============================================================
   HEADER — classe "scrolled" au défilement
   ============================================================ */

function initHeader() {
    const header = $('#header');
    if (!header) return;

    const toggle = () => header.classList.toggle('scrolled', window.scrollY > 20);
    toggle();
    window.addEventListener('scroll', toggle, { passive: true });
}

/* ============================================================
   NAVIGATION — menu hamburger mobile
   ============================================================ */

function initHamburger() {
    const hamburger = $('#hamburger');
    const navList = $('#nav-list');
    if (!hamburger || !navList) return;

    const open = () => {
        navList.classList.add('open');
        hamburger.setAttribute('aria-expanded', 'true');
        document.body.style.overflow = 'hidden';
    };

    const close = () => {
        navList.classList.remove('open');
        hamburger.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
    };

    hamburger.addEventListener('click', open);
    $$('.nav__link', navList).forEach(link => link.addEventListener('click', close));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    document.addEventListener('click', e => {
        if (navList.classList.contains('open') && !navList.contains(e.target) && !hamburger.contains(e.target)) close();
    });
}

/* ============================================================
   NAVIGATION — lien actif selon la section visible
   ============================================================ */

function initActiveNavLinks() {
    const sections = $$('section[id]');
    const navLinks = $$('.nav__link');
    if (!sections.length || !navLinks.length) return;

    const observer = new IntersectionObserver(
        entries => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                const id = entry.target.getAttribute('id');
                navLinks.forEach(link => {
                    link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
                });
            });
        },
        { rootMargin: '-40% 0px -55% 0px' }
    );

    sections.forEach(s => observer.observe(s));
}

/* ============================================================
   TYPED TEXT — effet machine à écrire dans le hero
   Les phrases sont injectées par PHP via window.i18n.typedPhrases
   ============================================================ */

function initTypedText() {
    const el = $('#typed-text');
    if (!el) return;

    // Récupère les phrases depuis la variable PHP injectée dans le layout
    const phrases = (window.i18n && window.i18n.typedPhrases) || ['Full Stack', 'Front-End', 'Back-End'];

    let phraseIdx = 0;
    let charIdx = 0;
    let isDeleting = false;

    const type = () => {
        const current = phrases[phraseIdx];

        isDeleting ? charIdx-- : charIdx++;
        el.textContent = current.slice(0, charIdx);

        let delay = isDeleting ? 60 : 110;

        if (!isDeleting && charIdx === current.length) {
            delay = 1800;
            isDeleting = true;
        } else if (isDeleting && charIdx === 0) {
            isDeleting = false;
            phraseIdx = (phraseIdx + 1) % phrases.length;
            delay = 300;
        }

        setTimeout(type, delay);
    };

    setTimeout(type, 900);
}

/* ============================================================
   SCROLL REVEAL — apparition au défilement
   ============================================================ */

function initScrollReveal() {
    const elements = $$('.reveal');
    if (!elements.length) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        elements.forEach(el => el.classList.add('visible'));
        return;
    }

    const observer = new IntersectionObserver(
        (entries, obs) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('visible');
                obs.unobserve(entry.target);
            });
        },
        { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    elements.forEach(el => observer.observe(el));
}

/* ============================================================
   BARRES DE COMPÉTENCES — animation au scroll
   ============================================================ */

function initSkillBars() {
    const fills = $$('.skill-card__fill');
    if (!fills.length) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        fills.forEach(fill => { fill.style.width = `${fill.dataset.level || 0}%`; });
        return;
    }

    const observer = new IntersectionObserver(
        (entries, obs) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                requestAnimationFrame(() => {
                    entry.target.style.width = `${entry.target.dataset.level || 0}%`;
                });
                obs.unobserve(entry.target);
            });
        },
        { threshold: 0.5 }
    );

    fills.forEach(fill => observer.observe(fill));
}

/* ============================================================
   FORMULAIRE DE CONTACT
   Validation côté client + soumission AJAX vers Laravel.
   Le token CSRF est lu depuis la balise <meta name="csrf-token">.
   ============================================================ */

function initContactForm() {
    const form = $('#contact-form');
    if (!form) return;

    const i18n = window.i18n || {};

    // Récupère les messages de validation depuis PHP (window.i18n) ou valeurs par défaut
    const msg = {
        nameRequired : i18n.validateNameRequired  || 'Veuillez entrer votre nom.',
        nameMin      : i18n.validateNameMin       || 'Le nom doit contenir au moins 2 caractères.',
        emailRequired: i18n.validateEmailRequired || 'Veuillez entrer votre adresse e-mail.',
        emailInvalid : i18n.validateEmailInvalid  || 'Adresse e-mail invalide.',
        msgRequired  : i18n.validateMsgRequired   || 'Veuillez entrer votre message.',
        msgMin       : i18n.validateMsgMin        || 'Le message doit contenir au moins 10 caractères.',
        success      : i18n.contactSuccess        || 'Message envoyé avec succès !',
        error        : i18n.contactError          || 'Une erreur est survenue. Veuillez réessayer.',
    };

    const nameInput    = $('#contact-name',    form);
    const emailInput   = $('#contact-email',   form);
    const messageInput = $('#contact-message', form);
    const submitBtn    = $('#submit-btn',       form);
    const successEl    = $('#form-success',     form);

    if (!nameInput || !emailInput || !messageInput) return;

    const validators = {
        name: {
            input: nameInput,
            errorEl: $('#name-error', form),
            validate: v => {
                if (!v.trim()) return msg.nameRequired;
                if (v.trim().length < 2) return msg.nameMin;
                return null;
            },
        },
        email: {
            input: emailInput,
            errorEl: $('#email-error', form),
            validate: v => {
                if (!v.trim()) return msg.emailRequired;
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return msg.emailInvalid;
                return null;
            },
        },
        message: {
            input: messageInput,
            errorEl: $('#message-error', form),
            validate: v => {
                if (!v.trim()) return msg.msgRequired;
                if (v.trim().length < 10) return msg.msgMin;
                return null;
            },
        },
    };

    const validateField = ({ input, errorEl, validate }) => {
        const error = validate(input.value);
        input.classList.toggle('error', !!error);
        if (errorEl) errorEl.textContent = error || '';
        return !error;
    };

    Object.values(validators).forEach(def => {
        def.input.addEventListener('blur', () => validateField(def));
        def.input.addEventListener('input', () => {
            if (def.input.classList.contains('error')) validateField(def);
        });
    });

    form.addEventListener('submit', async e => {
        e.preventDefault();

        successEl.textContent = '';
        successEl.className = 'form-success';

        const allValid = Object.values(validators).map(validateField).every(Boolean);

        if (!allValid) {
            Object.values(validators).find(def => def.input.classList.contains('error'))?.input.focus();
            return;
        }

        // Récupération du token CSRF depuis la balise <meta>
        const csrfToken = document.querySelector('meta[name="csrf-token"]')?.content;

        submitBtn.classList.add('btn--loading');
        submitBtn.disabled = true;

        try {
            const response = await fetch(form.action, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                },
                body: JSON.stringify({
                    name   : nameInput.value,
                    email  : emailInput.value,
                    subject: $('#contact-subject', form)?.value || '',
                    message: messageInput.value,
                }),
            });

            if (response.ok) {
                successEl.textContent = msg.success;
                form.reset();
                Object.values(validators).forEach(def => def.input.classList.remove('error'));
            } else {
                throw new Error('Server error');
            }
        } catch {
            successEl.className = 'form-success form-success--error';
            successEl.textContent = msg.error;
        } finally {
            submitBtn.classList.remove('btn--loading');
            submitBtn.disabled = false;
            successEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    });
}

/* ============================================================
   SCROLL FLUIDE — fallback pour ancres internes
   ============================================================ */

function initSmoothScroll() {
    const navH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h'), 10) || 70;

    document.addEventListener('click', e => {
        const anchor = e.target.closest('a[href^="#"]');
        if (!anchor) return;
        const href = anchor.getAttribute('href');
        if (href === '#') return;
        const target = document.querySelector(href);
        if (!target) return;
        e.preventDefault();
        window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - navH, behavior: 'smooth' });
    });
}

/* ============================================================
   THÈME CLAIR / SOMBRE
   ============================================================ */

function initThemeToggle() {
    const btn = $('#theme-toggle');
    if (!btn) return;

    const i18n = window.i18n || {};

    const updateLabel = theme => {
        const label = theme === 'dark'
            ? (i18n.themeLight || 'Passer au thème clair')
            : (i18n.themeDark  || 'Passer au thème sombre');
        btn.setAttribute('aria-label', label);
        btn.setAttribute('title', label);
    };

    updateLabel(document.documentElement.getAttribute('data-theme') || 'dark');

    btn.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme') || 'dark';
        const next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem('theme', next);
        updateLabel(next);
    });
}

/* ============================================================
   PARALLAXE HERO — mouvement de la grille au survol souris
   ============================================================ */

function initHeroParallax() {
    const hero = $('.hero');
    const grid = $('.hero__bg-grid');
    if (!hero || !grid) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;

    hero.addEventListener('mousemove', e => {
        const xPct = (e.clientX / window.innerWidth  - 0.5) * 2;
        const yPct = (e.clientY / window.innerHeight - 0.5) * 2;
        grid.style.transform = `translate(${xPct * -8}px, ${yPct * -8}px)`;
    });

    hero.addEventListener('mouseleave', () => { grid.style.transform = ''; });
}

/* ============================================================
   INIT
   ============================================================ */

onReady(() => {
    initHeader();
    initHamburger();
    initActiveNavLinks();
    initTypedText();
    initScrollReveal();
    initSkillBars();
    initContactForm();
    initSmoothScroll();
    initThemeToggle();
    initHeroParallax();
});
