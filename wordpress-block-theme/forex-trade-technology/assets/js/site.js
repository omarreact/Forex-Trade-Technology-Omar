/*
 * Forex Trade Technology theme: what the Next.js site's React components do in the browser, without React.
 * The pages are the HTML that Next.js renders on the server; on the Next.js site, React then runs the effects and
 * event handlers of these components. This file does the same, in the same way, on the same markup:
 *   SiteHeader        (parts/SiteHeader.tsx): mobile menu and the Solutions menu
 *   HomeSlider        (blocks/home-slider/HomeSlider.tsx): the home page slides
 *   AudienceCarousel  (blocks/audience-carousel/AudienceCarousel.tsx): the "Who We Work With" carousel
 *   SitemapDirectory  (patterns/SitemapDirectory.tsx): the sitemap filter
 *   ContactForm       (blocks/contact-form/ContactForm.tsx): sends the contact form
 *   ScrollToTop       (parts/ScrollToTop.tsx)
 *   ReviewFeedback    (parts/ReviewFeedback.tsx): the "Suggest a change" dialog
 * No styles of its own: it only switches the same classes and attributes that React switches. The forms are sent to
 * the theme's REST route (inc/forms.php; on the Next.js site: /api/contact), whose address WordPress gives in
 * window.FTT_FORM_ENDPOINT.
 */
(() => {
  'use strict';

  const ENDPOINT = window.FTT_FORM_ENDPOINT || '/api/contact';
  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const svg = (cls, size, paths) => '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-' +
    cls + '" aria-hidden="true">' + paths.map(d => '<path d="' + d + '"></path>').join('') + '</svg>';
  const ICONS = {
    menu: size => svg('menu', size, ['M4 5h16', 'M4 12h16', 'M4 19h16']),
    x: size => svg('x', size, ['M18 6 6 18', 'm6 6 12 12']),
    arrowUpRight: size => svg('arrow-up-right', size, ['M7 7h10v10', 'M7 17 17 7']),
    arrowRight: size => svg('arrow-right', size, ['M5 12h14', 'm12 5 7 7-7 7']),
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const setAttr = (el, name, value) => {
    if (value === undefined || value === null || value === false) el.removeAttribute(name);
    else el.setAttribute(name, value === true ? '' : String(value));
  };

  /* ---------- SiteHeader ---------- */
  const header = document.querySelector('header.bs-site-header');
  if (header) {
    const nav = document.getElementById('bs-primary-nav');
    const toggle = header.querySelector('.bs-mobile-menu-toggle');
    const dropdown = header.querySelector('.bs-nav-dropdown');
    const trigger = dropdown && dropdown.querySelector('.bs-menu-trigger');
    const submenu = document.getElementById('bs-solutions');
    let menu = false;
    let sub = false;
    const render = () => {
      if (nav) nav.className = 'bs-inline-nav ' + (menu ? 'is-open' : '');
      if (toggle) {
        toggle.setAttribute('aria-label', menu ? 'Close navigation' : 'Open navigation');
        toggle.setAttribute('aria-expanded', String(menu));
        const icon = toggle.querySelector('svg');
        const want = menu ? 'lucide-x' : 'lucide-menu';
        if (icon && !icon.classList.contains(want)) icon.outerHTML = (menu ? ICONS.x : ICONS.menu)(25);
      }
      if (trigger) trigger.setAttribute('aria-expanded', String(sub));
      if (submenu) {
        submenu.className = 'bs-submenu ' + (sub ? 'is-open' : '');
        submenu.setAttribute('aria-hidden', String(!sub));
        submenu.querySelectorAll('a').forEach(a => a.setAttribute('tabindex', sub ? '0' : '-1'));
      }
    };
    toggle && toggle.addEventListener('click', () => { menu = !menu; sub = false; render(); });
    trigger && trigger.addEventListener('click', () => { sub = !sub; render(); });
    document.addEventListener('pointerdown', e => {
      if (!header.contains(e.target)) { menu = false; sub = false; render(); }
      else if (!dropdown || !dropdown.contains(e.target)) { sub = false; render(); }
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { sub = false; menu = false; render(); } });
  }

  /* ---------- HomeSlider ---------- */
  document.querySelectorAll('.bs-home-slider').forEach(section => {
    const slides = Array.from(section.querySelectorAll(':scope > .bs-slide'));
    const dots = Array.from(section.querySelectorAll('.bs-slide-dots > button'));
    const count = slides.length;
    if (!count) return;
    const INTERVAL = Math.max(3000, 6000);
    let index = Math.max(0, slides.findIndex(s => s.classList.contains('is-active')));
    let paused = false;
    let focusInside = false;
    let timer = null;
    const render = () => {
      slides.forEach((slide, i) => {
        const active = i === index;
        slide.className = 'bs-slide ' + (active ? 'is-active' : '');
        slide.setAttribute('aria-hidden', String(!active));
        setAttr(slide, 'inert', !active);
      });
      dots.forEach((dot, i) => {
        setAttr(dot, 'aria-current', i === index ? 'true' : null);
        dot.className = i === index ? 'is-active' : '';
      });
    };
    // The interval restarts whenever React re-runs the effect: when "paused" changes.
    const restart = () => {
      if (timer !== null) { clearInterval(timer); timer = null; }
      if (paused || count < 2 || reduceMotion()) return;
      timer = setInterval(() => { index = (index + 1) % count; render(); }, INTERVAL);
    };
    const setPaused = p => { if (p !== paused) { paused = p; restart(); } };
    section.addEventListener('mouseenter', () => setPaused(true));
    section.addEventListener('mouseleave', () => { if (!focusInside) setPaused(false); });
    section.addEventListener('focusin', () => { focusInside = true; setPaused(true); });
    section.addEventListener('focusout', e => { if (!section.contains(e.relatedTarget)) { focusInside = false; setPaused(false); } });
    section.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); index = (index - 1 + count) % count; render(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); index = (index + 1) % count; render(); }
    });
    dots.forEach((dot, i) => dot.addEventListener('click', () => { index = i; render(); }));
    restart();
  });

  /* ---------- AudienceCarousel ---------- */
  document.querySelectorAll('.bs-audience-carousel-section').forEach(section => {
    const viewport = section.querySelector('.bs-audience-viewport');
    const track = section.querySelector('.bs-audience-track');
    const dots = Array.from(section.querySelectorAll('.bs-audience-dot'));
    const count = dots.length;
    if (!viewport || !track || !count) return;
    let position = count;
    let step = 0;
    let animate = false;
    let interacting = false;
    let reduce = reduceMotion();
    let timer = null;
    const active = () => ((position - count) % count + count) % count;
    const render = () => {
      track.style.transform = step > 0 ? 'translate3d(-' + (position * step) + 'px,0,0)' : 'none';
      track.style.transition = animate && !reduce ? 'transform 520ms cubic-bezier(.2,.72,.2,1)' : 'none';
      const a = active();
      dots.forEach((dot, i) => {
        setAttr(dot, 'aria-current', a === i ? 'true' : null);
        dot.className = 'bs-audience-dot' + (a === i ? ' is-active' : '');
      });
      schedule();
    };
    // The autoplay interval restarts each time the position changes (it is in the effect's dependencies).
    const schedule = () => {
      if (timer !== null) { clearInterval(timer); timer = null; }
      if (count < 2 || interacting || reduce || step === 0) return;
      timer = setInterval(next, 5600);
    };
    const next = () => { animate = true; position += 1; render(); };
    const previous = () => { animate = true; position -= 1; render(); };
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    media.addEventListener('change', () => { reduce = media.matches; render(); });
    const measure = () => {
      const cards = track.querySelectorAll('.bs-audience-slide');
      if (cards.length >= 2) {
        const distance = cards[1].offsetLeft - cards[0].offsetLeft;
        if (distance > 0 && distance !== step) { step = distance; render(); }
      }
    };
    measure();
    new ResizeObserver(measure).observe(viewport);
    requestAnimationFrame(() => { animate = true; render(); });
    const buttons = section.querySelectorAll('.bs-audience-arrow');
    buttons[0] && buttons[0].addEventListener('click', previous);
    buttons[1] && buttons[1].addEventListener('click', next);
    dots.forEach((dot, i) => dot.addEventListener('click', () => { animate = true; position = count + i; render(); }));
    track.addEventListener('transitionend', e => {
      if (e.target !== track || e.propertyName !== 'transform') return;
      if (position < count || position >= count * 2) {
        position = count + ((position % count) + count) % count;
        animate = false;
        render();
        requestAnimationFrame(() => requestAnimationFrame(() => { animate = true; render(); }));
      }
    });
    section.addEventListener('pointerenter', () => { interacting = true; schedule(); });
    section.addEventListener('pointerleave', () => { interacting = false; schedule(); });
    section.addEventListener('focusin', () => { interacting = true; schedule(); });
    section.addEventListener('focusout', e => { if (!section.contains(e.relatedTarget)) { interacting = false; schedule(); } });
    render();
  });

  /* ---------- SitemapDirectory ---------- */
  document.querySelectorAll('.bs-sitemap').forEach(section => {
    const input = section.querySelector('.bs-sm-filter input');
    const status = section.querySelector('.bs-sm-status');
    const grid = section.querySelector('.bs-sm-grid');
    if (!input || !grid) return;
    const shell = grid.parentNode;
    const cols = Array.from(grid.querySelectorAll(':scope > .bs-sm-col')).map(col => {
      const list = col.querySelector('.bs-sm-list');
      return {
        col, list, items: Array.from(list.children).map(li => {
          const a = li.querySelector('a');
          const label = li.querySelector('span');
          const code = li.querySelector('code');
          return { li, text: ((label ? label.textContent : '') + ' ' + (code ? code.textContent : (a ? a.getAttribute('href') : ''))).toLowerCase() };
        }),
      };
    });
    const total = cols.reduce((n, c) => n + c.items.length, 0);
    let empty = null;
    input.addEventListener('input', () => {
      input.setAttribute('value', input.value); // React keeps a controlled input's value attribute in step
      const q = input.value.trim().toLowerCase();
      let shown = 0;
      cols.forEach(c => {
        const keep = c.items.filter(i => !q || i.text.includes(q));
        shown += keep.length;
        c.list.replaceChildren(...keep.map(i => i.li));
      });
      grid.replaceChildren(...cols.filter(c => c.list.children.length).map(c => c.col));
      if (status) status.textContent = q ? shown + ' of ' + total + ' pages' : '';
      if (q && !shown) {
        if (!empty) { empty = document.createElement('p'); empty.className = 'bs-sm-empty'; empty.textContent = 'No page matches that filter.'; }
        if (!empty.isConnected) shell.appendChild(empty);
      } else if (empty) empty.remove();
    });
  });

  /* ---------- ContactForm ---------- */
  document.querySelectorAll('form.bs-contact-form').forEach(form => {
    const button = form.querySelector('.bs-form-footer button[type="submit"]');
    const label = button ? button.firstChild.textContent : '';
    let result = null;
    const setPending = pending => {
      if (!button) return;
      button.disabled = pending;
      button.firstChild.textContent = pending ? "Sending…" : label;
    };
    const show = (ok, message) => {
      if (!result) { result = document.createElement('p'); result.setAttribute('role', 'status'); }
      result.className = 'bs-form-status ' + (ok ? 'success' : 'error');
      result.textContent = message + ' ';
      form.appendChild(result);
    };
    form.addEventListener('submit', async e => {
      e.preventDefault();
      setPending(true);
      if (result) result.remove();
      const body = new FormData(form);
      try {
        const response = await fetch(ENDPOINT, { method: 'POST', body });
        const data = await response.json();
        show(response.ok, data.message || (response.ok ? 'Message accepted by the email provider.'
          : 'Email delivery is not available. No message was sent; use the public GitHub issue fallback only if the content is safe to share.'));
        if (response.ok) form.reset();
      } catch (err) {
        show(false, 'The production mail service is unreachable. No message was delivered. A public GitHub issue draft is available below.');
      } finally { setPending(false); }
    });
  });

  /* ---------- ScrollToTop ---------- */
  document.querySelectorAll('.bs-scroll-top').forEach(button => {
    const update = () => { button.className = 'bs-scroll-top ' + (window.scrollY >= 400 ? 'visible' : ''); };
    update();
    window.addEventListener('scroll', update, { passive: true });
    button.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  });

  /* ---------- ReviewFeedback ---------- */
  const reviewButton = document.querySelector('.bs-review-trigger');
  if (reviewButton) {
    const ISSUE_BASE = 'https://github.com/omarreact/Forex-Trade-Technology-Omar/issues/new';
    const CATEGORIES = ['Design / spacing', 'Typography / colors', 'Content correction', 'Mobile / responsive', 'Navigation / interaction', 'Other'];
    // The page's path inside the site (usePathname() on the Next.js site), also when WordPress is in a sub-folder.
    const path = () => {
      const home = (window.fglWp && window.fglWp.home) || '/';
      const p = location.pathname;
      return p.startsWith(home) ? '/' + p.slice(home.length) : p;
    };
    let backdrop = null;
    let previousOverflow = '';
    let status = null;
    let sending = false;

    const issueURL = (category, section, message) => {
      const title = 'Website feedback: ' + category + ' — ' + path();
      const body = ['## Page', path(), '', '## Section', section || 'General / entire page',
        '', '## Issue type', category, '', '## Requested change', message.trim() || '(Add details here)',
        '', '---', 'Submitted from the Forex Trade Technology review widget. No private contact information included.'].join('\n');
      return ISSUE_BASE + '?' + new URLSearchParams({ title, body }).toString();
    };

    const onKeyDown = e => { if (e.key === 'Escape') close(); };
    function close() {
      if (!backdrop) return;
      backdrop.remove();
      backdrop = null;
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      reviewButton.setAttribute('aria-expanded', 'false');
      reviewButton.focus({ preventScroll: true });
    }

    function open() {
      status = null;
      if (backdrop) return;
      reviewButton.setAttribute('aria-expanded', 'true');
      const sections = Array.from(document.querySelectorAll('main section[id]')).map(el => {
        const h = el.querySelector('h2,h3');
        return { id: el.id, label: (h && h.textContent ? h.textContent.trim().slice(0, 85) : '') || el.id };
      });
      backdrop = document.createElement('div');
      backdrop.className = 'bs-review-backdrop';
      backdrop.innerHTML =
        '<div class="bs-review-dialog" role="dialog" aria-modal="true" aria-labelledby="bs-review-title" aria-describedby="bs-review-description">' +
        '<header class="bs-review-head"><div><span class="bs-review-kicker">DEVELOPMENT FEEDBACK</span><h2 id="bs-review-title">Suggest a change</h2></div>' +
        '<button type="button" class="bs-review-close" aria-label="Close feedback form">' + ICONS.x(20) + '</button></header>' +
        '<div class="bs-review-body"><p id="bs-review-description" class="bs-review-desc">Describe a design or content change for the website team.</p>' +
        '<form id="bs-review-form" class="bs-review-form">' +
        '<label class="bs-review-honeypot" aria-hidden="true">Leave blank<input tabindex="-1" autocomplete="off" value=""></label>' +
        '<div class="bs-review-two"><label>Your name<input name="name" autocomplete="name" minlength="2" maxlength="100" required="" placeholder="Name" value=""></label>' +
        '<label>Email for reply<input name="email" autocomplete="email" type="email" maxlength="150" required="" placeholder="you@example.com" value=""></label></div>' +
        '<div class="bs-review-two"><label>Page<input readonly="" aria-label="Current website page" value="' + esc(path()) + '"></label>' +
        '<label>Section<select><option value="">Entire page</option>' + sections.map(x => '<option value="' + esc(x.id) + '">' + esc(x.label) + '</option>').join('') + '</select></label></div>' +
        '<label>Issue type<select>' + CATEGORIES.map(x => '<option>' + esc(x) + '</option>').join('') + '</select></label>' +
        '<label>What should change?<textarea minlength="10" maxlength="4000" rows="4" required="" placeholder="Describe the problem and how it should look or behave."></textarea></label>' +
        '</form></div>' +
        '<footer class="bs-review-footer"><button form="bs-review-form" class="bs-review-submit" type="submit">Send feedback ' + ICONS.arrowRight(18) + '</button>' +
        '<p class="bs-review-note">Email delivery requires the production server and Resend. GitHub issue drafts are public and require your confirmation to post.</p></footer>' +
        '</div>';
      reviewButton.after(backdrop);

      const dialog = backdrop.firstChild;
      const form = dialog.querySelector('form');
      const honeypot = form.querySelector('.bs-review-honeypot input');
      const [nameInput, emailInput] = form.querySelectorAll('.bs-review-two input[name]');
      const [sectionSelect, categorySelect] = form.querySelectorAll('select');
      const textarea = form.querySelector('textarea');
      const footer = dialog.querySelector('.bs-review-footer');
      const submit = footer.querySelector('.bs-review-submit');

      const renderFooter = () => {
        let p = footer.querySelector('.bs-review-status');
        let link = footer.querySelector('.bs-review-issue-link');
        if (status) {
          if (!p) { p = document.createElement('p'); p.setAttribute('role', 'status'); footer.prepend(p); }
          p.className = 'bs-review-status ' + (status.ok ? 'success' : 'warning');
          p.textContent = status.text;
        } else if (p) p.remove();
        if (status && !status.ok) {
          if (!link) {
            link = document.createElement('a');
            link.className = 'bs-review-issue-link';
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.innerHTML = 'Review draft on GitHub ' + ICONS.arrowUpRight(17);
            p.after(link);
          }
          link.href = issueURL(categorySelect.value, sectionSelect.value, textarea.value);
        } else if (link) link.remove();
        submit.disabled = sending;
        submit.firstChild.textContent = (sending ? 'Sending…' : 'Send feedback') + ' ';
      };
      // React keeps the value attribute of controlled inputs in step with what is typed.
      [honeypot, nameInput, emailInput].forEach(el => el.addEventListener('input', () => el.setAttribute('value', el.value)));
      const updateLink = () => { if (status && !status.ok) renderFooter(); };
      [sectionSelect, categorySelect].forEach(el => el.addEventListener('change', updateLink));
      textarea.addEventListener('input', updateLink);

      dialog.querySelector('.bs-review-close').addEventListener('click', close);
      backdrop.addEventListener('mousedown', e => { if (e.target === backdrop) close(); });
      dialog.addEventListener('keydown', e => {
        if (e.key !== 'Tab') return;
        const focusables = Array.from(dialog.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href]'))
          .filter(el => el.getClientRects().length > 0 && el.tabIndex >= 0);
        if (!focusables.length) return;
        if (e.shiftKey && document.activeElement === focusables[0]) { e.preventDefault(); focusables[focusables.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === focusables[focusables.length - 1]) { e.preventDefault(); focusables[0].focus(); }
      });
      form.addEventListener('submit', async e => {
        e.preventDefault();
        status = null;
        sending = true;
        renderFooter();
        const data = new FormData();
        data.set('kind', 'website-feedback');
        data.set('name', nameInput.value.trim()); data.set('email', emailInput.value.trim());
        data.set('message', textarea.value.trim()); data.set('category', categorySelect.value);
        data.set('section', sectionSelect.value); data.set('pageUrl', window.location.href);
        data.set('website', honeypot.value);
        try {
          const response = await fetch(ENDPOINT, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
          const json = await response.json();
          if (response.ok && json.ok) {
            status = { ok: true, text: 'Your feedback was accepted by the email service.' };
            textarea.value = '';
          } else {
            status = { ok: false, text: json.message || 'Direct email submission failed. No feedback was delivered; you can open a public GitHub issue draft below.' };
          }
        } catch (err) {
          status = { ok: false, text: 'The production mail API is unreachable. No feedback was delivered. You can open a public GitHub issue draft below.' };
        } finally { sending = false; renderFooter(); }
      });

      dialog.querySelector('.bs-review-close').focus({ preventScroll: true });
      document.addEventListener('keydown', onKeyDown);
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }

    reviewButton.addEventListener('click', open);
  }
})();
