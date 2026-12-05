const normalize = (value) => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').trim();
let catalogPromise;
function catalog() {
  catalogPromise ||= fetch('/catalog.json').then(response => {
    if (!response.ok) throw new Error('Không tải được danh mục.');
    return response.json();
  });
  return catalogPromise;
}

function matchWords(value, query) {
  return normalize(query).split(/\s+/).every(word => value.includes(word));
}


const drawer = document.querySelector('#site-drawer');
document.querySelector('[data-open-drawer]')?.addEventListener('click', () => drawer.showModal());
drawer?.addEventListener('click', event => {
  if (event.target === drawer) drawer.close();
});
document.querySelectorAll('[data-suggest]').forEach(input => {
  const list = input.form.querySelector('.suggestions');
  let sequence = 0;
  function close() {
    sequence++;
    list.hidden = true;
  }
  input.addEventListener('input', async () => {
    const current = ++sequence;
    const query = input.value.trim();
    if (query.length < 2) {
      close();
      return;
    }
    try {
      const records = await catalog();
      if (current !== sequence) return;
      const matches = records.filter(record => matchWords(normalize([
        record.title, record.description
      ].join(' ')), query)).slice(0, 5);
      list.replaceChildren(...matches.map(record => {
        const li = document.createElement('li');
        const link = document.createElement('a');
        link.href = record.url;
        link.textContent = record.title;
        li.append(link);
        return li;
      }));
      list.hidden = !matches.length;
    } catch {
      close();
    }
  });
  input.form.addEventListener('focusout', event => {
    if (!input.form.contains(event.relatedTarget)) close();
  });
  input.form.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !list.hidden) {
      event.preventDefault();
      close();
      input.focus();
    }
    if (event.key === 'ArrowDown' && event.target === input && !list.hidden) {
      event.preventDefault();
      list.querySelector('a')?.focus();
    }
  });
});


const archiveSearch = document.querySelector('#archive-search');
if (archiveSearch) {
  const input = document.querySelector('#archive-q');
  const status = document.querySelector('#archive-status');
  const results = document.querySelector('#archive-results');
  const more = document.querySelector('#archive-more');
  let pagefind;
  let matches = [];
  let limit = 12;
  async function search(query) {
    const url = new URL(location.href);
    for (const name of ['period', 'style', 'region', 'material']) url.searchParams.delete(name);
    query ? url.searchParams.set('q', query) : url.searchParams.delete('q');
    history.replaceState(null, '', url);
    if (!query) {
      results.replaceChildren();
      status.textContent = '';
      more.hidden = true;
      return;
    }
    status.textContent = 'Đang tìm…';
    try {
      pagefind ||= import('/pagefind/pagefind.js');
      const response = await (await pagefind).search(query);
      matches = await Promise.all(response.results.map(result => result.data()));
      limit = 12;
      render();
    } catch {
      status.textContent = 'Không thể tải kết quả. Vui lòng thử lại.';
    }
  }
  function render() {
    results.replaceChildren(...matches.slice(0, limit).map(record => {
      const item = document.createElement('li'), heading = document.createElement('h2'), link = document.createElement('a');
      link.href = record.url; link.textContent = record.meta?.title || record.url;
      heading.append(link); item.append(heading); return item;
    }));
    status.textContent = matches.length + ' kết quả';
    more.hidden = matches.length <= limit;
  }
  let timer;
  input.value = new URLSearchParams(location.search).get('q') || '';
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => search(input.value.trim()), 150); });
  archiveSearch.addEventListener('submit', event => { event.preventDefault(); search(input.value.trim()); });
  more.addEventListener('click', () => { limit += 12; render(); });
  if (input.value.trim()) search(input.value.trim());
}

const toc = document.querySelector('.reading-toc');
if (toc) {
  const headings = [...document.querySelectorAll('.article-body h2, .article-body h3')];
  const list = toc.querySelector('ol');
  const links = headings.map((heading, index) => {
    heading.id ||= 'muc-' + (index + 1);
    const li = document.createElement('li');
    li.classList.toggle('toc-subheading', heading.matches('h3'));
    const link = document.createElement('a');
    link.href = '#' + heading.id;
    link.textContent = heading.textContent;
    li.append(link);
    list.append(li);
    return link;
  });
  if (links.length) {
    toc.hidden = false;
    let scheduled = false;
    function updateToc() {
      scheduled = false;
      let active = 0;
      headings.forEach((heading, index) => {
        if (heading.getBoundingClientRect().top <= 140) active = index;
      });
      links.forEach((link, index) => {
        if (index === active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }
    window.addEventListener('scroll', () => {
      if (!scheduled) requestAnimationFrame(updateToc);
      scheduled = true;
    }, {passive: true});
    updateToc();
    const target = headings.find(heading => '#' + heading.id === location.hash);
    if (target) target.scrollIntoView();
  }
}

const articleImages = document.querySelectorAll('.article-body img, .article-cover img');
if (articleImages.length) {
  const dialog = document.createElement('dialog');
  dialog.className = 'lightbox';
  dialog.setAttribute('aria-label', 'Phóng to ảnh tư liệu');
  dialog.innerHTML = '<form method="dialog"><button>Đóng</button></form><button type="button" class="zoom-toggle" aria-pressed="false">Phóng to</button><div class="zoom-stage"><img alt=""></div>';
  document.body.append(dialog);
  const zoom = dialog.querySelector('.zoom-toggle');
  const image = dialog.querySelector('img');
  function setZoom(active) {
    dialog.classList.toggle('is-zoomed', active);
    zoom.setAttribute('aria-pressed', String(active));
    zoom.textContent = active ? 'Thu nhỏ' : 'Phóng to';
  }
  zoom.addEventListener('click', () => setZoom(!dialog.classList.contains('is-zoomed')));
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  articleImages.forEach(original => {
    if (original.closest('a, button')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'image-trigger';
    button.setAttribute('aria-label', 'Xem ảnh lớn: ' + original.alt);
    original.before(button);
    button.append(original);
    button.addEventListener('click', () => {
      setZoom(false);
      image.src = original.src;
      image.alt = original.alt;
      dialog.showModal();
    });
  });
}

document.querySelectorAll('[data-before-after]').forEach(comparison => {
  const slider = comparison.querySelector('input[type="range"]');
  const stage = comparison.querySelector('.before-after-stage');
  function reveal() {
    stage.style.setProperty('--reveal', slider.value + '%');
    slider.setAttribute('aria-valuetext', slider.value + '% ảnh trước');
  }
  slider.addEventListener('input', reveal);
  reveal();
});
