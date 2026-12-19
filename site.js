'use strict';
(() => {
  const root = document.documentElement;
  const one = (s, parent = document) => parent.querySelector(s);
  const all = (s, parent = document) => Array.from(parent.querySelectorAll(s));
  const lang = one('#language');
  const nav = one('#site-nav');
  const menu = one('#menu');
  const dialog = one('#viewer');
  const close = one('#close');
  const stage = one('#stage');
  const works = all('.archive__item');
  const anchors = all('#site-nav a');
  const sections = anchors.map(a => one(a.hash));
  const zh = () => root.lang === 'zh';
  const label = (element, en, cn) => element.setAttribute('aria-label', zh() ? cn : en);
  function changeLanguage(value) {
    root.lang = value;
    document.title = zh() ? '林晓鹏 Xiaopeng Lin · 机器人学习与视觉' : 'Xiaopeng Lin 林晓鹏 · Robot Learning & Vision';
    label(lang, '切换为中文', 'Switch to English');
    label(close, 'Close', '关闭');
    label(menu, 'Menu', '菜单');
    label(nav, 'Main', '主导航');
    label(one('.cv[hreflang="en"]'), 'Download English CV (PDF)', '下载英文简历（PDF）');
    label(one('.cv[hreflang="zh"]'), 'Download Chinese CV (PDF)', '下载中文简历（PDF）');
    one('.author__avatar img').alt = zh() ? '傍晚海边的林晓鹏' : 'Xiaopeng Lin by the sea at dusk';
    one('#map-world').alt = zh() ? '旅行足迹，点亮中国、美国、日本、韩国，标出夏威夷' : 'Places visited in China, the United States including Hawaii, Japan and South Korea';
    one('#map-china').alt = zh() ? '中国旅行足迹，点亮 13 个省级地区' : 'Travel across 13 provincial-level regions of China';
    for (const article of works) {
      const name = one('h3 strong', article).innerText;
      const link = one('.media-link', article);
      const action = one('span[lang="' + value + '"]', link).textContent;
      [link, one('.archive__item-teaser',article)].forEach(a => {
        a.setAttribute('aria-label', name + ' · ' + action);
        a.setAttribute('aria-haspopup', 'dialog');
      });
    }
    requestAnimationFrame(follow);
  }
  lang.addEventListener('click', () => {
    const next = zh() ? 'en' : 'zh';
    changeLanguage(next);
    try { localStorage.setItem('xl-language', next); } catch {}
  });
  function toggleMenu(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    one('use',menu).setAttribute('href', open ? '#i-close' : '#i-menu');
  }
  menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target) && nav.classList.contains('open')) toggleMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) { toggleMenu(false); menu.focus(); }
  });
  function follow() {
    const bottom = window.scrollY + window.innerHeight >= root.scrollHeight - 4;
    const pos = sections.reduce((i, x, j) => x.getBoundingClientRect().top < 140 ? j : i, 0);
    const active = anchors[bottom ? anchors.length - 1 : pos];
    if (!active.hasAttribute('aria-current')) {
      anchors.forEach(a => a.removeAttribute('aria-current'));
      active.setAttribute('aria-current', 'location');
    }
  }
  window.addEventListener('scroll', follow, { passive: true });
  window.addEventListener('resize', follow);
  // Keep the first frame and the full video link available if autoplay is blocked.
  const previews = new Map();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  function syncPreviews() {
    for (const [link, item] of previews) {
      const active = item.visible && !document.hidden && !dialog.open && !reducedMotion.matches;
      if (link.classList.contains('compare')) {
        link.classList.toggle('is-sweeping', active);
        continue;
      }
      if (!active) {
        if (item.video) item.video.pause();
        continue;
      }
      if (!item.video) {
        const video = document.createElement('video');
        video.muted = video.defaultMuted = true;
        video.playsInline = video.loop = true;
        video.setAttribute('aria-hidden', 'true');
        video.poster = one('img', link).src;
        video.src = link.href.replace(/\.mp4$/, '-preview.mp4');
        video.addEventListener('playing', () => { video.hidden = false; });
        video.addEventListener('error', () => { video.hidden = true; });
        video.hidden = true;
        one('img', link).after(video);
        item.video = video;
      }
      if (item.video.paused) item.video.play().catch(() => {});
    }
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        previews.get(entry.target).visible = entry.isIntersecting && entry.intersectionRatio >= 0.15;
      }
      syncPreviews();
    }, { threshold: 0.15 });
    for (const link of all('.archive__item-teaser.video, .archive__item-teaser.compare')) {
      previews.set(link, { visible: false, video: null });
      observer.observe(link);
    }
    document.addEventListener('visibilitychange', syncPreviews);
    reducedMotion.addEventListener('change', syncPreviews);
    dialog.addEventListener('close', syncPreviews);
  }
  function compare(article, title) {
    const wipe = document.createElement('div');
    wipe.className = 'wipe';
    const ratio = article.id === 'mtgnet' ? 832 / 744 : 594 / 334;
    wipe.style.aspectRatio = String(ratio);
    wipe.style.maxWidth = (65 * ratio) + 'dvh';
    const result = new Image(), original = new Image();
    result.src = one('img',article).src;
    result.alt = title;
    original.src = one('.input',article).src;
    original.alt = zh() ? '模糊输入' : 'Blurred input';
    original.className = 'front';
    const range = document.createElement('input');
    range.type = 'range'; range.value = '50'; range.min = '0'; range.max = '100';
    label(range, 'Share of image showing blurred input', '模糊输入显示比例');
    const line = document.createElement('i');
    line.append(one('.compare svg', article).cloneNode(true));
    const update = () => {
      wipe.style.setProperty('--cut', range.value + '%');
      range.setAttribute('aria-valuetext', range.value + '% ' + original.alt);
    };
    range.addEventListener('input', update);
    update();
    const left = document.createElement('b'), right = document.createElement('b');
    left.textContent = zh() ? '原图' : 'Input'; right.textContent = title;
    wipe.append(result, original, line, range, left, right);
    stage.append(wipe);
  }
  function show(article) {
    const title = one('h3 strong', article).textContent;
    const src = one('.archive__item-teaser', article).href;
    const caption = one('.caption [lang="' + root.lang + '"]', article).textContent;
    one('#viewer-title').textContent = title;
    one('#caption').textContent = caption;
    stage.replaceChildren();
    let player;
    if (article.dataset.media === 'compare') compare(article, title);
    else if (article.dataset.media === 'image') {
      const photo = new Image();
      photo.alt = caption; photo.src = src;
      const fullSize = document.createElement('a');
      fullSize.href = src; fullSize.target = '_blank'; fullSize.rel = 'noopener';
      fullSize.className = 'full-size';
      fullSize.textContent = zh() ? '打开原图 ↗' : 'Full resolution ↗';
      one('#caption').append(' ', fullSize);
      stage.append(photo);
    } else {
      player = document.createElement('video');
      player.controls = true; player.playsInline = true;
      player.poster = one('img',article).src;
      player.src = src; player.setAttribute('aria-label', caption);
      stage.append(player);
    }
    dialog.showModal();
    syncPreviews();
    if (player) player.play().catch(() => {});
  }
  if (typeof dialog.showModal === 'function') {
    for (const article of works) {
      all('.archive__item-teaser, .media-link',article).forEach(link => link.addEventListener('click', e => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault(); show(article);
      }));
    }
    dialog.addEventListener('close', () => {
      const video = one('video', stage);
      if (video) { video.pause(); video.removeAttribute('src'); video.load(); }
      stage.replaceChildren();
    });
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', e => {
      if (e.target !== dialog) return;
      const b = dialog.getBoundingClientRect();
      if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) dialog.close();
    });
  }
  const mapButtons = all('.map-switch button');
  const places = all('.places button');
  const marker = one('.locator');
  const map = one('.travel-map');
  function locate(place) {
    places.forEach(button => button.setAttribute('aria-pressed', String(button === place)));
    marker.style.left = place.dataset.x + '%';
    marker.style.top = place.dataset.y + '%';
    marker.classList.toggle('near-left', Number(place.dataset.x) < 15);
    const y = Number(place.dataset.y);
    marker.classList.toggle('label-below', y < 30 || y >= 73 || Number(place.dataset.x) < 15);
    const name = one('.place-name', marker);
    name.replaceChildren(...all('span', place).map(span => span.cloneNode(true)));
  }
  function switchMap(button) {
    const region = button.dataset.map;
    for (const tab of mapButtons) {
      const active = tab === button;
      tab.setAttribute('aria-pressed', String(active));
      one('#places-' + tab.dataset.map).hidden = !active;
      one('#map-' + tab.dataset.map).hidden = !active;
    }
    one('.hawaii', map).hidden = region !== 'world';
    locate(one('#places-' + region + ' [data-default]'));
    follow();
  }
  mapButtons.forEach(button => button.addEventListener('click', () => switchMap(button)));
  for (const place of places) {
    place.addEventListener('click', () => locate(place));
    place.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') locate(place); });
    place.addEventListener('focus', () => locate(place));
  }
  switchMap(mapButtons[0]);
  let initial = 'en';
  try { if (localStorage.getItem('xl-language') === 'zh') initial = 'zh'; } catch {}
  root.classList.remove('no-js');
  changeLanguage(initial);
})();
