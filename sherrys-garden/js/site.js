/* =================================================================
   site.js — 全ページ共通
   01. スクロールロック（メニュー・写真ビューア共通）
   02. ハンバーガーメニュー
   03. トップへ戻るボタン
   04. スクロール連動フェードイン
   05. 演出（オープニング・タイピング・時間差・光の粒・読み進みバー・肉球スタンプ）
   ※ <head> 内のインラインスクリプトで <html> に .js クラス
     （と、オープニング用の .is-intro ／ 開いた直後の .is-entering）を付けている前提
================================================================= */
(() => {
  'use strict';

  const root = document.documentElement;

  /* --- 01. スクロールロック ----------------------------------------
     ロックの「理由」を Set で管理し、1つでも残っていればロックする。
     （メニューと写真ビューアが互いのロックを解除してしまうのを防ぐ）
     ※ html に overflow-x: clip があるため、body ではなく html に付ける。 */
  const lockReasons = new Set();

  function setScrollLock(reason, locked) {
    if (locked) lockReasons.add(reason);
    else lockReasons.delete(reason);
    root.classList.toggle('is-locked', lockReasons.size > 0);
  }

  /* --- 02. ハンバーガーメニュー --------------------------------------- */
  const menuCheck = document.getElementById('menu-btn-check');

  if (menuCheck) {
    const syncMenu = () => setScrollLock('menu', menuCheck.checked);
    const closeMenu = () => {
      menuCheck.checked = false;
      syncMenu();
    };

    menuCheck.addEventListener('change', syncMenu);

    // メニュー内のリンク・背景をタップしたら閉じる
    document.querySelectorAll('.menu-content a, .menu-background').forEach(el => {
      el.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && menuCheck.checked) closeMenu();
    });

    // 開いたままPC幅に広げた場合、ロックが残らないよう閉じる
    window.matchMedia('(min-width: 769px)').addEventListener('change', e => {
      if (e.matches) closeMenu();
    });
  }

  /* --- 03. トップへ戻るボタン ----------------------------------------- */
  const GOTOP_THRESHOLD = 300;
  const goTopBtn = document.querySelector('.gotop');

  if (goTopBtn) {
    const updateGoTop = () => {
      goTopBtn.classList.toggle('is-show', window.scrollY > GOTOP_THRESHOLD);
    };
    window.addEventListener('scroll', updateGoTop, { passive: true });
    updateGoTop();
  }

  /* --- 04. スクロール連動フェードイン --------------------------------- */
  const fadeObserver = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target); // 一度表示したら監視をやめる
        });
      }, { rootMargin: '0px 0px -10% 0px' })
    : null;

  // 後から追加した要素（index のランダムギャラリーなど）にも使えるよう公開する
  function observeFadeIn(scope = document) {
    scope.querySelectorAll('.fade-in:not(.is-visible)').forEach(el => {
      if (fadeObserver) fadeObserver.observe(el);
      else el.classList.add('is-visible');
    });
  }

  observeFadeIn();

  /* --- 05. 演出 --------------------------------------------------------
     見た目は style.css の「14. Effects」とセット。
     使わないものは FX の値を false にすると止められる */
  const FX = {
    intro:    true,  // 05-1 オープニング（<html data-intro> のページだけ）
    typing:   true,  // 05-2 タイピング（data-type の付いた行）
    stagger:  true,  // 05-3 同時に現れるものに時間差
    motes:    true,  // 05-4 ひだまりの光の粒
    progress: true,  // 05-5 肉球の読み進みバー
    pawStamp: true,  // 05-6 クリックで肉球スタンプ
  };

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

  // 肉球の形（オープニング・スタンプ・読み進みバーで共通）をページに1つだけ置く
  const pawDefs = document.createElement('div');
  pawDefs.innerHTML =
    '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">' +
    '<symbol id="sg-paw" viewBox="0 0 64 64">' +
    '<path fill="currentColor" d="M32 30c-9 0-17 9-17 17 0 6 5 9 10 8 3-.5 4-2 7-2s4 1.5 7 2c5 1 10-2 10-8 0-8-8-17-17-17z"/>' +
    '<ellipse fill="currentColor" cx="13" cy="27" rx="6" ry="8" transform="rotate(-20 13 27)"/>' +
    '<ellipse fill="currentColor" cx="24" cy="14" rx="6" ry="8.5" transform="rotate(-8 24 14)"/>' +
    '<ellipse fill="currentColor" cx="40" cy="14" rx="6" ry="8.5" transform="rotate(8 40 14)"/>' +
    '<ellipse fill="currentColor" cx="51" cy="27" rx="6" ry="8" transform="rotate(20 51 27)"/>' +
    '</symbol></svg>';
  document.body.prepend(pawDefs.firstChild);
  const PAW = '<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#sg-paw"/></svg>';

  /* 文字を1文字ずつ <span class="char"> に分ける（空白はそのまま）
     絵文字（🌜️ など）が途中で分かれないよう、見た目の1文字単位で分ける */
  const segmenter = window.Intl?.Segmenter ? new Intl.Segmenter('ja', { granularity: 'grapheme' }) : null;
  function splitChars(el) {
    const text = el.textContent;
    const list = segmenter ? [...segmenter.segment(text)].map(x => x.segment) : [...text];
    const fragment = document.createDocumentFragment();
    let i = 0;
    list.forEach(ch => {
      if (!ch.trim()) { fragment.append(ch); return; }
      const span = document.createElement('span');
      span.className = 'char';
      span.textContent = ch;
      span.style.setProperty('--i', i++);
      fragment.append(span);
    });
    el.textContent = '';
    el.append(fragment);
  }

  // 開いた直後の待ち（.is-entering）：大見出しがふんわり出始めてから、見出し・写真を順に出す
  setTimeout(() => root.classList.remove('is-entering'), 650);

  /* --- 05-1. オープニング（眠る猫 → 猫の目が開くように画面が現れる） --- */
  const loader = document.getElementById('loader');

  if (loader && FX.intro && root.classList.contains('is-intro')) {
    try { sessionStorage.setItem('sg-intro', '1'); } catch (e) { /* 保存できなくても表示は続ける */ }

    // 文字を分けて、少しずつ現れるようにする
    loader.querySelectorAll('[data-split]').forEach(el => {
      el.setAttribute('aria-label', el.textContent);
      el.style.setProperty('--base', (el.dataset.base || .8) + 's');
      splitChars(el);
    });

    // 左から右へ歩いていく肉球（左右の足を交互に）
    const paws = loader.querySelector('.loader__paws');
    const STEPS = 9;
    for (let k = 0; k < STEPS && paws; k++) {
      const wrap = document.createElement('div');
      wrap.innerHTML = PAW;
      const svg = wrap.firstChild;
      const x = 6 + k * (86 / (STEPS - 1));
      const y = 76 - k * 1.6 + (k % 2 ? -3.2 : 3.2);
      svg.style.cssText = `--x:${x}%;--y:${y}%;--r:${78 + (k % 2 ? -8 : 8)}deg;--d:${.25 + k * .27}s`;
      paws.append(svg);
    }

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      loader.classList.add('is-done');
      root.classList.remove('is-intro');   // 瞳が開き始めたら、奥のページも動き出す
      setTimeout(() => loader.remove(), 1600);
    };
    loader.addEventListener('click', finish);
    document.addEventListener('keydown', e => {
      if (['Escape', 'Enter', ' '].includes(e.key)) finish();
    });
    setTimeout(finish, 3300);
  } else {
    root.classList.remove('is-intro');
    loader?.remove();
  }

  /* --- 05-2. タイピング --------------------------------------------------
     .hero-copy の大見出しがふんわり現れてから、data-type の付いた行を順に打つ
     （data-type の数字 … 1文字あたりの速さ（ミリ秒）。大きいほどゆっくり） */
  const heroCopy = document.querySelector('.hero-copy');
  const heroTitle = heroCopy?.querySelector('.page-title');
  const heroSub = heroTitle?.querySelector('.page-title-sub');
  const typeEls = heroCopy ? [...heroCopy.querySelectorAll('[data-type]')] : [];

  if (FX.typing && heroTitle && typeEls.length && !reduceMotion) {
    const introWasShown = root.classList.contains('is-intro');
    heroCopy.classList.add('is-typing-ready');

    // 読み上げ用の元の文字＋見た目用の1文字ずつの文字、に分ける
    const prepare = el => {
      const text = el.textContent;
      const sr = document.createElement('span');
      sr.className = 'sr-only';
      sr.textContent = text;
      const target = document.createElement('span');
      target.className = 'type-target';
      target.setAttribute('aria-hidden', 'true');
      target.textContent = text;
      splitChars(target);
      el.textContent = '';
      el.append(sr, target);
      return target;
    };
    const lines = typeEls.map(el => ({ el, speed: Number(el.dataset.type) || 90, target: prepare(el) }));

    const caret = document.createElement('span');
    caret.className = 'type-caret';
    caret.setAttribute('aria-hidden', 'true');
    const idle = on => caret.classList.toggle('is-idle', on);

    // 人が打つように少しばらつかせ、単語の切れ目で一拍おく
    const typeChars = async (chars, base) => {
      idle(false);
      for (const c of chars) {
        const wordEnd = !c.nextSibling || c.nextSibling.nodeType === 3;
        c.classList.add('on');
        c.after(caret);
        await wait(base * (0.6 + Math.random() * 0.8) + (wordEnd ? base * 1.6 : 0));
      }
      idle(true);
    };

    const run = async () => {
      heroTitle.classList.add('is-shown');       // SHERRY's GARDEN がふんわり
      await wait(1500);
      if (heroSub) {
        heroSub.classList.add('is-shown');       // 黒いラベルが出てから打ち始める
        await wait(350);
      }
      for (let i = 0; i < lines.length; i++) {
        const { speed, target } = lines[i];
        target.querySelector('.char')?.before(caret);
        idle(true);
        await wait(i === 0 ? 300 : 420);
        await typeChars([...target.querySelectorAll('.char')], speed);
        await wait(380);
      }
      await wait(1500);                           // 最後に数回点滅してから消える
      caret.classList.add('is-out');
      await wait(600);
      caret.remove();
    };

    // オープニングが終わり、かつ大見出しが画面に入ったら開始
    const introDone = new Promise(resolve => {
      if (!root.classList.contains('is-intro')) return resolve();
      new MutationObserver((_, mo) => {
        if (!root.classList.contains('is-intro')) { mo.disconnect(); resolve(); }
      }).observe(root, { attributes: true, attributeFilter: ['class'] });
    });
    const inView = new Promise(resolve => {
      if (!('IntersectionObserver' in window)) return resolve();
      new IntersectionObserver((entries, io) => {
        if (entries.some(en => en.isIntersecting)) { io.disconnect(); resolve(); }
      }, { threshold: .3 }).observe(heroTitle);
    });
    Promise.all([introDone, inView])
      .then(() => wait(introWasShown ? 600 : 200))
      .then(run);
  }

  /* --- 05-3. 時間差 --------------------------------------------------------
     同じタイミングで画面に入ったもの（.fade-in）に、上から順番をつける。
     04 が .is-visible を付けた瞬間をとらえて transition-delay を設定する */
  if (FX.stagger && !reduceMotion) {
    const STEP = window.innerWidth <= 768 ? .07 : .08;
    let batch = [];
    let queued = false;
    const flush = () => {
      queued = false;
      batch.forEach((el, n) => {
        const delay = Math.min(n, 9) * STEP;
        if (!delay) return;
        el.style.transitionDelay = delay + 's';
        // 表示し終えたら外す（ホバーなどの動きが遅れないように）
        el.addEventListener('transitionend', () => { el.style.transitionDelay = ''; }, { once: true });
      });
      batch = [];
    };
    const add = el => {
      if (el.dataset.staggered) return;
      el.dataset.staggered = '1';
      batch.push(el);
      if (!queued) { queued = true; queueMicrotask(flush); }
    };
    document.querySelectorAll('.fade-in.is-visible').forEach(add);
    new MutationObserver(mutations => mutations.forEach(mu => {
      const el = mu.target;
      if (el.classList.contains('fade-in') && el.classList.contains('is-visible')) add(el);
    })).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
  }

  /* --- 05-4. ひだまりの光の粒（ふわっと昇って、マウスをそっと避ける） --- */
  const moteArea = document.querySelector('.hero-copy') || document.querySelector('.content > .title-area');

  if (FX.motes && moteArea && !reduceMotion) {
    const canvas = document.createElement('canvas');
    canvas.className = 'hero-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    moteArea.prepend(canvas);
    const ctx = canvas.getContext('2d');
    const palette = ['164,138,92', '232,178,120', '150,180,110', '240,210,150'];
    let W = 0, H = 0, parts = [], visible = true, pointer = { x: -999, y: -999 };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(46, Math.round(W * H / 8000));
      parts = Array.from({ length: count }, () => ({
        x: Math.random() * W, y: Math.random() * H,
        r: 1 + Math.random() * 2.6, vy: -(0.12 + Math.random() * 0.3),
        a: 0.25 + Math.random() * 0.4, c: Math.random() * palette.length | 0,
        ph: Math.random() * 6.28, ox: 0, oy: 0
      }));
    };
    new ResizeObserver(resize).observe(canvas);
    moteArea.addEventListener('pointermove', e => {
      const r = canvas.getBoundingClientRect();
      pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
    });
    moteArea.addEventListener('pointerleave', () => { pointer = { x: -999, y: -999 }; });
    new IntersectionObserver(entries => { visible = entries[0].isIntersecting; }).observe(canvas);

    let t = 0;
    const draw = () => {
      requestAnimationFrame(draw);
      if (!visible || document.hidden) return;   // 見えていない間は描かない
      t += 0.016;
      ctx.clearRect(0, 0, W, H);
      parts.forEach(p => {
        p.y += p.vy;
        if (p.y < -10) { p.y = H + 10; p.x = Math.random() * W; }
        const x = p.x + Math.sin(t * 0.7 + p.ph) * 14;
        const dx = x - pointer.x, dy = p.y - pointer.y, d = Math.hypot(dx, dy);
        const push = d < 100 ? (100 - d) / 100 : 0;
        p.ox += ((d ? dx / d : 0) * push * 36 - p.ox) * 0.08;
        p.oy += ((d ? dy / d : 0) * push * 36 - p.oy) * 0.08;
        const edge = Math.max(0, Math.min(1, p.y / 40, (H - p.y) / 40));  // 上下の端ほど薄く
        const twinkle = 0.75 + Math.sin(t * 2 + p.ph) * 0.25;             // ゆっくり瞬く
        const px = x + p.ox, py = p.y + p.oy;
        const g = ctx.createRadialGradient(px, py, 0, px, py, p.r * 3);
        g.addColorStop(0, `rgba(${palette[p.c]},${p.a * twinkle * edge})`);
        g.addColorStop(1, `rgba(${palette[p.c]},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, p.r * 3, 0, Math.PI * 2);
        ctx.fill();
      });
    };
    draw();
  }

  /* --- 05-5. 肉球の読み進みバー（ページのどこまで読んだか） --------------- */
  if (FX.progress) {
    const progress = document.createElement('div');
    progress.className = 'read-progress';
    progress.setAttribute('aria-hidden', 'true');
    progress.innerHTML = `<div class="read-progress__bar"></div><div class="read-progress__paw">${PAW}</div>`;
    document.body.append(progress);
    const bar = progress.firstChild;
    const paw = progress.lastChild;
    let stopTimer = null;
    const updateProgress = () => {
      const max = root.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      bar.style.transform = `scaleX(${ratio})`;
      paw.style.transform = `translateX(${ratio * (root.clientWidth - 14)}px)`;
      // スクロールしている間だけ肉球を見せる
      progress.classList.add('is-moving');
      clearTimeout(stopTimer);
      stopTimer = setTimeout(() => progress.classList.remove('is-moving'), 900);
    };
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress);
  }

  /* --- 05-6. クリック／タップした場所に肉球スタンプ（写真ビューアの中は除く） --- */
  if (FX.pawStamp && !reduceMotion) {
    document.addEventListener('click', e => {
      if (e.target.closest?.('.lightbox, .loader')) return;
      if (!e.clientX && !e.clientY) return;   // キーボードでのクリックは除く
      const stamp = document.createElement('span');
      stamp.className = 'paw-stamp';
      stamp.innerHTML = PAW;
      stamp.style.transform = `translate(${e.clientX}px, ${e.clientY}px) rotate(${(Math.random() * 50 - 25).toFixed(1)}deg)`;
      stamp.addEventListener('animationend', () => stamp.remove(), { once: true });
      document.body.append(stamp);
    });
  }

  /* --- 他のスクリプトから使う機能 ------------------------------------- */
  window.Site = { setScrollLock, observeFadeIn };
})();
