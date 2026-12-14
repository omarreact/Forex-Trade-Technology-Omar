/* Forex Trade Technology theme: the few things WordPress needs on top of assets/js/site.js. No styles of its own. */
(() => {
  const cfg = window.fglWp || {};
  const home = cfg.home || '/';
  // Path of a URL inside the site, e.g. "/about-us/why-choose-us/".
  const sitePath = url => {
    try {
      const u = new URL(url, location.href);
      if (u.origin !== location.origin) return null;
      let p = u.pathname.startsWith(home) ? '/' + u.pathname.slice(home.length) : u.pathname;
      return p.endsWith('/') ? p : p + '/';
    } catch (e) { return null; }
  };

  // Menu state of the current page, as each page of the HTML site writes it (current item, open sub-menu...).
  // Recorded from the HTML site by the theme builder: [region, element number, attribute, value or null].
  const NAV = {"count":[69,50],"routes":{"/":[[0,6,"class","bs-nav-link active"]],"/solutions/brokerage-setup/":[[0,8,"class","bs-nav-link bs-menu-trigger active"],[0,12,"aria-current","page"],[0,12,"class","active"]],"/solutions/mt5-white-label/":[[0,8,"class","bs-nav-link bs-menu-trigger active"],[0,16,"aria-current","page"],[0,16,"class","active"]],"/solutions/forex-broker-hosting/":[[0,8,"class","bs-nav-link bs-menu-trigger active"],[0,20,"aria-current","page"],[0,20,"class","active"]],"/solutions/forex-liquidity-connectivity/":[[0,8,"class","bs-nav-link bs-menu-trigger active"],[0,24,"aria-current","page"],[0,24,"class","active"]],"/products/forex-crm/":[[0,8,"class","bs-nav-link bs-menu-trigger active"],[0,28,"aria-current","page"],[0,28,"class","active"]],"/technology/kyc-aml-integration/":[[0,8,"class","bs-nav-link bs-menu-trigger active"],[0,32,"aria-current","page"],[0,32,"class","active"]],"/products/payment-gateway-integration/":[[0,8,"class","bs-nav-link bs-menu-trigger active"],[0,36,"aria-current","page"],[0,36,"class","active"]],"/products/prop-firm-crm-api/":[[0,8,"class","bs-nav-link bs-menu-trigger active"],[0,40,"aria-current","page"],[0,40,"class","active"]],"/about-us/":[[0,45,"class","bs-nav-link active"]],"/how-it-works/":[[0,44,"class","bs-nav-link active"]],"/faq/":[[0,46,"class","bs-nav-link active"]]}};
  const REGIONS = ["body > .wp-site-blocks > a[href=\"#main-content\"], header.bs-site-header", "#main-content ~ footer, #main-content ~ button"];
  const here = sitePath(location.href) || '/';
  const changes = NAV.routes[here];
  if (changes) {
    const lists = REGIONS.map(sel => {
      const out = [];
      document.querySelectorAll(sel).forEach(n => { out.push(n, ...n.querySelectorAll('*')); });
      return out;
    });
    if (lists.every((l, i) => l.length === NAV.count[i])) {
      changes.forEach(([r, i, name, value]) => {
        const el = lists[r][i];
        if (value === null) el.removeAttribute(name); else el.setAttribute(name, value);
      });
    }
  }

  // Logged in: the WordPress toolbar sits on top of the page, so the sticky header starts below it.
  const header = document.querySelector("header.bs-site-header");
  const bar = document.getElementById('wpadminbar');
  if (header && bar) {
    const place = () => { header.style.top = getComputedStyle(bar).position === 'fixed' ? bar.offsetHeight + 'px' : ''; };
    place();
    addEventListener('resize', place);
  }
})();
