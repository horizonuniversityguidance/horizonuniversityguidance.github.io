{
  const $ = id => document.getElementById(id);
  const all = (sel, fn) => document.querySelectorAll(sel).forEach(fn);
  const { email, bookingUrl } = window.SITE;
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

  if (bookingUrl) all('[data-book]', a => { a.href = bookingUrl; });

  // Everything below belongs to the home page.
  if ($('enquiry')) home();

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

    // Booking buttons: the Google Meet booking page once there is one, the form until then.
    const showTimes = () => { $('times').hidden = !$('f-topic').selectedOptions[0].hasAttribute('data-times'); };
    $('f-topic').addEventListener('change', showTimes);
    showTimes();
    if (!bookingUrl) all('[data-book]', a =>
      a.addEventListener('click', () => { $('f-topic').selectedIndex = 0; showTimes(); }));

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

    // Highlight the section being read in the top menu.
    const links = [...document.querySelectorAll('header nav a')];
    const mark = () => {
      const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
      let now = links[0];
      for (const a of links)
        if ($(a.dataset.section || a.hash.slice(1)).getBoundingClientRect().top < innerHeight * .4) now = a;
      if (atEnd) now = links.at(-1);
      links.forEach(a => a === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    };
    addEventListener('scroll', mark, { passive: true });
    mark();
  }
}
