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
  const filterBar = document.querySelector('.filter-bar');
  const drawer = document.querySelector('#filter-drawer');
  const advanced = ['region', 'material'];
  const facets = ['period', 'style', ...advanced];
  const labels = {period: 'Thời kỳ', style: 'Phong cách', region: 'Khu vực', material: 'Vật liệu'};
  const selections = Object.fromEntries(facets.map(name => [name, new Set()]));
  const params = new URLSearchParams(location.search);
  let revision = 0, timer, pagefind, matches = [], limit = 12;
  status.textContent = 'Đang tải thư viện…';
  let records;
  try { records = await catalog(); } catch { status.textContent = 'Không tải được danh mục.'; return; }
  const byUrl = new Map(records.map(record => [record.url, record]));
  const values = Object.fromEntries(facets.map(name => [name, [...new Set(records.flatMap(record => record[name]))].sort((a,b)=>a.localeCompare(b,'vi'))]));
  for (const name of facets) params.getAll(name).forEach(value => selections[name].add(value));
  document.querySelector('#archive-q').value = params.get('q') || '';

  function makeOptions(name, container, searchable) {
    const host = container.querySelector(searchable ? '.facet-options' : '.drawer-options');
    host.replaceChildren(...values[name].map(value => {
      const label = document.createElement('label');
      label.className = 'facet-option';
      const input = document.createElement('input');
      input.type = 'checkbox'; input.value = value; input.checked = selections[name].has(value);
      input.addEventListener('change', () => {
        input.checked ? selections[name].add(value) : selections[name].delete(value);
        sync(); schedule();
      });
      const text = document.createElement('span'); text.textContent = value;
      label.append(input,text); return label;
    }));
    if (searchable) container.querySelector('.facet-search').addEventListener('input', event => {
      const q=normalize(event.target.value);
      host.querySelectorAll('.facet-option').forEach(row=>row.hidden=!normalize(row.textContent).includes(q));
    });
  }
  document.querySelectorAll('[data-options]').forEach(pop=>makeOptions(pop.dataset.options,pop,true));
  advanced.forEach(name=>makeOptions(name,document.querySelector('[data-drawer-facet="'+name+'"]'),false));

  function sync() {
    document.querySelectorAll('[data-facet]').forEach(button=>{
      const name=button.dataset.facet, count=selections[name].size;
      button.classList.toggle('is-active',count>0);
      button.querySelector('.pill-count').textContent=count;
      button.querySelector('.pill-count').hidden=!count;
      document.querySelectorAll('[data-options="'+name+'"] input').forEach(i=>i.checked=selections[name].has(i.value));
    });
    advanced.forEach(name=>document.querySelectorAll('[data-options="'+name+'"],[data-drawer-facet="'+name+'"] input').forEach(i=>i.checked=selections[name].has(i.value)));
    const count=advanced.reduce((sum,n)=>sum+selections[n].size,0);
    const moreChip=document.querySelector('.more-count');moreChip.textContent=count||'';moreChip.hidden=!count;
    const chips=document.querySelector('.active-chip-list');
    chips.replaceChildren();
    for(const name of facets) for(const value of selections[name]){
      const chip=document.createElement('button');chip.type='button';chip.className='active-chip';chip.textContent=labels[name]+': '+value+' ×';
      chip.addEventListener('click',()=>{selections[name].delete(value);sync();schedule()});chips.append(chip);
    }
    const active=document.querySelector('.active-filters');active.hidden=!chips.children.length;
  }
  function render(){
    results.replaceChildren(...matches.slice(0,limit).map(record=>{
      const li=document.createElement('li'),h=document.createElement('h2'),a=document.createElement('a'),p=document.createElement('p');
      a.href=record.url;a.textContent=record.title;p.textContent=record.description||'';h.append(a);li.append(h,p);return li;
    }));
    status.textContent=matches.length+' kết quả';
    more.hidden=matches.length<=limit;
  }
  async function update(current){
    const query=document.querySelector('#archive-q').value.trim(), url=new URL(location.href);
    for(const name of ['q',...facets]) url.searchParams.delete(name);
    if(query)url.searchParams.set('q',query);
    for(const name of facets)for(const value of selections[name])url.searchParams.append(name,value);
    history.replaceState(null,'',url);
    markPeriod(selections.period.values().next().value||'');revealCurrentPeriod();
    const filtered=records.filter(record=>facets.every(name=>!selections[name].size||[...selections[name]].some(v=>record[name].includes(v))));
    let next=filtered;
    if(query){
      const metadata=filtered.filter(record=>matchWords(normalize([record.title,record.description,...record.keywords,...facets.flatMap(n=>record[n])].join(' ')),query));
      next=metadata;
      try{pagefind||=import('/pagefind/pagefind.js');const response=await(await pagefind).search(query);const eligible=new Set(filtered);const indexed=await Promise.all(response.results.map(r=>r.data()));next=[...new Set([...metadata,...indexed.map(r=>byUrl.get(r.url)).filter(r=>eligible.has(r))])]}catch{}
    }
    if(current!==revision)return;matches=next;limit=12;render();
  }
  function schedule(delay=0){clearTimeout(timer);const current=++revision;timer=setTimeout(()=>update(current),delay)}
  document.querySelectorAll('[data-facet]').forEach(button=>button.addEventListener('click',()=>{
    const pop=document.querySelector(button.getAttribute('aria-controls')),open=pop.hidden;
    document.querySelectorAll('.filter-popover').forEach(p=>p.hidden=true);document.querySelectorAll('[data-facet]').forEach(b=>b.setAttribute('aria-expanded','false'));
    pop.hidden=!open;button.setAttribute('aria-expanded',String(open));
  }));
  document.addEventListener('click',e=>{if(!e.target.closest('.filter-controls')){document.querySelectorAll('.filter-popover').forEach(p=>p.hidden=true);document.querySelectorAll('[data-facet]').forEach(b=>b.setAttribute('aria-expanded','false'))}});
  document.querySelectorAll('[data-open-filters]').forEach(b=>b.addEventListener('click',()=>drawer.showModal()));
  document.querySelectorAll('[data-close-filters]').forEach(b=>b.addEventListener('click',()=>drawer.close()));
  document.querySelectorAll('[data-clear-filters]').forEach(b=>b.addEventListener('click',()=>{facets.forEach(n=>selections[n].clear());sync();schedule()}));
  document.querySelector('#archive-q').addEventListener('input',()=>schedule(140));
  more.addEventListener('click',()=>{limit+=12;render()});
  let previous=window.scrollY;
  window.addEventListener('scroll',()=>{const current=window.scrollY;if(current<previous-6)filterBar.classList.remove('is-hidden');else if(current>previous+6&&current>180)filterBar.classList.add('is-hidden');previous=current},{passive:true});
  sync();schedule();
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
