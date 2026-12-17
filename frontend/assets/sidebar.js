/**
 * sidebar.js — MultiStore
 * Sidebar compartido. Agregar en cada HTML antes de </body>:
 *   <script src="/assets/sidebar.js"></script>
 * Y en el <body> reemplazar todo el <aside>...</aside> con:
 *   <aside class="sidebar" id="sidebar"></aside>
 */

(function () {
  const pagina = window.location.pathname.split('/').pop() || 'dashboard.html';

  const links = [
    {
      label: '',
      items: [
        { href: '/dashboard.html', texto: 'Inicio', solo: false, badge: null, svg: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>' }
      ]
    },
    {
      label: 'Compras',
      items: [
        { href: '/crear-pedidos.html', texto: 'Nuevo pedido', solo: false, badge: null, svg: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>' },
        { href: '/pedidos.html', texto: 'Detalle de pedido', solo: false, badge: { id: 'badge-pedidos', cls: '' }, svg: '<path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/>' },
        { href: '/trazabilidad.html', texto: 'Trazabilidad', solo: false, badge: null, svg: '<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><polyline points="8 11 10 13 14 9"/>' },
        { href: '/listado-pedidos.html', texto: 'Administrar pedidos', solo: true, badge: null, svg: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>' },
        { href: '/tracking.html', texto: 'Envíos y casillero', solo: false, badge: null, svg: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>' }
      ]
    },
    {
      label: 'Ventas',
      items: [
        { href: '/cotizaciones.html', texto: 'Cotizaciones', solo: false, badge: null, svg: '<path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="13" y2="17"/>' },
        { href: '/asignar-precios.html', texto: 'Precios de venta', solo: false, badge: null, svg: '<line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/>' },
        { href: '/clientes.html', texto: 'Clientes', solo: false, badge: null, svg: '<path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/>' },
        { href: '/pagos.html', texto: 'Cobros a clientes', solo: true, badge: null, svg: '<rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/>' }
      ]
    },
    {
      label: 'Administración',
      items: [
        { href: '/asignar-vendedor.html', texto: 'Asignar vendedores', solo: true, badge: null, svg: '<path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/>' },
        { href: '/catalogo.html', texto: 'Catálogo de artículos', solo: false, badge: null, svg: '<path d="M20 7H4a2 2 0 00-2 2v10a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2z"/><path d="M16 3H8a2 2 0 00-2 2v2h12V5a2 2 0 00-2-2z"/>' },
        { href: '/finanzas.html', texto: 'Finanzas', solo: true, badge: null, svg: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 6-6"/>' },
        { href: '/cuentas.html', texto: 'Cuentas bancarias', solo: true, badge: null, svg: '<rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/><line x1="8" y1="15" x2="12" y2="15"/>' },
        { href: '/usuarios.html', texto: 'Usuarios y permisos', solo: true, badge: null, svg: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><circle cx="12" cy="10" r="2.5"/><path d="M8.5 15.5a4 4 0 017 0"/>' }
      ]
    }
  ];

  // Permisos del perfil: módulo = nombre de la página. 'no' | 'ver' | 'editar'.
  // Las páginas marcadas "solo" son del administrador, menos Finanzas y Usuarios, que se pueden dar por perfil.
  const POR_PERFIL = ['finanzas', 'usuarios', 'cuentas'];
  const modDe = href => href.replace(/^\//, '').replace(/\.html$/, '');
  function puedeVer(item, u) {
    if (u.esAdmin) return true;
    const m = modDe(item.href), n = (u.permisos || {})[m];
    if (item.solo) return POR_PERFIL.includes(m) && (n === 'ver' || n === 'editar');
    return n !== 'no';
  }
  // Para las páginas: MS_PERMISO('finanzas') → 'editar' | 'ver' | 'no'
  window.MS_PERMISO = function (m) {
    const u = JSON.parse(localStorage.getItem('ms_usuario') || 'null') || {};
    if (u.esAdmin) return 'editar';
    return (u.permisos || {})[m] || (POR_PERFIL.includes(m) ? 'no' : 'editar');
  };

  function buildSidebar() {
    const usuario = JSON.parse(localStorage.getItem('ms_usuario') || 'null');
    if (!usuario) return;
    const esAdmin = !!usuario.esAdmin;

    const ini = (usuario.nombres[0] + (usuario.apellidos ? usuario.apellidos[0] : '')).toUpperCase();

    // Nav HTML
    let navHtml = '';
    links.forEach(grupo => {
      if (grupo.soloGrupo && !esAdmin) return;
      const visibles = grupo.items.filter(it => puedeVer(it, usuario));
      if (!visibles.length) return;
      if (grupo.label) navHtml += `<div class="nav-label${grupo.soloGrupo ? ' solo-admin' : ''}">${grupo.label}</div>`;
      grupo.items.forEach(item => {
        if (!puedeVer(item, usuario)) return;
        const activo = pagina === item.href.replace('/', '') ? ' active' : '';
        const badgeHtml = item.badge
          ? `<span class="nav-badge ${item.badge.cls}" id="${item.badge.id}">0</span>`
          : '';
        navHtml += `
         <a class="nav-item${activo}" href="${item.href}">
            <svg fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">${item.svg}</svg>
            ${item.texto}
            ${badgeHtml}
          </a>`;
      });
    });

    const aside = document.getElementById('sidebar');
    if (!aside) return;

    aside.innerHTML = `
      <div class="sidebar-logo">
        <img src="/assets/Recurso 3.png" alt="Logo" onerror="this.style.display='none'">
        <div class="sidebar-logo-text">Multi<span>Store</span></div>
        <button class="sb-pin" id="sb-pin" onclick="fijarMenu()" title="Dejar el menú fijo"><svg class="ico" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.14em;flex-shrink:0"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg></button>
        <button class="sb-close" onclick="cerrarMenu()" title="Cerrar menú"><svg class="ico" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-0.14em;flex-shrink:0"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>
      </div>
      <div class="sidebar-user" onclick="abrirMiPerfil()" title="Mi perfil" style="cursor:pointer">
        <div class="avatar" id="avatar" style="overflow:hidden">${usuario.foto ? `<img src="${usuario.foto}" alt="" style="width:100%;height:100%;object-fit:cover">` : ini}</div>
        <div>
          <div class="user-info-name" id="user-name">${usuario.nombres} ${usuario.apellidos || ''}</div>
          <div class="user-info-rol"  id="user-rol">${usuario.perfil || (esAdmin ? 'Administrador' : 'Vendedor')}</div>
        </div>
      </div>
      <nav class="nav">${navHtml}</nav>
      <div class="sidebar-bottom">
        <button class="btn-salir" onclick="cerrarSesion()">
          <svg fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24" width="16" height="16">
            <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/>
          </svg>
          Cerrar sesión
        </button>
      </div>`;
  }

  // ── Menú hamburguesa: el botón se ve siempre arriba; el menú se abre encima.
  //    En pantallas grandes se puede dejar fijo con (se recuerda).
  if (!document.getElementById('sb-estilos')) {
    const st = document.createElement('style');
    st.id = 'sb-estilos';
    st.textContent = `
      .btn-menu { display:flex !important; align-items:center; justify-content:center; width:38px; height:38px; border-radius:8px !important; flex-shrink:0; }
      .btn-menu:hover { background:#13181f !important; }
      .btn-menu svg { width:22px !important; height:22px !important; }
      .sidebar { position:fixed !important; top:0; left:0; bottom:0; transform:translateX(-100%); transition:transform .25s ease, box-shadow .25s; z-index:250 !important; }
      .sidebar.open { transform:translateX(0); box-shadow:6px 0 30px rgba(0,0,0,.6); }
      .overlay { z-index:240 !important; }
      .sidebar-logo { position:relative; }
      .sb-pin, .sb-close { margin-left:auto; background:none; border:1px solid transparent; color:#6b7280; border-radius:6px; width:28px; height:28px; cursor:pointer; font-size:13px; }
      .sb-close { margin-left:4px; }
      .sb-pin:hover, .sb-close:hover { border-color:#1e2530; color:#e2e8f0; background:#13181f; }
      @media (min-width:901px) {
        body.sb-fijo .sidebar { position:relative !important; transform:none; box-shadow:none; }
        body.sb-fijo .sb-pin { color:#60a5fa; border-color:#1e3a5f; background:#0c1a30; }
        body.sb-fijo .sb-close { display:none; }
        body.sb-fijo .overlay { display:none !important; }
      }
      @media (max-width:900px) { .sb-pin { display:none; } }`;
    document.head.appendChild(st);
  }
  function leerFijo() { try { return localStorage.getItem('ms_menu_fijo') === '1'; } catch (e) { return false; } }
  function esGrande() { return window.matchMedia('(min-width:901px)').matches; }
  if (leerFijo()) document.body.classList.add('sb-fijo');

  // Funciones globales que usan los HTMLs
  window.cerrarMenu   = function () {
    document.getElementById('sidebar').classList.remove('open');
    const ov = document.getElementById('overlay');
    if (ov) ov.classList.remove('active');
  };
  window.abrirMenu    = function () {
    const sb = document.getElementById('sidebar');
    if (esGrande() && document.body.classList.contains('sb-fijo')) {   // fijo: el lo oculta
      window.fijarMenu(); return;
    }
    if (sb.classList.contains('open')) { window.cerrarMenu(); return; }
    sb.classList.add('open');
    const ov = document.getElementById('overlay');
    if (ov) ov.classList.add('active');
  };
  window.fijarMenu = function () {
    const fijo = !document.body.classList.contains('sb-fijo');
    document.body.classList.toggle('sb-fijo', fijo);
    try { localStorage.setItem('ms_menu_fijo', fijo ? '1' : '0'); } catch (e) {}
    window.cerrarMenu();
  };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') window.cerrarMenu(); });
  window.cerrarSesion = function () {
    localStorage.removeItem('ms_usuario');
    window.location.href = '/login.html';
  };

  // Página sin permiso → al inicio
  function revisarPagina(u) {
    const item = links.flatMap(g => g.items).find(it => modDe(it.href) === modDe('/' + pagina));
    if (item && !puedeVer(item, u) && modDe(item.href) !== 'dashboard') location.href = '/dashboard.html';
  }
  // Trae el perfil actualizado (permisos, foto, metas) sin volver a iniciar sesión
  function refrescar() {
    const u = JSON.parse(localStorage.getItem('ms_usuario') || 'null');
    if (!u || !u.token) return;
    fetch('/api/usuarios/yo').then(r => r.ok ? r.json() : null).then(j => {
      if (!j || !j.ok || !j.data || !j.data.IdVendedor) return;
      const d = j.data, antes = JSON.stringify([u.esAdmin, u.permisos, u.foto, u.perfil]);
      Object.assign(u, { esAdmin: !!d.esAdmin, permisos: d.permisos || {}, foto: d.Foto || null, perfil: d.Perfil || null, meta: { ventas: d.MetaVentas, articulos: d.MetaArticulos, ventasMes: d.VentasMes, articulosMes: d.ArticulosMes } });
      localStorage.setItem('ms_usuario', JSON.stringify(u));
      if (antes !== JSON.stringify([u.esAdmin, u.permisos, u.foto, u.perfil])) { buildSidebar(); revisarPagina(u); window.dispatchEvent(new Event('ms-permisos')); }
    }).catch(() => {});
  }

  // ── Mi perfil: foto, contraseña y avance de la meta del mes ──
  function reducirFoto(file) {
    return new Promise((ok, no) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => { const n = 200, c = document.createElement('canvas'), k = Math.max(n / img.width, n / img.height);
        c.width = n; c.height = n; const w = img.width * k, h = img.height * k; c.getContext('2d').drawImage(img, (n - w) / 2, (n - h) / 2, w, h);
        URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.82)); };
      img.onerror = () => no(new Error('No pude leer esa imagen'));
      img.src = url;
    });
  }
  window.MS_REDUCIR_FOTO = reducirFoto;
  window.abrirMiPerfil = function () {
    const u = JSON.parse(localStorage.getItem('ms_usuario') || 'null'); if (!u) return;
    let m = document.getElementById('mi-perfil'); if (m) m.remove();
    const L = v => 'L ' + Number(v || 0).toLocaleString('es-HN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const mt = u.meta || {}, barra = (v, t) => t ? `<div style="height:6px;background:#1e2530;border-radius:4px;margin-top:6px;overflow:hidden"><div style="height:100%;width:${Math.min(100, v / t * 100)}%;background:${v >= t ? '#22c55e' : '#3b82f6'}"></div></div>` : '';
    m = document.createElement('div'); m.id = 'mi-perfil';
    m.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:400;display:flex;align-items:center;justify-content:center;padding:16px';
    const ini = (u.nombres[0] + (u.apellidos ? u.apellidos[0] : '')).toUpperCase();
    const inp = 'width:100%;background:#13181f;border:1px solid #1e2530;border-radius:7px;padding:9px 12px;color:#e2e8f0;font-size:13px;outline:none;margin-top:4px';
    m.innerHTML = `<div style="background:#0d1017;border:1px solid #1e2530;border-radius:12px;width:380px;max-width:100%;padding:20px;color:#e2e8f0;font-family:'Segoe UI',sans-serif">
      <div style="display:flex;gap:14px;align-items:center;margin-bottom:16px">
        <label style="cursor:pointer;position:relative" title="Cambiar foto"><div id="mp-foto" style="width:64px;height:64px;border-radius:50%;overflow:hidden;background:linear-gradient(135deg,#1d4ed8,#7c3aed);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:20px">${u.foto ? `<img src="${u.foto}" style="width:100%;height:100%;object-fit:cover">` : ini}</div>
          <input type="file" accept="image/*" id="mp-archivo" hidden><span style="position:absolute;bottom:-2px;right:-2px;background:#1e2530;border-radius:50%;width:22px;height:22px;display:flex;align-items:center;justify-content:center"><svg width="12" height="12" fill="none" stroke="#e2e8f0" stroke-width="2" viewBox="0 0 24 24"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg></span></label>
        <div><div style="font-weight:700;font-size:15px;color:#fff">${u.nombres} ${u.apellidos || ''}</div><div style="font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:1px">${u.perfil || (u.esAdmin ? 'Administrador' : 'Vendedor')}</div></div>
      </div>
      ${mt.ventas || mt.articulos ? `<div style="background:#13181f;border-radius:8px;padding:12px;margin-bottom:14px;font-size:12.5px"><div style="font-size:10px;color:#6b7280;text-transform:uppercase;letter-spacing:1px;margin-bottom:6px">Meta de este mes</div>
        ${mt.ventas ? `<div style="margin-bottom:8px">Ventas: <b>${L(mt.ventasMes)}</b> de ${L(mt.ventas)}${barra(mt.ventasMes, mt.ventas)}</div>` : ''}
        ${mt.articulos ? `<div>Artículos: <b>${mt.articulosMes || 0}</b> de ${mt.articulos}${barra(mt.articulosMes || 0, mt.articulos)}</div>` : ''}</div>` : ''}
      <div style="font-size:10px;color:#6b7280;text-transform:uppercase;letter-spacing:1px">Cambiar contraseña</div>
      <input type="password" id="mp-actual" placeholder="Contraseña actual" style="${inp}">
      <input type="password" id="mp-nueva" placeholder="Contraseña nueva" style="${inp}">
      <div id="mp-msg" style="font-size:12px;min-height:18px;margin-top:8px"></div>
      <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:6px">
        <button id="mp-cerrar" style="background:none;border:1px solid #1e2530;color:#e2e8f0;border-radius:7px;padding:8px 14px;cursor:pointer">Cerrar</button>
        <button id="mp-guardar" style="background:#2563eb;border:none;color:#fff;border-radius:7px;padding:8px 14px;cursor:pointer;font-weight:600">Guardar</button>
      </div></div>`;
    document.body.appendChild(m);
    let foto;
    const msg = (t, mal) => { const e = document.getElementById('mp-msg'); e.textContent = t; e.style.color = mal ? '#f87171' : '#4ade80'; };
    m.onclick = e => { if (e.target === m) m.remove(); };
    document.getElementById('mp-cerrar').onclick = () => m.remove();
    document.getElementById('mp-archivo').onchange = async e => { const f = e.target.files[0]; if (!f) return;
      try { foto = await reducirFoto(f); document.getElementById('mp-foto').innerHTML = `<img src="${foto}" style="width:100%;height:100%;object-fit:cover">`; msg('Foto lista, dale Guardar'); } catch (er) { msg(er.message, true); } };
    document.getElementById('mp-guardar').onclick = async () => {
      const b = {}; if (foto) b.foto = foto;
      const nueva = document.getElementById('mp-nueva').value; if (nueva) { b.nueva = nueva; b.actual = document.getElementById('mp-actual').value; }
      if (!Object.keys(b).length) { m.remove(); return; }
      try { const r = await fetch('/api/usuarios/yo', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).then(r => r.json());
        if (!r.ok) throw new Error(r.error || 'No se pudo guardar');
        if (foto) { u.foto = foto; localStorage.setItem('ms_usuario', JSON.stringify(u)); buildSidebar(); }
        msg('Guardado'); setTimeout(() => m.remove(), 700);
      } catch (er) { msg(er.message, true); }
    };
  };

  // Sin textos de ayuda en todo el sistema: subtítulos explicativos y notas (se dejan fechas y datos que cambian)
  (function () {
    if (document.getElementById('ms-sin-ayuda')) return;
    const st = document.createElement('style'); st.id = 'ms-sin-ayuda';
    st.textContent = '.card-sub:not(#ep-cli), .nota, .tip, .ayuda, .topbar-sub:not(#cot-sub):not(#fecha-hoy):not(#topbar-fecha) { display:none !important; }';
    document.head.appendChild(st);
  })();

  // Ejecutar cuando el DOM esté listo
  function iniciar() {
    buildSidebar();
    const u = JSON.parse(localStorage.getItem('ms_usuario') || 'null');
    if (u) revisarPagina(u);
    refrescar();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();