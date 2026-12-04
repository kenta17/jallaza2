/* ============================================================
   PASION GOURMET – script.js
   Navbar · Carrito · Animaciones · Admin · Horario · Formulario
   ============================================================ */

'use strict';

/* ── Utilidades ─────────────────────────────────────────────── */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

/* ══════════════════════════════════════════════════════════════
   NAVBAR: scroll + toggle móvil + link activo
══════════════════════════════════════════════════════════════ */
(function initNavbar() {
  const navbar   = $('#navbar');
  const toggle   = $('#navToggle');
  const menu     = $('#navMenu');
  const navLinks = $$('.nav-link');

  // Scroll: sombra + highlight de sección activa
  function onScroll() {
    navbar.classList.toggle('scrolled', window.scrollY > 40);

    // Resaltar enlace de sección visible
    let current = '';
    $$('section[id], div[id]').forEach(sec => {
      const top = sec.getBoundingClientRect().top;
      if (top <= 100) current = sec.id;
    });
    navLinks.forEach(link => {
      const href = link.getAttribute('href').replace('#', '');
      link.classList.toggle('active', href === current);
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Menú móvil
  toggle.addEventListener('click', () => {
    const open = menu.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open);
  });

  // Cerrar menú al hacer click en enlace
  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      menu.classList.remove('open');
      toggle.setAttribute('aria-expanded', false);
    });
  });

  // Cerrar al hacer click fuera
  document.addEventListener('click', e => {
    if (!navbar.contains(e.target)) {
      menu.classList.remove('open');
      toggle.setAttribute('aria-expanded', false);
    }
  });
})();

/* ══════════════════════════════════════════════════════════════
   BOTÓN VOLVER ARRIBA
══════════════════════════════════════════════════════════════ */
(function initBackTop() {
  const btn = $('#backTop');
  window.addEventListener('scroll', () => {
    btn.classList.toggle('visible', window.scrollY > 400);
  }, { passive: true });
  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
})();

/* ══════════════════════════════════════════════════════════════
   ANIMACIONES DE ENTRADA (IntersectionObserver)
══════════════════════════════════════════════════════════════ */
(function initAnimations() {
  if (!('IntersectionObserver' in window)) {
    $$('[data-anim]').forEach(el => el.classList.add('visible'));
    return;
  }
  const obs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  $$('[data-anim]').forEach(el => obs.observe(el));
})();

/* ══════════════════════════════════════════════════════════════
   HORARIO DE ATENCIÓN
══════════════════════════════════════════════════════════════ */
(function initHorario() {
  const statusEl = $('#hoursStatus');
  if (!statusEl) return;

  const now  = new Date();
  const day  = now.getDay();   // 0=Dom, 1=Lun…6=Sab
  const hour = now.getHours();
  const min  = now.getMinutes();
  const time = hour + min / 60;

  const isWeekday = day >= 1 && day <= 5;
  const isOpen    = isWeekday && time >= 9 && time < 19;

  statusEl.textContent = isOpen ? '🟢 Abierto ahora' : '🔴 Cerrado ahora';
  statusEl.classList.add(isOpen ? 'hours-open' : 'hours-closed-status');
})();

/* ══════════════════════════════════════════════════════════════
   CARRITO DE COMPRAS
══════════════════════════════════════════════════════════════ */
const Cart = (() => {
  let items = [];

  const overlay    = $('#cartOverlay');
  const drawer     = $('#cartDrawer');
  const closeBtn   = $('#cartCloseBtn');
  const cartNavBtn = $('#cartNavBtn');
  const countBadge = $('#cartNavCount');
  const itemsEl    = $('#cartItems');
  const emptyEl    = $('#cartEmpty');
  const footerEl   = $('#cartFooter');
  const totalEl    = $('#cartTotalPrice');

  function open() {
    drawer.classList.add('open');
    overlay.classList.add('active');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function close() {
    drawer.classList.remove('open');
    overlay.classList.remove('active');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function getTotalCount() {
    return items.reduce((s, i) => s + i.qty, 0);
  }

  function getTotalPrice() {
    return items.reduce((s, i) => s + i.price * i.qty, 0);
  }

  function render() {
    // Limpiar items (excepto el mensaje vacío)
    $$('.cart-item', itemsEl).forEach(el => el.remove());

    const count = getTotalCount();
    const total = getTotalPrice();

    countBadge.textContent = count;
    emptyEl.style.display  = count === 0 ? '' : 'none';
    footerEl.style.display = count === 0 ? 'none' : '';

    if (total > 0) {
      totalEl.textContent = `Bs ${total}`;
      const qrTotal = $('#qrTotalAmount');
      const qrInst  = $('#qrInstTotal');
      const s2Total = $('#step2Total');
      if (qrTotal) qrTotal.textContent = `Bs ${total}`;
      if (qrInst)  qrInst.textContent  = `Bs ${total}`;
      if (s2Total) s2Total.textContent  = `Bs ${total}`;
    }

    items.forEach(item => {
      const div = document.createElement('div');
      div.className = 'cart-item';
      div.dataset.id = item.id;
      div.innerHTML = `
        <span class="cart-item-emoji">${item.emoji}</span>
        <div class="cart-item-info">
          <div class="cart-item-name">${item.name}</div>
          <div class="cart-item-price">Bs ${item.price} c/u</div>
        </div>
        <div class="cart-item-qty">
          <button class="cart-qty-btn" data-action="dec" aria-label="Restar">−</button>
          <span class="cart-qty-num">${item.qty}</span>
          <button class="cart-qty-btn" data-action="inc" aria-label="Sumar">+</button>
        </div>`;
      itemsEl.appendChild(div);
    });
  }

  function add(name, price, emoji) {
    const id = name;
    const existing = items.find(i => i.id === id);
    if (existing) {
      existing.qty++;
    } else {
      items.push({ id, name, price: parseFloat(price), emoji, qty: 1 });
    }
    render();

    // Animación del botón del carrito
    countBadge.classList.remove('bump');
    void countBadge.offsetWidth;
    countBadge.classList.add('bump');
  }

  function changeQty(id, delta) {
    const item = items.find(i => i.id === id);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) items = items.filter(i => i.id !== id);
    render();
  }

  function getSummary() {
    return items.map(i => `${i.emoji} ${i.name} x${i.qty} = Bs ${i.price * i.qty}`).join('\n');
  }

  function getTotal() {
    return getTotalPrice();
  }

  function isEmpty() {
    return items.length === 0;
  }

  // Eventos
  cartNavBtn.addEventListener('click', open);
  closeBtn.addEventListener('click', close);
  overlay.addEventListener('click', close);

  // Delegación para +/- en items
  itemsEl.addEventListener('click', e => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const itemEl = btn.closest('.cart-item');
    if (!itemEl) return;
    const id = itemEl.dataset.id;
    const delta = btn.dataset.action === 'inc' ? 1 : -1;
    changeQty(id, delta);
  });

  // Botón WhatsApp en footer del carrito
  const waBtn = $('#cartWhatsappBtn');
  if (waBtn) {
    waBtn.addEventListener('click', e => {
      e.preventDefault();
      if (isEmpty()) return;
      const msg = encodeURIComponent(`🛒 *Pedido PASION GOURMET*\n\n${getSummary()}\n\n💰 *Total: Bs ${getTotal()}*\n\n¡Hola! Quisiera hacer este pedido 🍰`);
      window.open(`https://wa.me/59175821353?text=${msg}`, '_blank');
    });
  }

  // Botón Pagar con QR
  const qrBtn = $('#cartPayQrBtn');
  if (qrBtn) {
    qrBtn.addEventListener('click', () => {
      if (isEmpty()) return;
      close();
      openQRModal();
    });
  }

  render();

  return { add, getSummary, getTotal, isEmpty };
})();

/* ── Botones "Agregar al carrito" ───────────────────────────── */
document.addEventListener('click', e => {
  const btn = e.target.closest('.btn-add-cart');
  if (!btn) return;
  const { name, price, emoji } = btn.dataset;
  Cart.add(name, price, emoji);

  // Feedback visual en el botón
  const orig = btn.textContent;
  btn.textContent = '✅ Agregado';
  btn.disabled = true;
  setTimeout(() => {
    btn.textContent = orig;
    btn.disabled = false;
  }, 1200);
});

/* ── Animación bump del badge ───────────────────────────────── */
const bumpStyle = document.createElement('style');
bumpStyle.textContent = `
  .cart-nav-count.bump {
    animation: bumpAnim .35s ease;
  }
  @keyframes bumpAnim {
    0%   { transform: scale(1); }
    50%  { transform: scale(1.5); }
    100% { transform: scale(1); }
  }
`;
document.head.appendChild(bumpStyle);

/* ══════════════════════════════════════════════════════════════
   MODAL QR PAGO
══════════════════════════════════════════════════════════════ */
function openQRModal() {
  const overlay = $('#qrModalOverlay');
  const step1   = $('#qrStep1');
  const step2   = $('#qrStep2');
  const step3   = $('#qrStep3');
  if (!overlay) return;

  // Mostrar step 1
  step1.style.display = '';
  step2.style.display = 'none';
  step3.style.display = 'none';

  // Cargar QR guardado
  loadQRImage();

  // Resumen del pedido
  const resumen = $('#qrPedidoResumen');
  if (resumen) resumen.textContent = Cart.getSummary();

  overlay.classList.add('active');
  overlay.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function closeQRModal() {
  const overlay = $('#qrModalOverlay');
  if (!overlay) return;
  overlay.classList.remove('active');
  overlay.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

function loadQRImage() {
  const qrData     = localStorage.getItem('pg_qr_image');
  const imgWrap    = $('#qrImageWrap');
  const imgDisplay = $('#qrImageDisplay');
  const placeholder = $('#qrPlaceholder');
  if (!imgWrap) return;

  if (qrData) {
    imgDisplay.src = qrData;
    imgWrap.style.display = '';
    placeholder.style.display = 'none';
  } else {
    imgWrap.style.display = 'none';
    placeholder.style.display = '';
  }
}

(function initQRModal() {
  const overlay = $('#qrModalOverlay');
  if (!overlay) return;

  const closeBtn     = $('#qrModalClose');
  const step1NextBtn = $('#qrStep1Next');
  const step1Cancel  = $('#qrStep1Cancel');
  const step2BackBtn = $('#qrStep2Back');
  const step3CloseBtn = $('#qrStep3Close');
  const goAdminBtn   = $('#goToAdminFromQr');

  closeBtn?.addEventListener('click', closeQRModal);
  overlay.addEventListener('click', e => { if (e.target === overlay) closeQRModal(); });
  step1Cancel?.addEventListener('click', closeQRModal);
  step3CloseBtn?.addEventListener('click', closeQRModal);

  step1NextBtn?.addEventListener('click', () => {
    $('#qrStep1').style.display = 'none';
    $('#qrStep2').style.display = '';
  });

  step2BackBtn?.addEventListener('click', () => {
    $('#qrStep2').style.display = 'none';
    $('#qrStep1').style.display = '';
  });

  goAdminBtn?.addEventListener('click', () => {
    closeQRModal();
    openAdminModal();
  });

  // Upload comprobante
  const fileArea     = $('#fileUploadArea');
  const fileInput    = $('#comprobanteFile');
  const placeholder  = $('#fileUploadPlaceholder');
  const preview      = $('#fileUploadPreview');
  const previewImg   = $('#comprobantePreview');
  const removeBtn    = $('#fileRemoveBtn');

  fileArea?.addEventListener('click', () => fileInput?.click());
  fileInput?.addEventListener('change', () => {
    const file = fileInput.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
      previewImg.src = e.target.result;
      placeholder.style.display = 'none';
      preview.style.display = '';
    };
    reader.readAsDataURL(file);
  });
  removeBtn?.addEventListener('click', e => {
    e.stopPropagation();
    fileInput.value = '';
    previewImg.src = '';
    preview.style.display = 'none';
    placeholder.style.display = '';
  });

  // Formulario de envío
  const form = $('#comprobanteForm');
  form?.addEventListener('submit', e => {
    e.preventDefault();
    const nombre = $('#clienteNombre')?.value.trim();
    const wa     = $('#clienteWa')?.value.trim();
    const dir    = $('#clienteDir')?.value.trim();

    if (!nombre || !wa) {
      alert('Por favor completa tu nombre y número de WhatsApp.');
      return;
    }

    const resumen = Cart.getSummary();
    const total   = Cart.getTotal();
    const pedidoMsg = encodeURIComponent(
      `🛒 *PEDIDO PASION GOURMET*\n\n` +
      `👤 Cliente: ${nombre}\n` +
      `📱 WhatsApp: ${wa}\n` +
      (dir ? `📍 Dirección: ${dir}\n` : '') +
      `\n📋 *Pedido:*\n${resumen}\n\n` +
      `💰 *Total: Bs ${total}*\n\n` +
      `💳 Pago realizado por QR — comprobante adjunto`
    );

    window.open(`https://wa.me/59175821353?text=${pedidoMsg}`, '_blank');

    // Paso 3
    $('#qrStep2').style.display = 'none';
    $('#qrStep3').style.display = '';
    const info = $('#step3Info');
    if (info) {
      info.innerHTML = `
        <strong>👤 ${nombre}</strong><br>
        📱 ${wa}${dir ? `<br>📍 ${dir}` : ''}<br>
        💰 Total: Bs ${total}
      `;
    }
  });
})();

/* ══════════════════════════════════════════════════════════════
   PANEL DE ADMINISTRACIÓN
══════════════════════════════════════════════════════════════ */
function openAdminModal() {
  const overlay = $('#adminModalOverlay');
  if (!overlay) return;
  overlay.classList.add('active');
  overlay.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  loadAdminQR();
}

function closeAdminModal() {
  const overlay = $('#adminModalOverlay');
  if (!overlay) return;
  overlay.classList.remove('active');
  overlay.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  $('#adminPass').value = '';
  $('#adminLogin').style.display = '';
  $('#adminPanel').style.display = 'none';
  $('#adminUploadPreview').style.display = 'none';
}

function loadAdminQR() {
  const qrData   = localStorage.getItem('pg_qr_image');
  const imgWrap  = $('#adminQrImgWrap');
  const img      = $('#adminQrImg');
  const empty    = $('#adminQrEmpty');
  if (!imgWrap) return;

  if (qrData) {
    img.src = qrData;
    imgWrap.style.display = '';
    empty.style.display   = 'none';
  } else {
    imgWrap.style.display = 'none';
    empty.style.display   = '';
  }
}

(function initAdmin() {
  const secretBtn = $('#adminSecretBtn');
  const overlay   = $('#adminModalOverlay');
  const closeBtn  = $('#adminModalClose');
  const loginForm = $('#adminLoginForm');
  const passInput = $('#adminPass');

  const ADMIN_PASSWORD = 'pasion2024';

  secretBtn?.addEventListener('click', openAdminModal);
  closeBtn?.addEventListener('click', closeAdminModal);
  overlay?.addEventListener('click', e => { if (e.target === overlay) closeAdminModal(); });

  // Login
  loginForm?.addEventListener('submit', e => {
    e.preventDefault();
    if (passInput.value === ADMIN_PASSWORD) {
      $('#adminLogin').style.display = 'none';
      $('#adminPanel').style.display = '';
      loadAdminQR();
    } else {
      passInput.value = '';
      passInput.placeholder = '❌ Contraseña incorrecta';
      passInput.style.borderColor = '#d9534f';
      setTimeout(() => {
        passInput.placeholder = 'Ingresa la contraseña';
        passInput.style.borderColor = '';
      }, 2000);
    }
  });

  // Logout
  $('#adminLogout')?.addEventListener('click', closeAdminModal);

  // Botones de subir imagen
  const galleryBtn = $('#adminBtnGallery');
  const cameraBtn  = $('#adminBtnCamera');
  const fileGallery = $('#adminQrFile');
  const fileCamera  = $('#adminQrFileCamera');
  const previewWrap = $('#adminUploadPreview');
  const previewImg  = $('#adminQrNewPreview');
  const changeBtn   = $('#adminPreviewChange');

  let pendingQR = null;

  function handleFileSelect(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
      pendingQR = e.target.result;
      previewImg.src = pendingQR;
      previewWrap.style.display = '';
    };
    reader.readAsDataURL(file);
  }

  galleryBtn?.addEventListener('click', () => fileGallery?.click());
  cameraBtn?.addEventListener('click',  () => fileCamera?.click());
  fileGallery?.addEventListener('change', () => handleFileSelect(fileGallery.files[0]));
  fileCamera?.addEventListener('change',  () => handleFileSelect(fileCamera.files[0]));

  changeBtn?.addEventListener('click', () => {
    pendingQR = null;
    previewWrap.style.display = 'none';
    fileGallery.value = '';
    fileCamera.value  = '';
  });

  // Guardar QR
  $('#adminSaveQr')?.addEventListener('click', () => {
    if (!pendingQR) {
      alert('Primero selecciona una imagen del QR.');
      return;
    }
    localStorage.setItem('pg_qr_image', pendingQR);
    pendingQR = null;
    previewWrap.style.display = 'none';
    fileGallery.value = '';
    fileCamera.value  = '';
    loadAdminQR();
    alert('✅ QR guardado correctamente. Los clientes ya pueden usarlo.');
  });

  // Eliminar QR
  $('#adminDeleteQr')?.addEventListener('click', () => {
    if (!confirm('¿Seguro que quieres eliminar el QR actual?')) return;
    localStorage.removeItem('pg_qr_image');
    loadAdminQR();
  });
})();

/* ══════════════════════════════════════════════════════════════
   FORMULARIO DE CONTACTO
══════════════════════════════════════════════════════════════ */
(function initContactForm() {
  const form = $('#contactForm');
  if (!form) return;

  form.addEventListener('submit', e => {
    e.preventDefault();
    const nombre = $('#nombre')?.value.trim();
    const pedido = $('#pedido')?.value.trim();
    if (!nombre || !pedido) return;

    const msg = encodeURIComponent(`Hola PASION GOURMET! 🍰\n\nSoy ${nombre}.\n\n${pedido}`);
    window.open(`https://wa.me/59175821353?text=${msg}`, '_blank');

    form.reset();
    const btn = form.querySelector('button[type=submit]');
    const orig = btn.textContent;
    btn.textContent = '✅ ¡Enviado!';
    setTimeout(() => { btn.textContent = orig; }, 2000);
  });
})();

/* ══════════════════════════════════════════════════════════════
   SMOOTH SCROLL para anclas (#)
══════════════════════════════════════════════════════════════ */
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    if (id === '#') return;
    const target = document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    const offset = document.querySelector('.navbar')?.offsetHeight || 70;
    const top = target.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top, behavior: 'smooth' });
  });
});

/* ══════════════════════════════════════════════════════════════
   PANDAS FLOTANTES (easter egg sutil)
  Muestra un panda flotante ocasionalmente en el hero
══════════════════════════════════════════════════════════════ */
(function initPandaEasterEgg() {
  const hero = $('.hero');
  if (!hero) return;

  const pandas = ['🐼', '🐾', '🌿'];
  let count = 0;

  function spawnPanda() {
    if (count >= 3) return; // máx 3 en pantalla
    count++;
    const span = document.createElement('span');
    span.textContent = pandas[Math.floor(Math.random() * pandas.length)];
    span.style.cssText = `
      position:absolute;
      font-size:${1.5 + Math.random() * 1.5}rem;
      left:${5 + Math.random() * 85}%;
      top:${10 + Math.random() * 70}%;
      opacity:0;
      pointer-events:none;
      z-index:1;
      transition: opacity 1.2s ease, transform 3s ease;
      transform: translateY(0) rotate(${-20 + Math.random() * 40}deg);
    `;
    hero.appendChild(span);

    requestAnimationFrame(() => {
      span.style.opacity = '0.12';
      span.style.transform = `translateY(-30px) rotate(${-10 + Math.random() * 20}deg)`;
    });

    setTimeout(() => {
      span.style.opacity = '0';
      setTimeout(() => {
        span.remove();
        count--;
      }, 1200);
    }, 3000);
  }

  // Spawnear pandas cada cierto tiempo
  setInterval(spawnPanda, 4500);
  setTimeout(spawnPanda, 1000);
})();
