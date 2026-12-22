(() => {
  'use strict';

  const STATE = {
    config: null,
    products: [],
    activeCategory: 'Todos',
    searchQuery: '',
    cartKey: 'catalogo_express_cart_default',
    cart: [],
  };

  const slugifyKey = (str) =>
    String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'default';

  const createImgFallback = () => {
    const fb = document.createElement('div');
    fb.className = 'img-fallback';
    fb.textContent = 'SIN FOTO';
    return fb;
  };

  const $ = (sel) => document.querySelector(sel);

  const formatCOP = (value) => {
    const num = Math.max(0, Math.round(Number(value) || 0));
    return `$${num.toLocaleString('es-CO')} COP`;
  };

  const sanitizePhone = (raw) => String(raw || '').replace(/\D/g, '');

  const isSafeUrl = (url) => {
    if (!url || typeof url !== 'string') return false;
    try {
      const parsed = new URL(url, window.location.origin);
      return ['http:', 'https:'].includes(parsed.protocol);
    } catch {
      return false;
    }
  };

  const showToast = (msg) => {
    const toast = $('#toast');
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2200);
  };

  const openWhatsAppUrl = (url) => {
    const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    if (isMobile) {
      window.location.href = url;
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const hidePreloader = () => {
    const el = $('#preloader');
    if (el) el.classList.add('is-done');
    document.body.classList.add('hero-ready');
  };

  const getLuminance = (hex) => {
    const clean = String(hex || '').trim().replace('#', '');
    const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
    if (!/^[0-9a-fA-F]{6}$/.test(full)) return 0.5;
    const toLinear = (c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    const r = toLinear(parseInt(full.slice(0, 2), 16));
    const g = toLinear(parseInt(full.slice(2, 4), 16));
    const b = toLinear(parseInt(full.slice(4, 6), 16));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };

  const parseCSV = (text) => {
    const rows = [];
    let row = [];
    let cell = '';
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const next = text[i + 1];
      if (ch === '"' && inQuotes && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        row.push(cell.trim());
        cell = '';
      } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
        if (ch === '\r' && next === '\n') i++;
        row.push(cell.trim());
        if (row.some((c) => c !== '')) rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
    if (cell.length || row.length) {
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
    }
    if (rows.length < 2) return [];

    const headers = rows[0].map((h) => h.toLowerCase().trim());
    return rows.slice(1).map((cols, idx) => {
      const obj = {};
      headers.forEach((h, i) => (obj[h] = cols[i] ?? ''));
      const splitList = (v) =>
        String(v || '')
          .split(/[|;,]/)
          .map((s) => s.trim())
          .filter(Boolean);

      const rawDisp = String(obj.disponible ?? 'true').trim().toLowerCase();
      const isSoldOut = ['false', 'no', '0', 'falso', 'agotado'].includes(rawDisp);

      return {
        id: obj.id || `SKU-${idx + 1}`,
        nombre: obj.nombre || 'Producto sin nombre',
        categoria: obj.categoria || 'General',
        precio: Number(String(obj.precio || '0').replace(/[^\d]/g, '')) || 0,
        precio_anterior: obj.precio_anterior
          ? Number(String(obj.precio_anterior).replace(/[^\d]/g, '')) || null
          : null,
        badge: obj.badge || '',
        disponible: !isSoldOut,
        tallas: splitList(obj.tallas),
        colores: splitList(obj.colores),
        imagen: obj.imagen || '',
        descripcion: obj.descripcion || '',
      };
    });
  };

  const applyThemeAndBrand = (cfg) => {
    const t = cfg.tema || {};
    const root = document.documentElement.style;
    const allowedSkins = ['brutal-drop', 'studio-split', 'compact-grid', 'contrast-editorial'];
    const skin = allowedSkins.includes(t.skin) ? t.skin : 'brutal-drop';
    document.body.dataset.skin = skin;

    const accent = t.color_acento || '#E8FF00';
    const lum = getLuminance(accent);
    root.setProperty('--accent', accent);
    root.setProperty('--accent-ink', lum > 0.45 ? '#09090B' : '#FFFFFF');
    root.setProperty('--accent-on-dark', lum < 0.22 ? '#F4F4F5' : accent);
    root.setProperty('--accent-on-light', lum > 0.72 ? '#111111' : accent);
    root.setProperty('--accent-surface-border', lum < 0.15 ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.18)');

    if (skin === 'brutal-drop' && lum < 0.20) {
      document.body.dataset.accentMode = 'dark';
    } else {
      delete document.body.dataset.accentMode;
    }

    if (t.usar_colores_custom === true) {
      if (t.fondo_principal) root.setProperty('--bg-main', t.fondo_principal);
      if (t.fondo_tarjeta) root.setProperty('--bg-card', t.fondo_tarjeta);
      if (t.texto_principal) root.setProperty('--text-main', t.texto_principal);
      if (t.texto_secundario) root.setProperty('--text-muted', t.texto_secundario);
    }

    const m = cfg.marca || {};
    const h = cfg.hero || {};
    document.title = `${m.nombre || 'Catálogo'} — Catálogo Express`;
    $('#brand-name').textContent = m.nombre || 'CATÁLOGO';
    const preloaderBrand = $('#preloader-brand');
    if (preloaderBrand) preloaderBrand.textContent = m.nombre || 'CATÁLOGO';

    const brandCityText = `${m.nombre || ''} — ${m.ciudad || ''}`;
    const noteText = cfg.whatsapp_config?.nota_envio || '';
    $('#footer-brand').textContent = brandCityText;
    $('#footer-note').textContent = noteText;
    document.querySelectorAll('.js-footer-brand').forEach((el) => (el.textContent = brandCityText));
    document.querySelectorAll('.js-footer-note').forEach((el) => (el.textContent = noteText));

    if (m.logo) {
      const logoEl = $('#brand-logo');
      logoEl.src = m.logo;
      logoEl.alt = m.nombre || 'Logo';
      logoEl.classList.remove('hidden');
      logoEl.onerror = () => logoEl.classList.add('hidden');
    }

    $('#hero-tag').textContent = h.etiqueta || 'CATÁLOGO OFICIAL';
    $('#hero-giant-title').textContent = h.titulo_gigante || m.nombre || 'DROP';
    $('#hero-title').textContent = m.slogan || m.nombre || 'CATÁLOGO';
    $('#hero-subtitle').textContent = h.subtitulo || '';
    $('#hero-cta').textContent = h.texto_boton || 'EXPLORAR CATÁLOGO';
    $('#hero-city').textContent = m.ciudad || '';

    const editorialKicker = $('#editorial-kicker');
    if (editorialKicker) editorialKicker.textContent = `${m.nombre || 'MARCA'} // ${m.ciudad || 'COLOMBIA'}`;
    const editorialStatement = $('#editorial-statement');
    if (editorialStatement) {
      editorialStatement.textContent = h.subtitulo || m.slogan || '';
    }

    const marqueeTrack = $('#marquee-track');
    if (marqueeTrack) {
      const line = `${m.nombre || 'CATÁLOGO'} // ${h.etiqueta || 'DROP 2026'} // ${m.slogan || 'STREETWEAR'} // PEDIDO DIRECTO A WHATSAPP // `;
      marqueeTrack.innerHTML = '';
      for (let i = 0; i < 2; i++) {
        const span = document.createElement('span');
        span.textContent = line.repeat(2);
        marqueeTrack.appendChild(span);
      }
    }

    const heroImg = $('#hero-img');
    if (h.imagen_flotante) {
      heroImg.src = h.imagen_flotante;
      heroImg.onerror = () => $('#hero-stage').classList.add('hidden');
    } else {
      $('#hero-stage').classList.add('hidden');
    }

    const footerWa = $('#footer-wa-cta');
    const waFloat = $('#wa-float-btn');
    const phone = sanitizePhone(m.whatsapp);
    if (phone.length >= 10) {
      const directUrl = `https://wa.me/${phone}?text=${encodeURIComponent(
        cfg.whatsapp_config?.saludo_inicial || 'Hola, vengo desde el catálogo web y quiero consultar disponibilidad.'
      )}`;
      const waTargets = [footerWa, ...document.querySelectorAll('.js-footer-wa')].filter(Boolean);
      waTargets.forEach((el) => {
        el.href = directUrl;
        el.onclick = (e) => {
          e.preventDefault();
          openWhatsAppUrl(directUrl);
        };
      });
    }
    if (waFloat && phone.length >= 10) {
      const quickUrl = `https://wa.me/${phone}?text=${encodeURIComponent(
        `Hola, vengo desde el catálogo web de ${m.nombre || 'la tienda'} y tengo una consulta rápida.`
      )}`;
      waFloat.classList.remove('hidden');
      waFloat.onclick = () => openWhatsAppUrl(quickUrl);
    }

    const socialTargets = [$('#social-links'), ...document.querySelectorAll('.js-social-links')].filter(Boolean);
    socialTargets.forEach((socialWrap) => {
      socialWrap.innerHTML = '';
      [
        { label: 'Instagram', url: m.instagram },
        { label: 'TikTok', url: m.tiktok },
      ].forEach((s) => {
        if (s.url && isSafeUrl(s.url)) {
          const a = document.createElement('a');
          a.className = 'social-link';
          a.href = s.url;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          a.textContent = s.label;
          socialWrap.appendChild(a);
        }
      });
    });
  };

  const initHeroTilt = () => {
    const stage = $('#hero-stage');
    const img = $('#hero-img');
    if (!stage || !img || window.matchMedia('(pointer: coarse)').matches) return;
    stage.addEventListener('mousemove', (e) => {
      const r = stage.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width - 0.5) * 16;
      const y = ((e.clientY - r.top) / r.height - 0.5) * -16;
      img.style.transform = `rotateY(${x}deg) rotateX(${y}deg) scale(1.04)`;
    });
    stage.addEventListener('mouseleave', () => {
      img.style.transform = '';
    });
  };

  const initHeroScroll = () => {
    const hero = $('#hero-section');
    const wrap = $('#hero-scroll-wrap');
    const bgText = $('#hero-giant-title');
    const progressBar = $('#scroll-progress');
    let ticking = false;

    const update = () => {
      ticking = false;
      if (progressBar) {
        const docH = document.documentElement.scrollHeight - window.innerHeight;
        const pct = docH > 0 ? Math.min(1, Math.max(0, window.scrollY / docH)) : 0;
        progressBar.style.transform = `scaleX(${pct.toFixed(4)})`;
      }
      if (!hero || !wrap) return;
      const rect = hero.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) return;
      const progress = Math.min(1, Math.max(0, -rect.top / (rect.height || 1)));
      const skin = document.body.dataset.skin || 'brutal-drop';
      if (skin === 'brutal-drop' && bgText) {
        bgText.style.transform = `translateX(${(progress * -90).toFixed(1)}px)`;
      }
      if (skin === 'studio-split') {
        wrap.style.transform = `translateY(${(progress * 32).toFixed(1)}px)`;
      } else {
        const ty = progress * 44;
        const rot = progress * -8;
        const sc = 1 - progress * 0.08;
        wrap.style.transform = `translateY(${ty.toFixed(1)}px) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
      }
    };

    window.addEventListener(
      'scroll',
      () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(update);
        }
      },
      { passive: true }
    );
  };

  const closeQuickView = () => {
    const overlay = $('#quickview-overlay');
    if (!overlay) return;
    overlay.classList.add('hidden');
    overlay.setAttribute('aria-hidden', 'true');
  };

  const openQuickView = (p) => {
    const overlay = $('#quickview-overlay');
    if (!overlay) return;

    $('#qv-bg-text').textContent = p.nombre || '';
    const qvMedia = $('#quickview-modal .qv-media');
    const img = $('#qv-img');
    const prevFb = qvMedia.querySelector('.img-fallback');
    if (prevFb) prevFb.remove();

    if (p.imagen) {
      img.classList.remove('hidden');
      img.src = p.imagen;
      img.alt = p.nombre || '';
      img.onerror = () => {
        img.classList.add('hidden');
        if (!qvMedia.querySelector('.img-fallback')) qvMedia.appendChild(createImgFallback());
      };
    } else {
      img.classList.add('hidden');
      qvMedia.appendChild(createImgFallback());
    }
    $('#qv-cat').textContent = p.categoria || '';
    $('#qv-title').textContent = p.nombre || '';
    $('#qv-desc').textContent = p.descripcion || '';

    const priceRow = $('#qv-price-row');
    priceRow.innerHTML = '';
    const priceNow = document.createElement('span');
    priceNow.className = 'price-now';
    priceNow.textContent = formatCOP(p.precio);
    priceRow.appendChild(priceNow);
    if (p.precio_anterior && Number(p.precio_anterior) > Number(p.precio)) {
      const priceOld = document.createElement('span');
      priceOld.className = 'price-old';
      priceOld.textContent = formatCOP(p.precio_anterior);
      priceRow.appendChild(priceOld);
    }

    const variantsWrap = $('#qv-variants');
    variantsWrap.innerHTML = '';

    let selectedSize = Array.isArray(p.tallas) && p.tallas.length ? p.tallas[0] : '';
    if (Array.isArray(p.tallas) && p.tallas.length) {
      const group = document.createElement('div');
      group.className = 'variant-group';
      const lbl = document.createElement('span');
      lbl.className = 'variant-label';
      lbl.textContent = 'Talla:';
      const pills = document.createElement('div');
      pills.className = 'variant-pills';
      p.tallas.forEach((sz, idx) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `pill-btn ${idx === 0 ? 'selected' : ''}`;
        b.textContent = sz;
        b.addEventListener('click', () => {
          selectedSize = sz;
          pills.querySelectorAll('.pill-btn').forEach((x) => x.classList.remove('selected'));
          b.classList.add('selected');
        });
        pills.appendChild(b);
      });
      group.append(lbl, pills);
      variantsWrap.appendChild(group);
    }

    let selectedColor = Array.isArray(p.colores) && p.colores.length ? p.colores[0] : '';
    if (Array.isArray(p.colores) && p.colores.length) {
      const group = document.createElement('div');
      group.className = 'variant-group';
      const lbl = document.createElement('span');
      lbl.className = 'variant-label';
      lbl.textContent = 'Color:';
      const pills = document.createElement('div');
      pills.className = 'variant-pills';
      p.colores.forEach((col, idx) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `pill-btn ${idx === 0 ? 'selected' : ''}`;
        b.textContent = col;
        b.addEventListener('click', () => {
          selectedColor = col;
          pills.querySelectorAll('.pill-btn').forEach((x) => x.classList.remove('selected'));
          b.classList.add('selected');
        });
        pills.appendChild(b);
      });
      group.append(lbl, pills);
      variantsWrap.appendChild(group);
    }

    const addBtn = $('#qv-add-btn');
    addBtn.disabled = !p.disponible;
    addBtn.textContent = p.disponible ? 'AGREGAR AL PEDIDO' : 'AGOTADO';
    addBtn.onclick = () => {
      addToCart({
        key: `${p.id}__${selectedSize}__${selectedColor}`,
        id: p.id,
        nombre: p.nombre,
        precio: Number(p.precio) || 0,
        talla: selectedSize,
        color: selectedColor,
      });
      closeQuickView();
    };

    overlay.classList.remove('hidden');
    overlay.setAttribute('aria-hidden', 'false');
  };

  const renderCategories = () => {
    const wrap = $('#category-filters');
    wrap.innerHTML = '';
    const cats = ['Todos', ...new Set(STATE.products.map((p) => p.categoria).filter(Boolean))];
    cats.forEach((cat) => {
      const btn = document.createElement('button');
      btn.className = `filter-chip ${STATE.activeCategory === cat ? 'active' : ''}`;
      btn.textContent = cat;
      btn.addEventListener('click', () => {
        STATE.activeCategory = cat;
        renderCategories();
        renderProducts();
      });
      wrap.appendChild(btn);
    });
  };

  const observeCards = () => {
    const cards = [...document.querySelectorAll('.product-card')];
    cards.forEach((el, idx) => {
      el.style.transitionDelay = `${(idx % 3) * 80}ms`;
    });
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );
    cards.forEach((el) => observer.observe(el));
  };

  const renderProducts = () => {
    const grid = $('#products-grid');
    const status = $('#catalog-status');
    grid.innerHTML = '';

    const q = STATE.searchQuery.toLowerCase().trim();
    const filtered = STATE.products.filter((p) => {
      const matchCat = STATE.activeCategory === 'Todos' || p.categoria === STATE.activeCategory;
      const matchSearch =
        !q ||
        p.nombre.toLowerCase().includes(q) ||
        (p.descripcion || '').toLowerCase().includes(q) ||
        (p.categoria || '').toLowerCase().includes(q);
      return matchCat && matchSearch;
    });

    if (!filtered.length) {
      status.textContent = 'No encontramos productos con ese filtro.';
      status.classList.remove('hidden');
      return;
    }
    status.classList.add('hidden');

    filtered.forEach((p) => {
      const card = document.createElement('article');
      card.className = 'product-card';

      const media = document.createElement('div');
      media.className = 'card-media';
      media.addEventListener('click', () => openQuickView(p));
      if (p.imagen) {
        const img = document.createElement('img');
        img.src = p.imagen;
        img.alt = p.nombre;
        img.loading = 'lazy';
        img.onerror = () => {
          img.classList.add('hidden');
          if (!media.querySelector('.img-fallback')) media.appendChild(createImgFallback());
        };
        media.appendChild(img);
      } else {
        media.appendChild(createImgFallback());
      }

      if (p.badge || !p.disponible) {
        const badge = document.createElement('span');
        badge.className = `card-badge ${!p.disponible ? 'sold-out' : ''}`;
        badge.textContent = !p.disponible ? 'AGOTADO' : p.badge;
        media.appendChild(badge);
      }

      const body = document.createElement('div');
      body.className = 'card-body';

      const cat = document.createElement('span');
      cat.className = 'card-cat';
      cat.textContent = p.categoria || '';

      const title = document.createElement('h3');
      title.className = 'card-title';
      title.textContent = p.nombre;
      title.addEventListener('click', () => openQuickView(p));

      const priceRow = document.createElement('div');
      priceRow.className = 'price-row';
      const priceNow = document.createElement('span');
      priceNow.className = 'price-now';
      priceNow.textContent = formatCOP(p.precio);
      priceRow.appendChild(priceNow);

      if (p.precio_anterior && Number(p.precio_anterior) > Number(p.precio)) {
        const priceOld = document.createElement('span');
        priceOld.className = 'price-old';
        priceOld.textContent = formatCOP(p.precio_anterior);
        priceRow.appendChild(priceOld);
      }

      body.append(cat, title, priceRow);

      if (p.descripcion) {
        const desc = document.createElement('p');
        desc.className = 'card-desc';
        desc.textContent = p.descripcion;
        body.appendChild(desc);
      }

      let selectedSize = Array.isArray(p.tallas) && p.tallas.length ? p.tallas[0] : '';
      if (Array.isArray(p.tallas) && p.tallas.length) {
        const group = document.createElement('div');
        group.className = 'variant-group';
        const lbl = document.createElement('span');
        lbl.className = 'variant-label';
        lbl.textContent = 'Talla:';
        const pills = document.createElement('div');
        pills.className = 'variant-pills';
        p.tallas.forEach((sz, idx) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = `pill-btn ${idx === 0 ? 'selected' : ''}`;
          b.textContent = sz;
          b.addEventListener('click', () => {
            selectedSize = sz;
            pills.querySelectorAll('.pill-btn').forEach((x) => x.classList.remove('selected'));
            b.classList.add('selected');
          });
          pills.appendChild(b);
        });
        group.append(lbl, pills);
        body.appendChild(group);
      }

      let selectedColor = Array.isArray(p.colores) && p.colores.length ? p.colores[0] : '';
      if (Array.isArray(p.colores) && p.colores.length) {
        const group = document.createElement('div');
        group.className = 'variant-group';
        const lbl = document.createElement('span');
        lbl.className = 'variant-label';
        lbl.textContent = 'Color:';
        const pills = document.createElement('div');
        pills.className = 'variant-pills';
        p.colores.forEach((col, idx) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = `pill-btn ${idx === 0 ? 'selected' : ''}`;
          b.textContent = col;
          b.addEventListener('click', () => {
            selectedColor = col;
            pills.querySelectorAll('.pill-btn').forEach((x) => x.classList.remove('selected'));
            b.classList.add('selected');
          });
          pills.appendChild(b);
        });
        group.append(lbl, pills);
        body.appendChild(group);
      }

      const ctaWrap = document.createElement('div');
      ctaWrap.className = 'card-cta';
      const addBtn = document.createElement('button');
      addBtn.className = 'btn-primary btn-full';
      addBtn.disabled = !p.disponible;
      addBtn.textContent = p.disponible ? 'AGREGAR AL PEDIDO' : 'AGOTADO';
      addBtn.addEventListener('click', () => {
        addToCart({
          key: `${p.id}__${selectedSize}__${selectedColor}`,
          id: p.id,
          nombre: p.nombre,
          precio: Number(p.precio) || 0,
          talla: selectedSize,
          color: selectedColor,
        });
      });
      ctaWrap.appendChild(addBtn);
      body.appendChild(ctaWrap);

      card.append(media, body);
      grid.appendChild(card);
    });

    observeCards();
  };

  const saveCart = () => {
    localStorage.setItem(STATE.cartKey, JSON.stringify(STATE.cart));
    renderCart();
  };

  const addToCart = (item) => {
    const existing = STATE.cart.find((c) => c.key === item.key);
    if (existing) existing.qty += 1;
    else STATE.cart.push({ ...item, qty: 1 });
    saveCart();
    const cartBtn = $('#cart-open-btn');
    const cartCount = $('#cart-count');
    [cartBtn, cartCount].forEach((el) => {
      if (!el) return;
      el.classList.remove('is-popping');
      void el.offsetWidth;
      el.classList.add('is-popping');
    });
    showToast('Agregado al pedido');
  };

  const renderCart = () => {
    const totalQty = STATE.cart.reduce((sum, i) => sum + i.qty, 0);
    const totalCOP = STATE.cart.reduce((sum, i) => sum + i.precio * i.qty, 0);
    $('#cart-count').textContent = totalQty;
    $('#cart-total').textContent = formatCOP(totalCOP);

    const wrap = $('#cart-items');
    wrap.innerHTML = '';

    if (!STATE.cart.length) {
      const empty = document.createElement('p');
      empty.className = 'card-desc';
      empty.textContent = 'Tu pedido está vacío. Escoge tus productos del catálogo.';
      wrap.appendChild(empty);
      return;
    }

    STATE.cart.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = 'cart-item';

      const info = document.createElement('div');
      const title = document.createElement('div');
      title.className = 'cart-item-title';
      title.textContent = item.nombre;

      const metaParts = [];
      if (item.talla) metaParts.push(`Talla: ${item.talla}`);
      if (item.color) metaParts.push(`Color: ${item.color}`);
      metaParts.push(formatCOP(item.precio));

      const meta = document.createElement('div');
      meta.className = 'cart-item-meta';
      meta.textContent = metaParts.join(' · ');

      const qtyWrap = document.createElement('div');
      qtyWrap.className = 'qty-controls';
      const minus = document.createElement('button');
      minus.className = 'qty-btn';
      minus.textContent = '-';
      minus.addEventListener('click', () => {
        if (item.qty > 1) item.qty -= 1;
        else STATE.cart.splice(idx, 1);
        saveCart();
      });

      const count = document.createElement('span');
      count.textContent = item.qty;

      const plus = document.createElement('button');
      plus.className = 'qty-btn';
      plus.textContent = '+';
      plus.addEventListener('click', () => {
        item.qty += 1;
        saveCart();
      });

      qtyWrap.append(minus, count, plus);
      info.append(title, meta, qtyWrap);

      const subtotal = document.createElement('strong');
      subtotal.textContent = formatCOP(item.precio * item.qty);

      row.append(info, subtotal);
      wrap.appendChild(row);
    });
  };

  const toggleCart = (open) => {
    $('#cart-drawer').classList.toggle('open', open);
    $('#cart-drawer').setAttribute('aria-hidden', String(!open));
    $('#cart-overlay').classList.toggle('hidden', !open);
  };

  const checkoutWhatsApp = () => {
    if (!STATE.cart.length) return showToast('Agrega al menos 1 producto');
    const phone = sanitizePhone(STATE.config?.marca?.whatsapp);
    if (phone.length < 10) return showToast('Número de WhatsApp no configurado');

    const saludo =
      STATE.config?.whatsapp_config?.saludo_inicial ||
      'Hola, quiero confirmar disponibilidad de este pedido:';

    const lines = [saludo, ''];
    let total = 0;

    STATE.cart.forEach((item) => {
      const sub = item.precio * item.qty;
      total += sub;
      const extras = [
        item.talla ? `Talla ${item.talla}` : '',
        item.color ? `Color ${item.color}` : '',
      ].filter(Boolean).join(', ');
      lines.push(`• ${item.qty}x ${item.nombre}${extras ? ` (${extras})` : ''} — ${formatCOP(sub)}`);
    });

    lines.push('', `*Total estimado:* ${formatCOP(total)}`);
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(lines.join('\n'))}`;
    openWhatsAppUrl(url);
  };

  const loadProducts = async (cfg) => {
    const csvUrl = cfg?.datos?.sheets_csv_url?.trim();
    if (csvUrl && isSafeUrl(csvUrl)) {
      try {
        const res = await fetch(csvUrl, { cache: 'no-store' });
        if (res.ok) {
          const parsed = parseCSV(await res.text());
          if (parsed.length) return parsed;
        }
      } catch {
        // Fallback silencioso a products.json
      }
    }
    const res = await fetch('data/products.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('No se pudo cargar el inventario.');
    return res.json();
  };

  const init = async () => {
    const safetyTimer = setTimeout(hidePreloader, 1200);
    try {
      const cfgRes = await fetch('data/config.json', { cache: 'no-store' });
      STATE.config = await cfgRes.json();
      const brandSlug = slugifyKey(STATE.config?.marca?.nombre || window.location.pathname);
      STATE.cartKey = `catalogo_express_cart_${brandSlug}`;
      try {
        STATE.cart = JSON.parse(localStorage.getItem(STATE.cartKey) || '[]');
      } catch {
        STATE.cart = [];
      }
      applyThemeAndBrand(STATE.config);

      STATE.products = await loadProducts(STATE.config);
      renderCategories();
      renderProducts();
      renderCart();
      initHeroTilt();
      initHeroScroll();
    } catch {
      const status = $('#catalog-status');
      status.innerHTML = '';

      const msg = document.createElement('p');
      msg.textContent =
        'Estamos actualizando el catálogo en este momento. Escríbenos directo por WhatsApp para ver disponibilidad.';
      status.appendChild(msg);

      const phone = sanitizePhone(STATE.config?.marca?.whatsapp);
      if (phone.length >= 10) {
        const waBtn = document.createElement('a');
        waBtn.className = 'btn-primary';
        waBtn.style.marginTop = '14px';
        waBtn.href = `https://wa.me/${phone}?text=${encodeURIComponent(
          'Hola, vengo desde el catálogo web y quiero consultar disponibilidad.'
        )}`;
        waBtn.textContent = 'ESCRIBIR A WHATSAPP';
        status.appendChild(waBtn);
      }

      status.classList.remove('hidden');
    } finally {
      setTimeout(() => {
        clearTimeout(safetyTimer);
        hidePreloader();
      }, 650);
    }

    $('#search-input').addEventListener('input', (e) => {
      STATE.searchQuery = e.target.value;
      renderProducts();
    });
    $('#cart-open-btn').addEventListener('click', () => toggleCart(true));
    $('#cart-close-btn').addEventListener('click', () => toggleCart(false));
    $('#cart-overlay').addEventListener('click', () => toggleCart(false));
    $('#whatsapp-checkout-btn').addEventListener('click', checkoutWhatsApp);
    $('#cart-clear-btn').addEventListener('click', () => {
      STATE.cart = [];
      saveCart();
      showToast('Pedido vaciado');
    });

    const qvOverlay = $('#quickview-overlay');
    const qvClose = $('#qv-close-btn');
    if (qvClose) qvClose.addEventListener('click', closeQuickView);
    if (qvOverlay) {
      qvOverlay.addEventListener('click', (e) => {
        if (e.target === qvOverlay) closeQuickView();
      });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeQuickView();
        toggleCart(false);
      }
    });
  };

  document.addEventListener('DOMContentLoaded', init);
})();
