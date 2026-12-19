/* Ratnatrayi: contact form, newsletter sign-ups and logins. Settings live in site-config.js.
   Must load after site-config.js and before main.js. */
(function () {
  'use strict';
  var cfg = window.RATNATRAYI || {};
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  // Personal details may only travel over HTTPS (or to a developer's own machine)
  function safeUrl(value) {
    if (!value) return '';
    try {
      var u = new URL(value, location.href);
      var local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(u.hostname);
      if (u.protocol === 'https:' || (u.protocol === 'http:' && local)) return u.href;
    } catch (e) { /* fall through */ }
    console.error('site-config.js: ignored an address that is not https:', value);
    return '';
  }

  /* ---------- Contact and newsletter ---------- */
  function say(form, kind, title, text) {
    var box = form.querySelector('.form-status');
    if (!box) {
      box = document.createElement('div');
      box.className = 'form-status';
      box.setAttribute('role', 'status');
      form.append(box);
    }
    box.dataset.kind = kind;
    box.textContent = '';
    var strong = document.createElement('strong');
    strong.textContent = title;
    box.append(strong, ' ' + text);
  }

  $$('form[data-form]').forEach(function (form) {
    var contact = form.dataset.form === 'contact';
    var button = form.querySelector('[type=submit]');
    var label = button.textContent;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (button.disabled) return;
      var url = safeUrl(contact ? cfg.contactUrl : cfg.newsletterUrl);
      if (!url) {
        say(form, 'off', 'Not connected yet.', contact
          ? 'Your message was not sent. Please email info@ratnatrayi.in or call +91 84520 25425.'
          : 'Sign-ups open when the site goes live, so your email was not saved.');
        return;
      }
      button.disabled = true;
      button.textContent = contact ? 'Sending…' : 'Subscribing…';
      form.setAttribute('aria-busy', 'true');
      var stop = new AbortController();
      var timer = setTimeout(function () { stop.abort(); }, 20000);
      fetch(url, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' }, signal: stop.signal })
        .then(function (r) {
          if (!r.ok) throw new Error('Server answered ' + r.status);
          form.reset();
          say(form, 'ok', contact ? 'Message sent.' : 'You’re subscribed.', contact
            ? 'A member of our team will be in touch.'
            : 'We’ll email you when we publish something new.');
        })
        .catch(function (err) {
          console.error('Form not sent:', err);
          say(form, 'bad', contact ? 'Your message was not sent.' : 'We couldn’t subscribe you.', contact
            ? 'Please try again, or call +91 84520 25425.'
            : 'Please check your connection and try again.');
        })
        .then(function () {
          clearTimeout(timer);
          button.disabled = false;
          button.textContent = label;
          form.removeAttribute('aria-busy');
        });
    });
  });

  /* ---------- Logins ----------
     The password is never read or stored here: the browser posts the form directly to the portal. */
  [['investor', cfg.investorLogin, 'client-login'], ['partner', cfg.partnerLogin, 'partner-login']].forEach(function (item) {
    var login = item[1] || {}, url = safeUrl(login.url);
    if (url && login.mode === 'redirect') {
      $$('a[href*="' + item[2] + '"]').forEach(function (a) { a.href = url; });
    }
    var form = document.querySelector('form[data-login="' + item[0] + '"]');
    if (!form) return;
    if (url && login.mode === 'redirect') { location.replace(url); return; }
    if (url) {
      form.action = url;
      form.removeAttribute('data-portal-pending'); // main.js shows "Portal coming soon" while this is present
    }
    var reset = safeUrl(login.resetUrl);
    if (reset) form.querySelector('.login__forgot').href = reset;
  });
})();
