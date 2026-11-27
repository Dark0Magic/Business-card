(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const uz = document.documentElement.lang === 'uz';
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // Год в футере
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  // ===== Заголовки разделов: буквы вылетают по одной =====
  $$('.section > h2, .contact h2').forEach(h => {
    const text = h.textContent.trim();
    let i = 0;
    h.setAttribute('aria-label', text);
    h.classList.add('split');
    h.innerHTML = text.split(' ').map(w =>
      `<span class="w" aria-hidden="true">${[...w].map(c => `<span class="ch" style="--i:${i++}">${esc(c)}</span>`).join('')}</span>`
    ).join(' ');
  });

  // ===== Терминал: печать кода построчно =====
  $$('.terminal').forEach(t => {
    let delay = 0.35;
    $$('.ln', t).forEach(ln => {
      const n = Math.max(1, ln.textContent.length);
      ln.style.setProperty('--n', n);
      ln.style.setProperty('--d', delay.toFixed(2) + 's');
      delay += n * 0.028 + 0.12;
    });
  });

  // ===== Появление блоков при прокрутке =====
  const reveals = $$('.reveal');
  if (!('IntersectionObserver' in window)) {
    reveals.forEach(el => el.classList.add('visible'));
  } else {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          const el = e.target;
          el.classList.add('visible');
          io.unobserve(el);
          // после появления — быстрые переходы для наведения и наклона
          setTimeout(() => { el.style.transitionDelay = ''; el.classList.add('done'); }, 1100);
        }
      });
    }, { threshold: 0.15 });
    // при первой заставке ждём, пока она уедет
    const intro = document.documentElement.classList.contains('intro');
    setTimeout(() => {
      reveals.forEach((el, i) => {
        el.style.transitionDelay = `${(i % 3) * 0.1}s`;
        io.observe(el);
      });
    }, intro ? 1500 : 0);
    if (intro) setTimeout(() => document.documentElement.classList.remove('intro'), 2600);
  }

  // ===== Текст «Обо мне» загорается по словам при прокрутке =====
  const lit = $$('.lit');
  // ключевые слова получают «маркер», а только что прочитанные — огненное свечение
  const KEY = /^(KIME|Flutter|Flutterda|NestJS|frontend|backend|IT-специалист|IT-mutaxassisman|сайты|saytlar|приложения|ilovalar|интерфейса|serverga)$/i;
  lit.forEach(p => {
    p.innerHTML = p.textContent.trim().split(/\s+/).map(w => {
      const bare = w.replace(/[.,:;!?«»()]/g, '');
      return `<span class="lw${KEY.test(bare) ? ' kw' : ''}">${esc(w)}</span>`;
    }).join(' ');
  });
  const litWords = lit.map(p => $$('.lw', p));
  const updateLit = () => {
    lit.forEach((p, k) => {
      const r = p.getBoundingClientRect();
      const t = Math.min(1, Math.max(0, (innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.35)));
      const words = litWords[k];
      const n = Math.round(t * words.length);
      words.forEach((w, i) => {
        w.classList.toggle('on', i < n);
        w.classList.toggle('hot', i < n && i >= n - 3 && n < words.length);
      });
    });
  };

  // ===== Линия таймлайна «Как я работаю» =====
  const pw = $('.process-wrap');
  const pItems = pw ? $$('.process li', pw) : [];
  const updateProcess = () => {
    if (!pw) return;
    const r = pw.getBoundingClientRect();
    const t = Math.min(1, Math.max(0, (innerHeight * 0.7 - r.top) / r.height));
    pw.style.setProperty('--p', t.toFixed(3));
    pItems.forEach((li, i) => li.classList.toggle('lit-step', t >= (i + 0.35) / pItems.length));
  };

  // ===== Полоса прогресса, сжатие шапки, активный пункт меню =====
  const bar = document.createElement('div');
  bar.className = 'progress';
  document.body.prepend(bar);
  const nav = $('.nav');
  const navLinks = $$('.nav-links a[href^="#"]');
  const targets = navLinks.map(a => $(a.getAttribute('href'))).filter(Boolean);
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    if (nav) nav.classList.toggle('scrolled', scrollY > 40);
    let current = null;
    targets.forEach(s => { if (s.getBoundingClientRect().top < innerHeight * 0.4) current = s; });
    navLinks.forEach(a => a.classList.toggle('active', !!current && a.getAttribute('href') === '#' + current.id));
    updateLit();
    updateProcess();
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // ===== Живое время в Ташкенте =====
  $$('[data-tz-time]').forEach(el => {
    const fmt = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tashkent' });
    const tick = () => { el.textContent = fmt.format(new Date()); };
    tick();
    setInterval(tick, 10000);
  });

  // ===== Печатающиеся слова в первом экране =====
  $$('[data-words]').forEach(el => {
    const words = el.dataset.words.split('|');
    if (reduce) { el.textContent = words[0]; return; }
    let wi = 0, ci = words[0].length, del = true;
    const tick = () => {
      const w = words[wi];
      ci += del ? -1 : 1;
      el.textContent = w.slice(0, ci);
      let t = del ? 38 : 80;
      if (!del && ci === w.length) { del = true; t = 1700; }
      else if (del && ci === 0) { del = false; wi = (wi + 1) % words.length; t = 280; }
      setTimeout(tick, t);
    };
    setTimeout(tick, 2200);
  });

  // ===== Параллакс первого экрана: теги следуют за мышью, «IT» за прокруткой =====
  const hero = $('.hero');
  if (hero && !reduce) {
    if (fine) {
      addEventListener('pointermove', e => {
        hero.style.setProperty('--px', (e.clientX / innerWidth - 0.5).toFixed(3));
        hero.style.setProperty('--py', (e.clientY / innerHeight - 0.5).toFixed(3));
      }, { passive: true });
    }
    addEventListener('scroll', () => {
      if (scrollY < innerHeight * 1.5) hero.style.setProperty('--sy', Math.round(scrollY));
    }, { passive: true });
  }

  // ===== Фон: живое созвездие частиц, тянется к курсору =====
  const startParticles = () => {
    if (reduce) return;
    const c = document.createElement('canvas');
    c.className = 'bg-canvas';
    c.setAttribute('aria-hidden', 'true');
    const blobs = $('.bg-blobs');
    blobs ? blobs.after(c) : document.body.prepend(c);
    const ctx = c.getContext('2d');
    const cols = ['255,154,107', '255,207,107', '255,111,160'];
    const m = { x: -9999, y: -9999 };
    let w = 0, h = 0, pts = [], running = true;
    const LINK = 125;
    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const nw = innerWidth, nh = innerHeight;
      const regen = !pts.length || nw !== w;
      w = nw; h = nh;
      c.width = w * dpr; c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (regen) {
        const n = Math.round(Math.min(95, Math.max(32, (w * h) / 15000)));
        pts = Array.from({ length: n }, () => ({
          x: Math.random() * w, y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.4, vy: (Math.random() - 0.5) * 0.4,
          r: Math.random() * 1.6 + 0.6, c: cols[(Math.random() * 3) | 0]
        }));
      }
    };
    const frame = () => {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const dx = m.x - p.x, dy = m.y - p.y, d2 = dx * dx + dy * dy;
        if (d2 < 200 * 200) { p.vx += dx * 0.00004; p.vy += dy * 0.00004; }
        p.vx *= 0.995; p.vy *= 0.995;
        if (Math.abs(p.vx) < 0.05) p.vx += (Math.random() - 0.5) * 0.04;
        if (Math.abs(p.vy) < 0.05) p.vy += (Math.random() - 0.5) * 0.04;
        p.x += p.vx; p.y += p.vy;
        if (p.x < -20) p.x = w + 20; if (p.x > w + 20) p.x = -20;
        if (p.y < -20) p.y = h + 20; if (p.y > h + 20) p.y = -20;
        for (let j = i + 1; j < pts.length; j++) {
          const q = pts[j], ax = p.x - q.x, ay = p.y - q.y, d = ax * ax + ay * ay;
          if (d < LINK * LINK) {
            ctx.strokeStyle = `rgba(${p.c},${(1 - Math.sqrt(d) / LINK) * 0.28})`;
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
          }
        }
        if (d2 < 190 * 190) {
          ctx.strokeStyle = `rgba(${p.c},${(1 - Math.sqrt(d2) / 190) * 0.55})`;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(m.x, m.y); ctx.stroke();
        }
        ctx.fillStyle = `rgba(${p.c},.85)`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      requestAnimationFrame(frame);
    };
    resize();
    addEventListener('resize', resize);
    addEventListener('pointermove', e => { m.x = e.clientX; m.y = e.clientY; }, { passive: true });
    document.addEventListener('pointerleave', () => { m.x = m.y = -9999; });
    document.addEventListener('visibilitychange', () => {
      running = !document.hidden;
      if (running) requestAnimationFrame(frame);
    });
    requestAnimationFrame(frame);
  };
  startParticles();

  // ===== Курсор: точка + кольцо + мягкое свечение =====
  if (fine && !reduce) {
    const dot = document.createElement('div'); dot.className = 'cursor-dot';
    const ring = document.createElement('div'); ring.className = 'cursor-ring';
    const glow = document.createElement('div'); glow.className = 'cursor-glow';
    [glow, ring, dot].forEach(el => { el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el); });
    let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y, gx = x, gy = y;
    addEventListener('pointermove', e => {
      x = e.clientX; y = e.clientY;
      document.body.classList.add('has-cursor');
    }, { passive: true });
    document.addEventListener('pointerleave', () => document.body.classList.remove('has-cursor'));
    document.addEventListener('pointerover', e => {
      ring.classList.toggle('hover', !!e.target.closest('a, button, summary, .card, .work'));
    });
    addEventListener('pointerdown', () => ring.classList.add('down'));
    addEventListener('pointerup', () => ring.classList.remove('down'));
    const loop = () => {
      rx += (x - rx) * 0.2; ry += (y - ry) * 0.2;
      gx += (x - gx) * 0.08; gy += (y - gy) * 0.08;
      dot.style.transform = `translate(${x}px,${y}px)`;
      ring.style.transform = `translate(${rx}px,${ry}px)`;
      glow.style.transform = `translate(${gx}px,${gy}px)`;
      requestAnimationFrame(loop);
    };
    loop();
  }

  // ===== Подсветка карточек под курсором =====
  $$('.card, .work, .steps li, .faq details, .hero-card, .contact, .terminal, .other-services a').forEach(el => {
    el.classList.add('spot');
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  if (fine && !reduce) {
    // 3D-наклон карточек с бликом
    $$('.hero-card, .work, .terminal').forEach(el => {
      const power = el.classList.contains('hero-card') ? 14 : 8;
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `perspective(900px) rotateY(${px * power}deg) rotateX(${-py * power}deg) translateY(-4px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });

    // Магнитные кнопки
    $$('.btn, .nav-links .lang').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        b.style.transform = `translate(${dx * 0.25}px, ${dy * 0.35}px)`;
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  }

  // ===== Салют из искр по клику на главные кнопки =====
  const burst = (x, y, n = 16) => {
    if (reduce) return;
    const colors = ['#ff9a6b', '#ffcf6b', '#ff6fa0', '#fde047', '#fff'];
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span');
      s.className = 'spark';
      const a = (Math.PI * 2 * i) / n + Math.random() * 0.5;
      const dist = 50 + Math.random() * 70;
      s.style.left = x + 'px'; s.style.top = y + 'px';
      s.style.setProperty('--dx', Math.cos(a) * dist + 'px');
      s.style.setProperty('--dy', Math.sin(a) * dist + 'px');
      s.style.background = colors[i % colors.length];
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 900);
    }
  };
  $$('.btn-primary').forEach(b => b.addEventListener('click', e => burst(e.clientX, e.clientY)));

  // ===== Пасхалка: код Konami или 5 кликов по аватару =====
  const egg = () => {
    if (document.querySelector('.matrix')) return;
    const c = document.createElement('canvas');
    c.className = 'matrix';
    c.setAttribute('aria-hidden', 'true');
    document.body.appendChild(c);
    const ctx = c.getContext('2d');
    c.width = innerWidth; c.height = innerHeight;
    const fs = 16, cols = Math.ceil(c.width / fs);
    const drops = Array.from({ length: cols }, () => Math.random() * -40);
    const chars = '01<>{}[]/=;ПСITFlutterNestJS'.split('');
    const palette = ['#ff9a6b', '#ffcf6b', '#ff6fa0'];
    const t0 = performance.now();
    const draw = now => {
      ctx.fillStyle = 'rgba(12,9,8,.14)';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.font = `600 ${fs}px "JetBrains Mono", monospace`;
      drops.forEach((d, i) => {
        ctx.fillStyle = palette[i % 3];
        ctx.fillText(chars[(Math.random() * chars.length) | 0], i * fs, d * fs);
        drops[i] = d * fs > c.height && Math.random() > 0.97 ? 0 : d + 1;
      });
      if (now - t0 < 6500) requestAnimationFrame(draw);
      else { c.classList.add('out'); setTimeout(() => c.remove(), 700); }
    };
    requestAnimationFrame(draw);
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    toast.textContent = uz
      ? '🎉 Siz yashirin sirni topdingiz! Bunday diqqatli boʻlsangiz, Telegramga yozing 😉'
      : '🎉 Вы нашли пасхалку! Раз вы такой внимательный, напишите мне в Telegram 😉';
    document.body.appendChild(toast);
    setTimeout(() => toast.classList.add('out'), 5800);
    setTimeout(() => toast.remove(), 6500);
  };
  const konami = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let kp = 0;
  addEventListener('keydown', e => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    kp = k === konami[kp] ? kp + 1 : (k === konami[0] ? 1 : 0);
    if (kp === konami.length) { kp = 0; egg(); }
  });
  const avatar = $('.avatar');
  if (avatar) {
    let clicks = 0, timer;
    avatar.addEventListener('click', e => {
      burst(e.clientX, e.clientY, 10);
      clicks++;
      clearTimeout(timer);
      timer = setTimeout(() => { clicks = 0; }, 1500);
      if (clicks >= 5) { clicks = 0; egg(); }
    });
  }

  // Привет разработчикам, заглянувшим в консоль
  console.log(
    '%c IT на заказ %c Пан Станислав → t.me/iTProg_Stanislav \n%c Psst… попробуйте ↑ ↑ ↓ ↓ ← → ← → B A',
    'background:linear-gradient(90deg,#ff6a3d,#ffb43b);color:#fff;padding:6px 10px;border-radius:6px 0 0 6px;font-weight:700',
    'background:#2a1610;color:#ffe2cc;padding:6px 10px;border-radius:0 6px 6px 0',
    'color:#a8998f;padding-top:8px'
  );
})();
