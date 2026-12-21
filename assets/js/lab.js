(() => {
  'use strict';
  const nav = document.querySelector('.lab-nav');
  const toggle = nav && nav.querySelector('.lab-toggle');
  if (toggle) {
    const setOpen = open => toggle.setAttribute('aria-expanded', String(open));
    nav.classList.add('interactive');
    toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
    document.addEventListener('click', e => {
      if (!nav.contains(e.target) || e.target.closest('a')) setOpen(false);
    });
    document.addEventListener('focusin', e => { if (!nav.contains(e.target)) setOpen(false); });
    nav.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        setOpen(false);
        toggle.focus();
      }
    });
  }

  const gallery = document.querySelector('.lab-gallery');
  if (gallery) {
    const slides = Array.from(gallery.querySelectorAll('img'));
    const caption = gallery.querySelector('.lab-caption');
    const number = gallery.querySelector('.lab-counter b');
    let current = 0;
    let requested = 0;
    function show(step) {
      requested = (requested + step + slides.length) % slides.length;
      const index = requested;
      const slide = slides[index];
      function display() {
        if (requested !== index) return;
        slides[current].hidden = true;
        slide.hidden = false;
        current = index;
        caption.textContent = slide.alt;
        number.textContent = String(index + 1).padStart(2, '0');
      }
      if (slide.complete && slide.naturalWidth) {
        display();
      } else {
        slide.onload = display;
        slide.onerror = () => {
          if (requested === index) {
            requested = current;
            caption.textContent = 'Photo unavailable. Please try again.';
          }
        };
        if (slide.dataset.src) slide.src = slide.dataset.src;
      }
    }
    gallery.querySelector('.lab-controls').hidden = false;
    gallery.querySelectorAll('button').forEach(button =>
      button.addEventListener('click', () => show(Number(button.dataset.step))));
    gallery.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        show(e.key === 'ArrowRight' ? 1 : -1);
      }
    });
  }

  const search = document.querySelector('#lab-search');
  if (search) {
    const output = document.querySelector('#lab-search-count');
    const normalize = text => text.toLowerCase().normalize('NFKC').trim();
    const years = Array.from(document.querySelectorAll('.lab-year'), section => ({
      section,
      link: document.querySelector('.lab-year-index a[href="#' + section.getAttribute('aria-labelledby') + '"]'),
      entries: Array.from(section.querySelectorAll('.lab-posts li'), row => ({
        row,
        text: normalize([row.querySelector('h3').textContent, row.querySelector('time').textContent, row.dataset.tags].join(' '))
      }))
    }));
    function filter() {
      const terms = normalize(search.value).split(/\s+/);
      let matches = 0;
      for (const { section, link, entries } of years) {
        let visible = 0;
        for (const { row, text } of entries) {
          row.hidden = !terms.every(part => text.includes(part));
          if (!row.hidden) visible++;
        }
        section.hidden = visible === 0;
        if (link) link.hidden = section.hidden;
        matches += visible;
      }
      output.textContent = matches ? matches + (matches === 1 ? ' post' : ' posts') : 'No matching posts · 未找到相关文章';
    }
    const query = new URLSearchParams(location.search).get('q');
    if (query !== null) search.value = query;
    search.closest('.lab-searchbar').hidden = false;
    search.addEventListener('input', filter);
    window.addEventListener('pageshow', filter);
    filter();
  }

  // The original image links remain usable without JavaScript or native dialogs.
  const photos = Array.from(document.querySelectorAll('#main a[href]:not([download])'))
    .filter(link => link.origin === location.origin && /\.(?:jpe?g|jfif|png|webp|gif|avif)$/i.test(link.pathname));
  if (photos.length && typeof HTMLDialogElement !== 'undefined' && HTMLDialogElement.prototype.showModal) {
    const viewer = document.createElement('dialog');
    viewer.className = 'lab-viewer';
    viewer.setAttribute('aria-labelledby', 'lab-photo-caption');
    viewer.innerHTML = '<button type="button" aria-label="Close image" autofocus>×</button>' +
      '<img alt=""><div><button type="button" aria-label="Previous image">←</button>' +
      '<span id="lab-photo-caption" aria-live="polite"></span>' +
      '<button type="button" aria-label="Next image">→</button></div>';
    document.body.append(viewer);
    const image = viewer.querySelector('img');
    const caption = viewer.querySelector('span');
    const [close, previous, next] = viewer.querySelectorAll('button');
    let current = 0;
    function preview(index) {
      current = (index + photos.length) % photos.length;
      const link = photos[current];
      const thumb = link.querySelector('img');
      image.alt = (thumb && thumb.alt) || link.textContent.trim() || 'Image';
      image.src = link.href;
      caption.textContent = (current + 1) + ' / ' + photos.length + ' · ' + image.alt;
    }
    photos.forEach((link, index) => {
      link.setAttribute('aria-haspopup', 'dialog');
      link.addEventListener('click', e => {
        if (e.button || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
        e.preventDefault();
        preview(index);
        viewer.showModal();
      });
    });
    previous.hidden = next.hidden = photos.length === 1;
    previous.addEventListener('click', () => preview(current - 1));
    next.addEventListener('click', () => preview(current + 1));
    viewer.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        preview(current + (e.key === 'ArrowRight' ? 1 : -1));
      }
    });
    viewer.addEventListener('click', e => {
      if (e.target === viewer || e.target === close) viewer.close();
    });
    viewer.addEventListener('close', () => image.removeAttribute('src'));
  }
})();
