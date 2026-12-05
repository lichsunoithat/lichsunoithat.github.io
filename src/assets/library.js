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

function markPeriod(period) {
  document.querySelectorAll('.timeline a[href*="?period="]').forEach(link => {
    if (new URL(link.href).searchParams.get('period') === period) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
}

const drawer = document.querySelector('#site-drawer');
document.querySelector('[data-open-drawer]')?.addEventListener('click', () => drawer.showModal());
drawer?.addEventListener('click', event => {
  if (event.target === drawer) drawer.close();
});
function revealCurrentPeriod() {
  const current = document.querySelector('.timeline [aria-current]');
  if (!current) return;
  const track = current.parentElement;
  const {left, right} = track.getBoundingClientRect();
  const rect = current.getBoundingClientRect();
  if (rect.left < left) track.scrollLeft += rect.left - left;
  if (rect.right > right) track.scrollLeft += rect.right - right;
}
revealCurrentPeriod();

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
        record.title, record.description, ...record.style, ...record.keywords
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

const archive = document.querySelector('#archive-filter');
if (archive) initializeArchive();

async function initializeArchive() {
  const status = document.querySelector('#archive-status');
  const results = document.querySelector('#archive-results');
  const more = document.querySelector('#archive-more');
  const facets = ['period', 'style', 'region', 'material'];
  const parameters = new URLSearchParams(location.search);
  let revision = 0;
  let timer;
  let pagefind;
  let matches = [];
  let limit = 12;
  status.textContent = 'Đang tải thư viện…';
  let records;
  try {
    records = await catalog();
  } catch {
    status.textContent = 'Không tải được danh mục. Vui lòng tải lại trang.';
    return;
  }
  const byUrl = new Map(records.map(record => [record.url, record]));
  for (const name of facets.slice(1)) {
    const values = [...new Set(records.flatMap(record => record[name]))].sort((a, b) => a.localeCompare(b, 'vi'));
    values.forEach(value => archive.elements[name].add(new Option(value, value)));
  }
  for (const name of ['q', ...facets]) archive.elements[name].value = parameters.get(name) || '';
  function render() {
    results.replaceChildren(...matches.slice(0, limit).map(record => {
      const item = document.createElement('li');
      const heading = document.createElement('h2');
      const link = document.createElement('a');
      link.href = record.url;
      link.textContent = record.title;
      const description = document.createElement('p');
      description.textContent = record.description || '';
      heading.append(link);
      item.append(heading, description);
      return item;
    }));
    status.textContent = matches.length ? `${matches.length} bài viết` : 'Chưa có bài viết phù hợp với lựa chọn của bạn.';
    more.hidden = matches.length <= limit;
  }
  async function update(current) {
    const values = new FormData(archive);
    const query = values.get('q').trim();
    const url = new URL(location.href);
    for (const [name, value] of values) {
      if (value.trim()) url.searchParams.set(name, value.trim());
      else url.searchParams.delete(name);
    }
    history.replaceState(null, '', url);
    markPeriod(values.get('period'));
    revealCurrentPeriod();
    const filtered = records.filter(record => facets.every(name => !values.get(name) || record[name].includes(values.get(name))));
    let next = filtered;
    if (query) {
      const metadata = filtered.filter(record => matchWords(normalize([
        record.title, record.description, ...record.keywords, ...facets.flatMap(name => record[name])
      ].join(' ')), query));
      next = metadata;
      try {
        pagefind ||= import('/pagefind/pagefind.js');
        const response = await (await pagefind).search(query);
        const eligible = new Set(filtered);
        const indexed = await Promise.all(response.results.map(result => result.data()));
        next = [...new Set([...metadata, ...indexed.map(item => byUrl.get(item.url)).filter(record => eligible.has(record))])];
      } catch {
        // Metadata remains searchable if the full-text index cannot load.
      }
    }
    if (current !== revision) return;
    matches = next;
    limit = 12;
    render();
  }
  function schedule(delay = 0) {
    clearTimeout(timer);
    const current = ++revision;
    timer = setTimeout(() => update(current), delay);
  }
  archive.addEventListener('input', event => schedule(event.target.name === 'q' ? 160 : 0));
  archive.addEventListener('submit', event => {
    event.preventDefault();
    schedule();
  });
  archive.addEventListener('reset', () => schedule());
  more.addEventListener('click', () => {
    limit += 12;
    render();
    results.children[limit - 12]?.querySelector('a')?.focus();
  });
  schedule();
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
