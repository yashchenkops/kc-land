(() => {
  'use strict';

  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  /* --------- intro --------- */
  const startIntro = () => {
    requestAnimationFrame(() => {
      root.classList.add('is-loaded');
      setTimeout(() => root.classList.add('is-ready'), 2600);
    });
  };

  if (document.readyState === 'complete') startIntro();
  else window.addEventListener('load', startIntro, { once: true });
  setTimeout(() => root.classList.add('is-loaded'), 2500);

  /* ------- burger menu ------- */
  const menuToggle = document.querySelector('[data-menu-toggle]');
  const menu = document.querySelector('[data-menu]');
  const menuLabel = document.querySelector('[data-menu-label]');

  if (menuToggle && menu) {
    menu.querySelectorAll('li').forEach((li, i) => li.style.setProperty('--i', i));

    const setMenu = (open, { returnFocus = false } = {}) => {
      menuToggle.setAttribute('aria-expanded', String(open));
      menu.classList.toggle('is-open', open);
      if (menuLabel) menuLabel.textContent = open ? 'Close menu' : 'Open menu';
      if (!open && returnFocus) menuToggle.focus();
    };

    menuToggle.addEventListener('click', () => {
      setMenu(menuToggle.getAttribute('aria-expanded') !== 'true');
    });

    menu.addEventListener('click', (e) => {
      if (e.target.closest('a')) setMenu(false);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) {
        setMenu(false, { returnFocus: true });
      }
    });

    document.addEventListener('click', (e) => {
      if (menu.classList.contains('is-open') && !e.target.closest('.site-header')) setMenu(false);
    });

    document.querySelector('.site-header').addEventListener('focusout', (e) => {
      if (e.relatedTarget && !e.relatedTarget.closest('.site-header')) setMenu(false);
    });
  }

  const header = document.querySelector('.site-header');
  const onScrollHeader = () => header?.classList.toggle('is-scrolled', window.scrollY > window.innerHeight * 0.5);
  window.addEventListener('scroll', onScrollHeader, { passive: true });
  onScrollHeader();

  const accordion = document.querySelector('[data-accordion]');
  const accItems = accordion ? [...accordion.querySelectorAll('.acc-item')] : [];

  const setItem = (item, open) => {
    const btn = item.querySelector('.acc-item__trigger');
    const panel = item.querySelector('.acc-item__panel');
    item.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
    panel.inert = !open;
  };

  if (accItems.length) {
    accItems.forEach((item) => {
      item.querySelectorAll('.acc-item__panel-inner > * > li').forEach((li, i) => li.style.setProperty('--i', i));
      setItem(item, item.classList.contains('is-open'));

      item.querySelector('.acc-item__trigger').addEventListener('click', () => {
        const willOpen = !item.classList.contains('is-open');
        accItems.forEach((other) => setItem(other, other === item ? willOpen : false));
      });
    });
  }

  const forceOpen = (id) => {
    const item = document.getElementById(id);
    if (!item || !accItems.includes(item)) return;
    accItems.forEach((other) => setItem(other, other === item));
  };

  document.querySelectorAll('[data-open-accordion]').forEach((link) => {
    link.addEventListener('click', () => forceOpen(link.dataset.openAccordion));
  });

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    const id = link.getAttribute('href').slice(1);
    if (id && accItems.some((item) => item.id === id)) {
      link.addEventListener('click', () => forceOpen(id));
    }
  });

  if (location.hash) forceOpen(location.hash.slice(1));

  const carousel = document.querySelector('[data-carousel]');

  if (carousel) {
    const slides = [...carousel.querySelectorAll('[data-slide]')];
    const cards = [...carousel.querySelectorAll('.carousel__card')];
    const stage = carousel.querySelector('.carousel__stage');
    const prev = carousel.querySelector('[data-carousel-prev]');
    const next = carousel.querySelector('[data-carousel-next]');
    const total = slides.length;
    let index = 0;

    const render = (dir = 0) => {
      slides.forEach((slide, i) => {
        const active = i === index;
        slide.hidden = !active;
        slide.setAttribute('aria-label', `${i + 1} of ${total}`);
        slide.classList.remove('is-entering');
        if (active && dir !== 0) {
          void slide.offsetWidth;
          slide.classList.add('is-entering');
        }
      });

      cards.forEach((card, i) => {
        const offset = (i - index + total) % total;
        const prevPos = card.dataset.pos;
        card.dataset.pos = offset === 0 ? '0' : offset === 1 ? '1' : 'hidden';
        card.classList.remove('is-leaving');
        if (dir > 0 && prevPos === '0' && !reducedMotion.matches) {
          void card.offsetWidth;
          card.classList.add('is-leaving');
        }
      });
    };

    const go = (dir) => {
      if (total < 2) return;
      index = (index + dir + total) % total;
      render(dir);
    };

    cards.forEach((card) => card.addEventListener('animationend', () => card.classList.remove('is-leaving')));

    const DELAY = 5500;
    const pausedBy = new Set();
    const liveRegion = carousel.querySelector('[aria-live]');
    let timer = null;
    let startedAt = 0;
    let remaining = DELAY;

    const updateLive = () => liveRegion?.setAttribute('aria-live', pausedBy.size ? 'polite' : 'off');

    const start = () => {
      updateLive();
      if (timer || pausedBy.size || total < 2 || reducedMotion.matches) return;
      startedAt = Date.now();
      timer = setTimeout(() => {
        timer = null;
        remaining = DELAY;
        go(1);
        start();
      }, remaining);
    };

    const pause = (reason) => {
      pausedBy.add(reason);
      updateLive();
      if (!timer) return;
      clearTimeout(timer);
      timer = null;
      remaining = Math.max(remaining - (Date.now() - startedAt), 400);
    };

    const resume = (reason) => {
      pausedBy.delete(reason);
      start();
    };

    const manual = (dir) => {
      go(dir);
      remaining = DELAY;
      if (timer) {
        clearTimeout(timer);
        timer = null;
        start();
      }
    };

    prev?.addEventListener('click', () => manual(-1));
    next?.addEventListener('click', () => manual(1));

    carousel.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') pause('hover'); });
    carousel.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') resume('hover'); });

    carousel.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) pause('focus'); });
    carousel.addEventListener('focusout', (e) => { if (!carousel.contains(e.relatedTarget)) resume('focus'); });

    document.addEventListener('visibilitychange', () => (document.hidden ? pause('tab') : resume('tab')));

    pausedBy.add('offscreen');
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        entry.isIntersecting ? resume('offscreen') : pause('offscreen');
      }, { threshold: 0.3 }).observe(carousel);
    } else {
      resume('offscreen');
    }

    if (finePointer.matches && !reducedMotion.matches) {
      stage.dataset.tilt = '';
      const cardsWrap = stage.querySelector('[data-carousel-cards]');
      stage.addEventListener('pointermove', (e) => {
        const r = stage.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        cardsWrap.style.setProperty('--rx', `${(x * 10).toFixed(2)}deg`);
        cardsWrap.style.setProperty('--ry', `${(-y * 8).toFixed(2)}deg`);
      });
      stage.addEventListener('pointerleave', () => {
        cardsWrap.style.setProperty('--rx', '0deg');
        cardsWrap.style.setProperty('--ry', '0deg');
      });
    }

    render();
  }

  const form = document.querySelector('[data-form]');
  const toast = document.querySelector('[data-toast]');
  let toastTimer;

  const hideToast = () => {
    if (!toast || toast.hidden) return;
    toast.classList.add('is-hiding');
    setTimeout(() => {
      toast.hidden = true;
      toast.classList.remove('is-hiding');
    }, reducedMotion.matches ? 0 : 400);
  };

  const showToast = (text) => {
    if (!toast) return;
    clearTimeout(toastTimer);
    toast.querySelector('[data-toast-text]').textContent = text;
    toast.classList.remove('is-hiding');
    toast.hidden = false;
    toastTimer = setTimeout(hideToast, 6000);
  };

  toast?.querySelector('[data-toast-close]').addEventListener('click', hideToast);

  if (form) {
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    const rules = {
      name: (v) => (v.trim() ? '' : 'Please enter your name.'),
      email: (v) => {
        if (!v.trim()) return 'Please enter your email.';
        return emailRe.test(v.trim()) ? '' : 'Please enter a valid email, e.g. name@company.com.';
      },
    };

    const validateField = (input) => {
      const rule = rules[input.name];
      if (!rule) return true;
      const message = rule(input.value);
      const error = document.getElementById(`${input.id}-error`);
      input.setAttribute('aria-invalid', message ? 'true' : 'false');
      if (error) error.textContent = message;
      return !message;
    };

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const fields = Object.keys(rules).map((name) => form.elements[name]);
      const invalid = fields.filter((input) => !validateField(input));

      if (invalid.length) {
        invalid[0].focus();
        return;
      }

      form.reset();
      form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
      autoGrow(form.querySelector('textarea'));
      showToast('Your request has been sent. We’ll be in touch soon.');
    });

    form.addEventListener('input', (e) => {
      if (e.target.getAttribute('aria-invalid') === 'true') validateField(e.target);
    });
    form.addEventListener('focusout', (e) => {
      if (rules[e.target.name] && e.target.value) validateField(e.target);
    });
  }

  function autoGrow(el) {
    if (!el || CSS.supports('field-sizing', 'content')) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 2}px`;
  }

  const textarea = document.querySelector('.field__control--area');
  if (textarea && !CSS.supports('field-sizing', 'content')) {
    textarea.addEventListener('input', () => autoGrow(textarea));
  }

  /* ----- reveal on scroll -------- */
  const revealEls = document.querySelectorAll('[data-reveal]');

  if ('IntersectionObserver' in window && !reducedMotion.matches) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.1 });

    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-revealed'));
  }

  /* ----- hero parallax (scroll + mouse) ----- */
  const hero = document.querySelector('.hero');
  const layers = hero ? [...hero.querySelectorAll('[data-parallax]')] : [];

  if (layers.length && !reducedMotion.matches) {
    let scrollY = 0;
    let px = 0;
    let py = 0;
    let ticking = false;

    const update = () => {
      ticking = false;
      if (scrollY > hero.offsetHeight) return;
      layers.forEach((layer) => {
        const k = parseFloat(layer.dataset.parallax) || 0;
        const x = px * k * 120;
        const y = scrollY * k * 2 + py * k * 80;
        layer.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      });
    };

    const request = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };

    window.addEventListener('scroll', () => { scrollY = window.scrollY; request(); }, { passive: true });

    if (finePointer.matches) {
      hero.addEventListener('pointermove', (e) => {
        px = e.clientX / window.innerWidth - 0.5;
        py = e.clientY / window.innerHeight - 0.5;
        request();
      });
    }
  }
})();
