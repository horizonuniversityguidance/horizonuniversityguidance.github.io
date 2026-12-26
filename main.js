{
  const $ = id => document.getElementById(id);
  const all = (sel, fn) => document.querySelectorAll(sel).forEach(fn);
  const { email, bookingUrl, rates } = window.SITE;
  const root = document.currentScript.src;   // the French pages sit one folder down
  const words = {
    en: { subject: ': ', times: 'Times that suit me: ', copied: 'Copied', failed: 'Copy failed' },
    fr: { subject: '\u00a0: ', times: 'Mes disponibilités\u00a0: ', copied: 'Copié', failed: 'Échec de la copie' }
  }[document.documentElement.lang];

  // Switching language keeps the visitor at the same section.
  all('.lang a', a => a.addEventListener('click', () => { a.hash = location.hash; }));

  // The address may only break before the @ on narrow screens.
  const [user, host] = email.split('@');
  all('[data-mail]', a => {
    a.href = 'mailto:' + email;
    a.replaceChildren(user, document.createElement('wbr'), '@' + host);
  });
  $('year').textContent = new Date().getFullYear();

  if (bookingUrl) all('[data-book]', a => { a.href = bookingUrl; a.target = '_blank'; a.rel = 'noopener'; });

  if ($('money')) currencies();

  // Everything below belongs to the home page.
  if ($('enquiry')) home();

  // The prices on the Services page are written in euros; the other currencies come from the rates in config.js.
  function currencies() {
    const lang = document.documentElement.lang;
    const prices = [...document.querySelectorAll('.price')].map(el => ({ el, text: el.textContent, euros: parseInt(el.textContent, 10) }));
    const buttons = [...document.querySelectorAll('#money button')];
    const step = { INR: 10, USD: 1, GBP: 1 };   // round to the nearest 10 rupees, 1 dollar or 1 pound
    const show = currency => {
      const converted = currency !== 'EUR';
      const format = new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-US',
        { style: 'currency', currency, currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 });
      for (const { el, text, euros } of prices)
        el.textContent = converted
          ? format.format(Math.round(euros * rates[currency] / step[currency]) * step[currency]).replace(/\s/g, '\u00a0')
          : text;
      buttons.forEach(b => b.setAttribute('aria-pressed', b.value === currency));
      $('rate').firstElementChild.hidden = !converted;
    };
    const day = $('rate').querySelector('time');
    day.dateTime = rates.date;
    day.textContent = new Date(rates.date).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { dateStyle: 'long', timeZone: 'UTC' });
    // Remember the choice for the next visit, where the browser allows it.
    buttons.forEach(b => b.addEventListener('click', () => {
      show(b.value);
      try { localStorage.setItem('currency', b.value); } catch { /* storage is off */ }
    }));
    let saved;
    try { saved = localStorage.getItem('currency'); } catch { /* storage is off */ }
    if (buttons.some(b => b.value === saved)) show(saved);
    $('money').hidden = false;
  }

  function home() {
    $('placeholder-note').hidden = !/@example\./.test(email);

    // Student testimonials, from testimonials.js.
    const quotes = window.TESTIMONIALS;
    $('testimonials').hidden = !quotes.length;
    for (const t of quotes) {
      const card = document.createElement('li');
      const add = (tag, text) => { const el = document.createElement(tag); el.textContent = text; return el; };
      const by = document.createElement('p');
      by.append(add('b', t.name), add('span', t.detail));
      const who = document.createElement('div');
      if (t.photo) {
        const img = new Image(56, 56);
        img.alt = '';
        img.onerror = () => img.remove();
        img.src = new URL(t.photo, root);
        who.append(img);
      }
      who.append(by);
      card.append(add('blockquote', t.quote), who);
      card.classList.toggle('sample', !!t.sample);
      $('quotes').append(card);
    }

    // The box for suggested times only shows for sessions.
    const showTimes = () => { $('times').hidden = !$('f-topic').selectedOptions[0].hasAttribute('data-times'); };
    $('f-topic').addEventListener('change', showTimes);
    showTimes();

    const message = () => {
      const f = new FormData($('enquiry'));
      const times = !$('times').hidden && f.get('times').trim();
      return {
        subject: f.get('topic') + words.subject + f.get('name').trim(),
        body: [f.get('message').trim(), times && words.times + times, f.get('name').trim()]
          .filter(Boolean).join('\n\n')
      };
    };
    $('enquiry').addEventListener('submit', e => {
      e.preventDefault();
      const { subject, body } = message();
      $('done').hidden = false;
      location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\n/g, '\r\n'))}`;
    });

    const copy = async (button, text) => {
      const label = button.dataset.label ??= button.textContent;
      try { await navigator.clipboard.writeText(text); button.textContent = words.copied; }
      catch { button.textContent = words.failed; }
      setTimeout(() => { button.textContent = label; }, 2000);
    };
    $('copy-address').addEventListener('click', e => copy(e.currentTarget, email));
    $('copy-message').addEventListener('click', e => {
      const { subject, body } = message();
      copy(e.currentTarget, `${subject}\n\n${body}`);
    });
  }
}
