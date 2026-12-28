/* شغل أولاد شبانة — منصة إدارة التسويق (المرحلة ١) */
(function () {
  "use strict";
  var CFG = window.APP_CONFIG;
  var sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
  });
  var app = document.getElementById("app");
  var AR = ["٠","١","٢","٣","٤","٥","٦","٧","٨","٩"];
  var MONTHS = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
  var DAYS = ["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
  var STATUS = {
    new: { t: "جديد", c: "gold" }, review: { t: "قيد المراجعة", c: "" },
    approved: { t: "معتمد", c: "ok" }, rejected: { t: "مرفوض", c: "no" },
    needs_edit: { t: "يحتاج تعديل", c: "no" }, ready: { t: "جاهز للنشر", c: "gold" },
    published: { t: "تم النشر", c: "ok" }
  };
  var state = { products: [], assets: [], posts: [], notes: [], campaigns: [], notifs: [], session: null, admin: false, loading: true, sel: {}, pickMode: false, pickPosts: false, postSel: {}, upload: null };

  /* ---------- أدوات ---------- */
  function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return AR[+d]; }); }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function isoOf(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function today() { return isoOf(new Date()); }
  function fmtDay(iso) {
    var p = iso.split("-"), d = new Date(+p[0], +p[1] - 1, +p[2]);
    return DAYS[d.getDay()] + " " + ar(+p[2]) + " " + MONTHS[+p[1] - 1] + " " + ar(+p[0]);
  }
  function fmtShort(iso) { var p = iso.split("-"); return ar(+p[2]) + " " + MONTHS[+p[1] - 1]; }
  function toast(msg, err) {
    var box = document.getElementById("toast");
    box.innerHTML = '<div class="t' + (err ? " err" : "") + '">' + esc(msg) + "</div>";
    clearTimeout(toast._t); toast._t = setTimeout(function () { box.innerHTML = ""; }, 2600);
  }
  function navigate(hash) { location.hash = hash; }
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function liveAssets() { return state.assets.filter(function (a) { return !a.deleted_at; }); }
  function livePosts() { return state.posts.filter(function (p) { return !p.deleted_at; }); }
  function assetsOf(pid) { return liveAssets().filter(function (a) { return a.product_id === pid; }); }
  function thumb(a) { return a.thumb_url || a.public_url; }

  /* ---------- تحميل البيانات ---------- */
  function loadAll() {
    return Promise.all([
      sb.from("products").select("*").order("sort_order"),
      sb.from("assets").select("*").order("created_at", { ascending: false }),
      sb.from("posts").select("*").order("day", { ascending: false }),
      sb.from("review_notes").select("*").order("created_at", { ascending: false }),
      sb.from("campaigns").select("*").order("created_at", { ascending: false }),
      sb.from("notifications").select("*").order("created_at", { ascending: false }).limit(200)
    ]).then(function (res) {
      if (res[0].error) throw res[0].error;
      state.products = res[0].data || [];
      state.assets = res[1].data || [];
      state.posts = res[2].data || [];
      state.notes = res[3].data || [];
      state.campaigns = res[4].data || [];
      state.notifs = res[5].data || [];
      state.loading = false;
      refreshBell();
    });
  }

  /* ---------- الجلسة ---------- */
  function applySession(s) {
    state.session = s || null;
    state.admin = !!(s && s.user);
    var b = document.getElementById("authBtn");
    b.textContent = state.admin ? "خروج" : "دخول";
    b.classList.toggle("on", state.admin);
    b.title = state.admin ? (s.user.email || "خروج") : "دخول الإدارة";
  }
  sb.auth.getSession().then(function (r) { applySession(r.data.session); });
  sb.auth.onAuthStateChange(function (_e, s) { applySession(s); });
  document.getElementById("authBtn").addEventListener("click", function () {
    if (state.admin) {
      sb.auth.signOut().then(function () { toast("تم تسجيل الخروج"); navigate("#/"); render(); });
    } else navigate("#/login");
  });

  /* ---------- المظهر ---------- */
  function setTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    try { localStorage.setItem("as_theme", t); } catch (e) {}
    var m = document.querySelector('meta[name=theme-color]');
    if (m) m.setAttribute("content", t === "light" ? "#FBF7EF" : "#07322F");
  }
  (function () {
    var t = "dark";
    try { t = localStorage.getItem("as_theme") || "dark"; } catch (e) {}
    setTheme(t);
  })();
  var bell = document.getElementById("bellBtn");
  if (bell) bell.addEventListener("click", function () { navigate("#/notifications"); });
  document.getElementById("themeBtn").addEventListener("click", function () {
    setTheme(document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light");
  });

  /* ---------- البحث ---------- */
  var searchWrap = document.getElementById("searchWrap"), searchInput = document.getElementById("searchInput");
  document.getElementById("searchBtn").addEventListener("click", function () {
    searchWrap.hidden = !searchWrap.hidden;
    if (!searchWrap.hidden) searchInput.focus(); else { searchInput.value = ""; render(); }
  });
  searchInput.addEventListener("input", function () { render(); });

  /* ---------- الشيت ---------- */
  var sheet = document.getElementById("sheet");
  document.getElementById("moreBtn").addEventListener("click", function () { sheet.hidden = false; });
  sheet.querySelector(".sheet-back").addEventListener("click", function () { sheet.hidden = true; });
  sheet.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { sheet.hidden = true; }); });
  document.getElementById("sheetAuth").addEventListener("click", function (e) {
    e.preventDefault(); sheet.hidden = true;
    document.getElementById("authBtn").click();
  });

  /* ---------- الراوتر ---------- */
  function route() {
    var h = location.hash.replace(/^#/, "") || "/";
    if (h === "/login") return viewLogin();
    if (state.loading) { app.innerHTML = '<div class="grid stats">' + Array(4).fill('<div class="stat"><div class="skel" style="width:60%"></div></div>').join("") + "</div>"; return; }
    if (h === "/" || h === "") return viewHome();
    if (h === "/products") return viewProducts();
    if (h.indexOf("/p/") === 0) return viewProduct(decodeURIComponent(h.slice(3)));
    if (h === "/gallery") return viewGallery();
    if (h === "/days") return viewDays();
    if (h.indexOf("/day/") === 0) return viewDay(h.slice(5));
    if (h === "/trash") return viewTrash();
    if (h === "/favorites") return viewFavorites();
    if (h === "/notes") return viewNotes();
    if (h === "/calendar") return viewCalendar();
    if (h === "/campaigns") return viewCampaigns();
    if (h.indexOf("/c/") === 0) return viewCampaign(h.slice(3));
    if (h === "/notifications") return viewNotifications();
    if (h === "/designs") return viewDesigns();
    if (h === "/archive") return viewArchive();
    return viewHome();
  }
  window.addEventListener("hashchange", function () { window.scrollTo(0, 0); render(); });
  function navActive(key) {
    document.querySelectorAll("#bottomnav [data-nav]").forEach(function (el) {
      el.classList.toggle("active", el.getAttribute("data-nav") === key);
    });
  }
  function render() {
    route();
    var h = location.hash.replace(/^#/, "") || "/";
    navActive(h === "/" ? "home" : h.indexOf("/p/") === 0 || h === "/products" ? "products" : h === "/gallery" ? "gallery" : h.indexOf("/day") === 0 || h === "/days" ? "days" : h === "/favorites" ? "fav" : "");
  }

  /* ---------- الرئيسية / لوحة التحكم ---------- */
  function viewHome() {
    var imgs = liveAssets().filter(function (a) { return a.kind === "image"; });
    var vids = liveAssets().filter(function (a) { return a.kind === "video"; });
    var posts = livePosts();
    var count = function (s) { return posts.filter(function (p) { return p.status === s; }).length; };
    var t = today();
    var todayPosts = posts.filter(function (p) { return p.day === t; });
    var html = '<div class="page-head"><div class="grow"><h1>لوحة التحكم</h1><p>أرقام حقيقية من قاعدة البيانات</p></div></div>';
    html += '<div class="grid stats">' +
      stat(state.products.length, "تصنيف/منتج") +
      stat(imgs.length, "صورة منتج") +
      stat(vids.length, "فيديو") +
      stat(posts.length, "منشور") +
      "</div>";
    html += '<div class="quick">' +
      (state.admin ? '<button data-act="addProduct"><i>➕</i> إضافة منتج</button><button data-act="upload" data-pid=""><i>⬆</i> رفع صور</button>'
                   : '<a href="#/products"><i>▦</i> المنتجات</a><a href="#/gallery"><i>▣</i> المكتبة</a>') +
      '<a href="#/day/' + t + '"><i>📅</i> شغل اليوم</a>' +
      '<a href="#/gallery?f=designs"><i>✨</i> التصميمات</a>' +
      "</div>";

    html += '<div class="section-title">شغل اليوم <span>' + esc(fmtDay(t)) + "</span></div>";
    if (todayPosts.length) {
      html += '<div class="posts">' + todayPosts.map(function (p) { return postCard(p, true); }).join("") + "</div>";
    } else {
      html += '<div class="empty"><b>مفيش شغل مسجّل النهاردة</b>لسه مفيش منشورات بتاريخ النهاردة.</div>';
    }

    html += '<div class="section-title">حالات المنشورات</div><div class="grid stats">' +
      stat(count("approved"), "معتمد") + stat(count("published"), "تم النشر") +
      stat(count("review") + count("new"), "محتاج مراجعة") + stat(count("rejected") + count("needs_edit"), "مرفوض/تعديل") +
      "</div>";
    html += '<div class="section-title">أحدث الإضافات</div>';
    var latest = liveAssets().slice(0, 8);
    html += latest.length ? '<div class="grid assets">' + latest.map(assetCard).join("") + "</div>" : '<div class="empty"><b>لسه مفيش صور</b>ابدأ برفع صور المنتجات.</div>';
    app.innerHTML = html;
  }
  function stat(n, label) { return '<div class="stat"><b>' + ar(n) + "</b><span>" + esc(label) + "</span></div>"; }

  /* ---------- المنتجات ---------- */
  function viewProducts() {
    var html = '<div class="page-head"><div class="grow"><h1>المنتجات</h1><p>' + ar(state.products.length) + " تصنيف</p></div>" +
      (state.admin ? '<button class="btn primary sm" data-act="addProduct">➕ منتج جديد</button>' : "") + "</div>";
    if (!state.products.length) { app.innerHTML = html + '<div class="empty"><b>مفيش تصنيفات</b></div>'; return; }
    html += '<div class="grid prods">' + state.products.map(function (p) {
      var list = assetsOf(p.id);
      var cover = byId(state.assets, p.cover_asset_id) || list[0];
      return '<article class="card prod" data-act="openProduct" data-slug="' + esc(p.slug) + '">' +
        '<div class="cover">' + (cover ? '<img loading="lazy" src="' + esc(thumb(cover)) + '" alt="">' : '<div style="display:grid;place-items:center;height:100%;color:var(--muted);font-size:26px">▦</div>') +
        '<span class="badge">' + ar(list.length) + " صورة</span></div>" +
        '<div class="body"><h3>' + esc(p.name_ar) + '</h3><div class="meta">' + (list.length ? "افتح المكتبة" : "مفيش صور لسه") + "</div></div></article>";
    }).join("") + "</div>";
    app.innerHTML = html;
  }
  function viewProduct(slug) {
    var p = null;
    for (var i = 0; i < state.products.length; i++) if (state.products[i].slug === slug) p = state.products[i];
    if (!p) { app.innerHTML = '<div class="empty"><b>التصنيف مش موجود</b><a class="btn sm" href="#/products">رجوع</a></div>'; return; }
    var list = assetsOf(p.id);
    var sel = Object.keys(state.sel).length;
    var html = '<div class="page-head"><div class="grow"><h1>' + esc(p.name_ar) + "</h1><p>" + ar(list.length) + " صورة · " +
      ar(list.filter(function (a) { return a.kind === "video"; }).length) + " فيديو</p></div>" +
      (state.admin ? '<button class="btn primary sm" data-act="upload" data-pid="' + p.id + '">⬆ رفع صور</button>' : "") + "</div>";
    if (state.admin) {
      html += '<div class="row" style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap">' +
        '<button class="btn sm ' + (state.pickMode ? "primary" : "") + '" data-act="pickMode">' + (state.pickMode ? "✔ اختيار متعدد" : "☑ اختيار متعدد") + "</button>" +
        (state.pickMode ? '<button class="btn sm danger" data-act="deleteSel" data-pid="' + p.id + '">🗑 حذف المحدد (' + ar(sel) + ")</button>" : "") +
        '<button class="btn sm" data-act="editProduct" data-pid="' + p.id + '">✏ تعديل الاسم</button></div>';
    }
    html += list.length ? '<div class="grid assets">' + list.map(assetCard).join("") + "</div>"
      : '<div class="empty"><b>مفيش صور في التصنيف ده</b>' + (state.admin ? "اضغط «رفع صور» واختار من معرض الموبايل." : "") + "</div>";
    app.innerHTML = html;
  }

  /* ---------- المكتبة ---------- */
  var LIBF = { type: "", product: "", from: "", to: "" };
  function viewGallery() {
    var q = (searchInput.value || "").trim().toLowerCase();
    var list = liveAssets().filter(function (a) { return !isArchived(a); });
    if (LIBF.type) list = list.filter(function (a) { return a.kind === LIBF.type; });
    if (LIBF.product) list = list.filter(function (a) { return a.product_id === LIBF.product; });
    if (LIBF.from) list = list.filter(function (a) { return (a.created_at || "").slice(0, 10) >= LIBF.from; });
    if (LIBF.to) list = list.filter(function (a) { return (a.created_at || "").slice(0, 10) <= LIBF.to; });
    if (q) list = list.filter(function (a) {
      var prod = a.product_id ? byId(state.products, a.product_id) : null;
      return ((a.title || "") + " " + (a.original_name || "") + " " + (prod ? prod.name_ar : "")).toLowerCase().indexOf(q) >= 0;
    });
    var sel = Object.keys(state.sel).length;
    var html = '<div class="page-head"><div class="grow"><h1>مكتبة الصور</h1><p>' + ar(list.length) + " ملف</p></div>" +
      (state.admin ? '<button class="btn primary sm" data-act="upload" data-pid="">⬆ رفع</button>' : "") + "</div>";
    html += '<div class="filterbar">' + chipLink("التصميمات", "#/designs", false) + chipLink("الحملات", "#/campaigns", false) + "</div>";
    html += '<div class="filterbar">' + chipBtn("الكل", "type", "", !LIBF.type) + chipBtn("صور", "type", "image", LIBF.type === "image", "libFilter") + chipBtn("فيديو", "type", "video", LIBF.type === "video", "libFilter") + "</div>";
    html += '<div class="filterbar"><select id="libProd"><option value="">كل التصنيفات</option>' +
      state.products.map(function (p) { return '<option value="' + p.id + '"' + (LIBF.product === p.id ? " selected" : "") + ">" + esc(p.name_ar) + "</option>"; }).join("") +
      '</select><span class="flabel">من</span><input type="date" id="libFrom" value="' + esc(LIBF.from) + '" aria-label="من تاريخ"><span class="flabel">إلى</span><input type="date" id="libTo" value="' + esc(LIBF.to) + '" aria-label="إلى تاريخ">' +
      ((LIBF.type || LIBF.product || LIBF.from || LIBF.to || q) ? '<button class="btn sm" data-act="libReset">✕ مسح</button>' : "") + "</div>";
    if (state.admin) {
      html += '<div class="filterbar"><button class="btn sm ' + (state.pickMode ? "primary" : "") + '" data-act="pickMode">☑ اختيار متعدد</button>' +
        (state.pickMode ? '<button class="btn sm danger" data-act="deleteSel" data-pid="">🗑 حذف المحدد (' + ar(sel) + ")</button>" : "") + "</div>";
    }
    html += list.length ? '<div class="grid assets">' + list.map(assetCard).join("") + "</div>" : '<div class="empty"><b>مفيش نتائج</b>جرب تشيل الفلاتر.</div>';
    app.innerHTML = html;
    var lp = document.getElementById("libProd"), lf = document.getElementById("libFrom"), lt = document.getElementById("libTo");
    if (lp) lp.addEventListener("change", function () { LIBF.product = this.value; render(); });
    if (lf) lf.addEventListener("change", function () { LIBF.from = this.value; render(); });
    if (lt) lt.addEventListener("change", function () { LIBF.to = this.value; render(); });
  }

  var DESF = { status: "", product: "", campaign: "", from: "", to: "" };
  function viewDesigns() {
    var q = (searchInput.value || "").trim().toLowerCase();
    var list = livePosts();
    if (DESF.status) list = list.filter(function (p) { return p.status === DESF.status; });
    if (DESF.product) list = list.filter(function (p) { return p.product_id === DESF.product; });
    if (DESF.campaign) list = list.filter(function (p) { return p.campaign_id === DESF.campaign; });
    if (DESF.from) list = list.filter(function (p) { return p.day >= DESF.from; });
    if (DESF.to) list = list.filter(function (p) { return p.day <= DESF.to; });
    if (q) list = list.filter(function (p) {
      var prod = p.product_id ? byId(state.products, p.product_id) : null;
      return ((p.title || "") + " " + (p.caption || "") + " " + (p.hashtags || "") + " " + (prod ? prod.name_ar : "")).toLowerCase().indexOf(q) >= 0;
    });
    var html = '<div class="page-head"><div class="grow"><h1>التصميمات</h1><p>' + ar(list.length) + " تصميم/منشور</p></div>" +
      '<a class="btn sm" href="#/gallery">المكتبة</a></div>';
    html += '<div class="filterbar">' + chipBtn("كل الحالات", "status", "", !DESF.status, "desFilter") +
      Object.keys(STATUS).map(function (k) { return '<button class="chip' + (DESF.status === k ? " gold" : "") + '" data-act="desFilter" data-k="status" data-v="' + k + '">' + STATUS[k].t + "</button>"; }).join("") + "</div>";
    html += '<div class="filterbar"><select id="desProd"><option value="">كل التصنيفات</option>' +
      state.products.map(function (p) { return '<option value="' + p.id + '"' + (DESF.product === p.id ? " selected" : "") + ">" + esc(p.name_ar) + "</option>"; }).join("") +
      '</select><select id="desCamp"><option value="">كل الحملات</option>' +
      state.campaigns.map(function (c) { return '<option value="' + c.id + '"' + (DESF.campaign === c.id ? " selected" : "") + ">" + esc(c.name) + "</option>"; }).join("") +
      '</select><span class="flabel">من</span><input type="date" id="desFrom" value="' + esc(DESF.from) + '"><span class="flabel">إلى</span><input type="date" id="desTo" value="' + esc(DESF.to) + '"></div>';
    html += list.length ? '<div class="posts">' + list.map(postCard).join("") + "</div>" : '<div class="empty"><b>مفيش نتائج</b></div>';
    app.innerHTML = html;
    [["desProd","product"],["desCamp","campaign"],["desFrom","from"],["desTo","to"]].forEach(function (pair) {
      var el = document.getElementById(pair[0]);
      if (el) el.addEventListener("change", function () { DESF[pair[1]] = this.value; render(); });
    });
  }
  function chipLink(t, href, on) { return '<a class="chip' + (on ? " gold" : "") + '" href="' + href + '">' + esc(t) + "</a>"; }

  function assetCard(a) {
    var sel = !!state.sel[a.id];
    var prod = a.product_id ? byId(state.products, a.product_id) : null;
    var h = '<article class="asset' + (sel ? " selected" : "") + '" data-id="' + a.id + '">';
    if (state.admin && state.pickMode) h += '<div class="pick" data-act="toggleSel" data-id="' + a.id + '">' + (sel ? "✓" : "") + "</div>";
    h += '<div class="media" data-act="zoom" data-id="' + a.id + '">' +
      (a.kind === "video" && !a.thumb_url
        ? '<video src="' + esc(a.public_url) + '#t=1" preload="metadata" muted playsinline></video><span class="vid">▶</span>'
        : '<img loading="lazy" decoding="async" src="' + esc(thumb(a)) + '" alt="' + esc(a.title || "") + '">' + (a.kind === "video" ? '<span class="vid">▶</span>' : "")) + "</div>";
    if (state.admin && !state.pickMode) {
      h += '<div class="tools"><button data-act="assetMenu" data-id="' + a.id + '" aria-label="خيارات">⋯</button>' +
        '<button data-act="askDelete" data-id="' + a.id + '" aria-label="حذف">🗑</button></div>';
    }
    h += '<div class="cap"><b>' + esc(a.title || a.original_name || "بدون اسم") + "</b><span>" + esc(prod ? prod.name_ar : "") + "</span></div></article>";
    return h;
  }

  function statusChip(s) { var st = STATUS[s] || STATUS.new; return '<span class="chip ' + st.c + '">' + st.t + "</span>"; }

  function postCard(p) {
    var a = p.asset_id ? byId(state.assets, p.asset_id) : null;
    var prod = p.product_id ? byId(state.products, p.product_id) : (a && a.product_id ? byId(state.products, a.product_id) : null);
    var capTxt = (p.caption || "").replace(/[\s\u200f\u200e]+$/, "");
    var tags = (p.hashtags || "").replace(/[\s\u200f\u200e]+$/, "");
    var isLong = capTxt.length > 150;
    var meta = [];
    if (prod) meta.push(prod.name_ar);
    var camp = p.campaign_id ? byId(state.campaigns, p.campaign_id) : null;
    if (camp) meta.push(camp.name); else if (p.campaign) meta.push(p.campaign);
    if (p.created_at) meta.push("أُضيف " + fmtShort(p.created_at.slice(0, 10)));
    if (p.scheduled_at) meta.push("النشر " + fmtShort(p.scheduled_at.slice(0, 10)));
    var h = '<article class="post" data-id="' + p.id + '">';
    if (state.admin && state.pickPosts) h += '<label class="postpick"><input type="checkbox" data-act="togglePostSel" data-id="' + p.id + '"' + (state.postSel[p.id] ? " checked" : "") + '> اختيار</label>';
    if (a) {
      h += '<div class="pmedia" data-act="zoomAsset" data-id="' + a.id + '">' +
        (a.kind === "video" && !a.thumb_url
          ? '<video src="' + esc(a.public_url) + '#t=1" preload="metadata" muted playsinline></video>'
          : '<img loading="lazy" decoding="async" src="' + esc(a.thumb_url || a.public_url) + '" alt="">') +
        (a.kind === "video" ? '<span class="play">▶</span>' : "") + "</div>";
    }
    h += '<div class="pbody"><div class="phead"><h3>' + esc(p.title || "منشور") + "</h3>" + statusChip(p.status) + "</div>";
    if (meta.length) h += '<div class="pmeta">' + esc(meta.join(" · ")) + "</div>";
    if (capTxt) h += '<div class="caption' + (isLong ? " clamp" : "") + '" id="cap-' + p.id + '">' + esc(capTxt) + "</div>";
    if (tags) h += '<div class="tags">' + esc(tags.replace(/\n/g, " ")) + "</div>";
    h += '<div class="row">';
    if (state.admin) {
      h += '<button class="btn sm ok" data-act="setStatus" data-id="' + p.id + '" data-st="approved">✓ اعتماد</button>' +
           '<button class="btn sm danger" data-act="setStatus" data-id="' + p.id + '" data-st="rejected">✕ رفض</button>' +
           '<button class="btn sm" data-act="openNotes" data-id="' + p.id + '">✎ طلب تعديل</button>' +
           '<button class="btn sm" data-act="setStatus" data-id="' + p.id + '" data-st="published">📤 تم النشر</button>';
    }
    if (isLong) h += '<button class="btn sm" data-act="moreCap" data-id="' + p.id + '">اقرأ المزيد</button>';
    if (capTxt) h += '<button class="btn sm" data-act="copyCap" data-id="' + p.id + '">📋 الكابشن</button>';
    if (tags) h += '<button class="btn sm" data-act="copyTags" data-id="' + p.id + '"># الهاشتاجات</button>';
    if (state.admin && a) h += '<button class="btn sm' + (a.is_favorite ? " primary" : "") + '" data-act="toggleFav" data-id="' + a.id + '">' + (a.is_favorite ? "★ مفضلة" : "☆ مفضلة") + "</button>";
    if (state.admin) h += '<button class="btn sm" data-act="editCaption" data-id="' + p.id + '">✏ الكابشن</button>';
    if (state.admin) h += '<button class="btn sm" data-act="movePost" data-id="' + p.id + '">🗓 الموعد</button>';
    if (state.admin) h += '<button class="btn sm danger" data-act="delPost" data-id="' + p.id + '">🗑 حذف</button>';
    if (a) h += '<button class="btn sm" data-act="download" data-id="' + a.id + '">⬇ الملف</button>';
    if (a) h += '<button class="btn sm" data-act="zoomAsset" data-id="' + a.id + '">' + (a.kind === "video" ? "▶ تشغيل" : "🔍 تكبير") + "</button>";
    h += "</div></div></article>";
    return h;
  }

  /* ---------- حالات وملاحظات ---------- */
  function setStatus(pid, st) {
    if (!state.admin) return;
    sb.from("posts").update({ status: st, updated_at: new Date().toISOString() }).eq("id", pid).then(function (r) {
      if (r.error) { toast("مش قادر أحدّث الحالة، جرب تاني", true); return; }
      var p = byId(state.posts, pid); if (p) p.status = st;
      toast("الحالة: " + (STATUS[st] || {}).t);
      loadAll().then(render);
    });
  }
  var NOTE_SUGGESTIONS = [
    "المنتج مش شبه المنتج الأصلي",
    "الكحكة مختلفة عن الكحكة بتاعتنا",
    "اللوجو غير واضح",
    "الألوان غير مناسبة",
    "أريد تغيير الخلفية",
    "أريد تصميمًا أكثر احترافية"
  ];
  function openNotes(pid) {
    if (!state.admin) return;
    var p = byId(state.posts, pid); if (!p) return;
    var mine = state.notes.filter(function (n) { return n.post_id === pid; });
    modal("<h3>طلب تعديل</h3><p>" + esc(p.title || "منشور") + "</p>" +
      '<label>ملاحظات جاهزة (اضغط لإضافتها)</label><div class="row" style="margin-bottom:6px">' +
      NOTE_SUGGESTIONS.map(function (s) { return '<button type="button" class="chip" data-sug="' + esc(s) + '">' + esc(s) + "</button>"; }).join("") + "</div>" +
      '<label>ملاحظتك</label><textarea id="noteTxt" rows="4" placeholder="اكتب الملاحظة…"></textarea>' +
      (mine.length ? '<div class="note">ملاحظات سابقة: ' + mine.map(function (n) { return "• " + esc(n.note); }).join("<br>") + "</div>" : "") +
      '<div class="actions"><button class="btn" data-close>إلغاء</button><button class="btn primary" id="noteSave">حفظ الملاحظة</button></div>');
    var ta = document.getElementById("noteTxt");
    modalRoot.querySelectorAll("[data-sug]").forEach(function (b) {
      b.addEventListener("click", function () {
        var v = b.getAttribute("data-sug");
        ta.value = ta.value ? ta.value + "\n" + v : v;
        ta.focus();
      });
    });
    document.getElementById("noteSave").addEventListener("click", function () {
      var txt = (ta.value || "").trim();
      if (!txt) { toast("اكتب الملاحظة الأول", true); return; }
      var btn = this; btn.disabled = true;
      sb.from("review_notes").insert({ post_id: pid, asset_id: p.asset_id || null, note: txt, author: state.session.user.email }).then(function (r) {
        if (r.error) { toast("مش قادر أحفظ الملاحظة، جرب تاني", true); return; }
        return sb.from("posts").update({ status: "needs_edit", updated_at: new Date().toISOString() }).eq("id", pid);
      }).then(function () {
        closeModal(); toast("اتحفظت الملاحظة والتصميم بقى «يحتاج تعديل»");
        loadAll().then(render);
      });
    });
  }

  /* ---------- المفضلة وملاحظات التعديل ---------- */
  function viewFavorites() {
    var list = liveAssets().filter(function (a) { return a.is_favorite; });
    var html = '<div class="page-head"><div class="grow"><h1>المفضلة</h1><p>' + ar(list.length) + " ملف</p></div></div>";
    html += list.length ? '<div class="grid assets">' + list.map(assetCard).join("") + "</div>"
      : '<div class="empty"><b>مفيش مفضلة لسه</b>دوس ☆ على أي تصميم يتحفظ هنا.</div>';
    app.innerHTML = html;
  }
  function viewNotes() {
    var notes = state.notes.slice().sort(function (a, b) { return (b.created_at || "") > (a.created_at || "") ? 1 : -1; });
    var html = '<div class="page-head"><div class="grow"><h1>ملاحظات التعديل</h1><p>' + ar(notes.length) + " ملاحظة</p></div></div>";
    if (!notes.length) { app.innerHTML = html + '<div class="empty"><b>مفيش ملاحظات</b>أي «طلب تعديل» هيتسجل هنا.</div>'; return; }
    html += '<div class="posts">' + notes.map(function (n) {
      var p = n.post_id ? byId(state.posts, n.post_id) : null;
      var a = n.asset_id ? byId(state.assets, n.asset_id) : null;
      var prod = p && p.product_id ? byId(state.products, p.product_id) : null;
      return '<article class="post"><div class="pbody"><div class="phead"><h3>' + esc(p ? (p.title || "منشور") : "ملاحظة") + "</h3>" +
        (p ? statusChip(p.status) : "") + "</div>" +
        '<div class="pmeta">' + esc([prod ? prod.name_ar : "", n.author || "", (n.created_at || "").slice(0, 10)].filter(Boolean).join(" · ")) + "</div>" +
        '<div class="caption">' + esc(n.note) + "</div>" +
        '<div class="row">' + (p ? '<a class="btn sm" href="#/day/' + p.day + '">افتح اليوم</a>' : "") +
        (a ? '<button class="btn sm" data-act="zoomAsset" data-id="' + a.id + '">🔍 التصميم</button>' : "") +
        (state.admin ? '<button class="btn sm danger" data-act="delNote" data-id="' + n.id + '">حذف الملاحظة</button>' : "") +
        "</div></div></article>";
    }).join("") + "</div>";
    app.innerHTML = html;
  }
  function delNote(id) {
    sb.from("review_notes").delete().eq("id", id).then(function (r) {
      if (r.error) { toast("مش قادر أحذف، جرب تاني", true); return; }
      toast("اتمسحت"); loadAll().then(render);
    });
  }
  function toggleFav(aid) {
    var a = byId(state.assets, aid); if (!a) return;
    var v = !a.is_favorite;
    sb.from("assets").update({ is_favorite: v }).eq("id", aid).then(function (r) {
      if (r.error) { toast("حصلت مشكلة، جرب تاني", true); return; }
      a.is_favorite = v; toast(v ? "اتضافت للمفضلة" : "اتشالت من المفضلة"); render();
    });
  }
  function editCaption(pid) {
    var p = byId(state.posts, pid); if (!p) return;
    modal("<h3>تعديل الكابشن</h3><label>الكابشن</label><textarea id=\"capTxt\" rows=\"6\">" + esc(p.caption || "") + "</textarea>" +
      '<label>الهاشتاجات</label><textarea id="tagTxt" rows="2">' + esc(p.hashtags || "") + "</textarea>" +
      '<div class="actions"><button class="btn" data-close>إلغاء</button><button class="btn primary" id="capSave">حفظ</button></div>');
    document.getElementById("capSave").addEventListener("click", function () {
      var c = document.getElementById("capTxt").value, t = document.getElementById("tagTxt").value;
      sb.from("posts").update({ caption: c || null, hashtags: t || null, updated_at: new Date().toISOString() }).eq("id", pid).then(function (r) {
        if (r.error) { toast("مش قادر أحفظ، جرب تاني", true); return; }
        closeModal(); toast("اتحفظ"); loadAll().then(render);
      });
    });
  }
  function copyTags(pid) {
    var p = byId(state.posts, pid); if (!p || !p.hashtags) return;
    copyRaw(p.hashtags, "تم نسخ الهاشتاجات");
  }
  function copyRaw(text, msg) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { toast(msg); });
    else { var ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); toast(msg); } catch (e) {} ta.remove(); }
  }

  /* ---------- الأيام ---------- */
  var DAYF = { type: "", status: "", from: "", to: "" };
  function viewDays() {
    var posts = livePosts();
    if (DAYF.type) posts = posts.filter(function (p) { var a = p.asset_id ? byId(state.assets, p.asset_id) : null; return a && a.kind === DAYF.type; });
    if (DAYF.status) posts = posts.filter(function (p) { return p.status === DAYF.status; });
    if (DAYF.from) posts = posts.filter(function (p) { return p.day >= DAYF.from; });
    if (DAYF.to) posts = posts.filter(function (p) { return p.day <= DAYF.to; });
    var map = {};
    posts.forEach(function (p) { (map[p.day] = map[p.day] || []).push(p); });
    var days = Object.keys(map).sort().reverse();
    var html = '<div class="page-head"><div class="grow"><h1>شغل الأيام</h1><p>' + ar(days.length) + " يوم · " + ar(posts.length) + " منشور</p></div></div>";
    html += '<div class="filterbar">' +
      chipBtn("الكل", "type", "", !DAYF.type) + chipBtn("تصميمات", "type", "image", DAYF.type === "image") + chipBtn("فيديو", "type", "video", DAYF.type === "video") +
      "</div><div class=\"filterbar\">" + chipBtn("كل الحالات", "status", "", !DAYF.status) +
      Object.keys(STATUS).map(function (k) { return chipBtn(STATUS[k].t, "status", k, DAYF.status === k); }).join("") +
      "</div><div class=\"filterbar\">" +
      '<span class="flabel">من</span><input type="date" id="dayFrom" value="' + esc(DAYF.from) + '" aria-label="من تاريخ">' +
      '<span class="flabel">إلى</span><input type="date" id="dayTo" value="' + esc(DAYF.to) + '" aria-label="إلى تاريخ">' +
      ((DAYF.type || DAYF.status || DAYF.from || DAYF.to) ? '<button class="btn sm" data-act="dayReset">✕ مسح الفلاتر</button>' : "") +
      "</div>";
    if (!days.length) { app.innerHTML = html + '<div class="empty"><b>مفيش نتائج</b>جرب تشيل الفلاتر.</div>'; bindDayDates(); return; }
    html += '<div class="grid" style="grid-template-columns:1fr">' + days.map(function (d) {
      var list = map[d];
      var first = null;
      for (var i = 0; i < list.length && !first; i++) if (list[i].asset_id) first = byId(state.assets, list[i].asset_id);
      var imgs = 0, vids = 0, st = {};
      list.forEach(function (p) {
        var a = p.asset_id ? byId(state.assets, p.asset_id) : null;
        if (a && a.kind === "image") imgs++;
        if (a && a.kind === "video") vids++;
        st[p.status] = (st[p.status] || 0) + 1;
      });
      var stTxt = Object.keys(st).map(function (k) { return ar(st[k]) + " " + (STATUS[k] || STATUS.new).t; }).join(" · ");
      return '<a class="day" href="#/day/' + d + '">' +
        '<div class="thumb">' + (first ? '<img loading="lazy" src="' + esc(thumb(first)) + '" alt="">' : "") + "</div>" +
        '<div class="info"><b>' + esc(fmtDay(d)) + (d === today() ? ' <span class="chip gold">النهاردة</span>' : "") + "</b>" +
        "<span>" + ar(imgs) + " تصميم · " + ar(vids) + " فيديو · " + ar(list.length) + " منشور</span>" +
        "<span>" + esc(stTxt) + "</span></div>" +
        '<div class="n">' + ar(list.length) + "</div></a>";
    }).join("") + "</div>";
    app.innerHTML = html;
    bindDayDates();
  }
  function bindDayDates() {
    var f = document.getElementById("dayFrom"), t = document.getElementById("dayTo");
    if (f) f.addEventListener("change", function () { DAYF.from = this.value; render(); });
    if (t) t.addEventListener("change", function () { DAYF.to = this.value; render(); });
  }
  function chipBtn(t, k, v, on, act) {
    return '<button class="chip' + (on ? " gold" : "") + '" data-act="' + (act || "dayFilter") + '" data-k="' + k + '" data-v="' + esc(v) + '">' + esc(t) + "</button>";
  }

  function viewDay(date) {
    var list = livePosts().filter(function (p) { return p.day === date; });
    var html = '<div class="page-head"><div class="grow"><h1>' + esc(fmtDay(date)) + "</h1><p>" + ar(list.length) + " منشور</p></div>" +
      '<a class="btn sm" href="#/days">كل الأيام</a></div>';
    if (state.admin && list.length) {
      html += '<div class="filterbar"><button class="btn sm ' + (state.pickPosts ? "primary" : "") + '" data-act="pickPosts">☑ تحديد منشورات</button>' +
        (state.pickPosts ? '<button class="btn sm" data-act="bulkMove">🗓 نقل المحدد (' + ar(Object.keys(state.postSel).length) + ")</button>" : "") + "</div>";
    }
    html += list.length ? '<div class="posts">' + list.map(function (p) { return postCard(p); }).join("") + "</div>"
      : '<div class="empty"><b>مفيش شغل في اليوم ده</b>اليوم فاضي في قاعدة البيانات.</div>';
    app.innerHTML = html;
  }

  /* ---------- سلة المهملات ---------- */
  function viewTrash() {
    if (!state.admin) { app.innerHTML = '<div class="empty"><b>سلة المهملات للإدارة</b><a class="btn sm" href="#/login">دخول</a></div>'; return; }
    var assets = state.assets.filter(function (a) { return !!a.deleted_at; });
    var posts = state.posts.filter(function (p) { return !!p.deleted_at; });
    var html = '<div class="page-head"><div class="grow"><h1>سلة المهملات</h1><p>' + ar(assets.length + posts.length) + " عنصر محذوف</p></div></div>";
    if (!assets.length && !posts.length) {
      app.innerHTML = html + '<div class="empty"><b>السلة فاضية</b>أي صورة أو منشور تحذفه هيظهر هنا وتقدر ترجعه.</div>';
      return;
    }
    if (posts.length) {
      html += '<div class="section-title">منشورات محذوفة <span>' + ar(posts.length) + "</span></div>";
      html += posts.map(function (p) {
        return '<div class="post"><div class="pbody"><div class="phead"><h3>' + esc(p.title || "منشور") + "</h3><span class=\"chip no\">محذوف</span></div>" +
          '<div class="pmeta">' + esc(p.day || "") + "</div>" +
          '<div class="row"><button class="btn sm primary" data-act="restorePost" data-id="' + p.id + '">↩ استرجاع</button>' +
          '<button class="btn sm danger" data-act="purgePost" data-id="' + p.id + '">حذف نهائي</button></div></div></div>';
      }).join("");
    }
    if (assets.length) {
      html += '<div class="section-title">صور وفيديوهات محذوفة <span>' + ar(assets.length) + "</span></div>";
      html += '<div class="grid assets">' + assets.map(function (a) {
        return '<article class="asset" data-id="' + a.id + '">' +
          '<div class="media"><img loading="lazy" src="' + esc(thumb(a)) + '" alt=""><span class="vid" style="background:rgba(0,0,0,.45)">🗑</span></div>' +
          '<div class="cap"><b>' + esc(a.title || a.original_name || "") + "</b></div>" +
          '<div style="padding:0 9px 10px"><button class="btn sm primary" data-act="restore" data-id="' + a.id + '">↩ استرجاع</button></div></article>';
      }).join("") + "</div>";
    }
    app.innerHTML = html;
  }

  /* ---------- الدخول ---------- */
  function viewLogin() {
    app.innerHTML = '<div class="login-wrap"><h1>دخول الإدارة</h1><p>الزوار يشوفوا المحتوى بدون تعديل. الإضافة والحذف للإدارة فقط.</p>' +
      '<label>البريد الإلكتروني</label><input id="lgEmail" type="email" autocomplete="username" dir="ltr" placeholder="name@example.com">' +
      '<label>كلمة السر</label><input id="lgPass" type="password" autocomplete="current-password" dir="ltr">' +
      '<div class="err" id="lgErr"></div>' +
      '<button class="btn primary" id="lgBtn">دخول</button>' +
      '<p class="note" style="margin-top:12px;text-align:center"><a href="#/" style="color:var(--gold)">رجوع للموقع</a></p></div>';
    document.getElementById("lgBtn").addEventListener("click", doLogin);
    document.getElementById("lgPass").addEventListener("keydown", function (e) { if (e.key === "Enter") doLogin(); });
    document.getElementById("lgEmail").focus();
  }
  function doLogin() {
    var email = document.getElementById("lgEmail").value.trim();
    var pass = document.getElementById("lgPass").value;
    var err = document.getElementById("lgErr"), btn = document.getElementById("lgBtn");
    if (!email || !pass) { err.textContent = "اكتب البريد وكلمة السر"; return; }
    btn.disabled = true; btn.textContent = "بيدخل…"; err.textContent = "";
    sb.auth.signInWithPassword({ email: email, password: pass }).then(function (r) {
      btn.disabled = false; btn.textContent = "دخول";
      if (r.error) { err.textContent = "بيانات الدخول غلط. جرب تاني."; return; }
      toast("أهلاً بك"); navigate("#/"); loadAll().then(render);
    });
  }

  /* ---------- مودال ---------- */
  var modalRoot = document.getElementById("modalRoot");
  function modal(html) {
    modalRoot.innerHTML = '<div class="back"><div class="box">' + html + "</div></div>";
    var back = modalRoot.querySelector(".back");
    back.addEventListener("click", function (e) { if (e.target === back) closeModal(); });
    modalRoot.querySelectorAll("[data-close]").forEach(function (b) { b.addEventListener("click", closeModal); });
    return modalRoot.querySelector(".box");
  }
  function closeModal() { modalRoot.innerHTML = ""; }

  /* ---------- الرفع ---------- */
  var picker = document.getElementById("filePicker");
  var upState = null;
  function openUpload(pid) {
    if (!state.admin) { toast("لازم تسجل دخول الأول", true); return; }
    var opts = state.products.map(function (p) {
      return '<option value="' + p.id + '"' + (p.id === pid ? " selected" : "") + ">" + esc(p.name_ar) + "</option>";
    }).join("");
    upState = { pid: pid || (state.products[0] && state.products[0].id), files: [], kind: "image" };
    picker.accept = "image/jpeg,image/png,image/webp";
    modal('<h3>رفع صور</h3><p>اختار صور من معرض الموبايل. JPG أو PNG أو WEBP، وكذا صورة مرة واحدة.</p>' +
      '<label>التصنيف</label><select id="upProd">' + opts + "</select>" +
      '<label>نوع الملف</label><select id="upKind"><option value="image">صور</option><option value="video">فيديو (MP4)</option></select>' +
      '<div class="previews" id="upPrev"></div>' +
      '<div class="actions"><button class="btn" data-close>إلغاء</button><button class="btn" id="upPick">📷 اختيار صور</button>' +
      '<button class="btn primary" id="upGo" disabled>ارفع</button></div>' +
      '<div class="note" id="upNote">الحجم الأقصى للملف ٥٠ ميجا. الرفع بيتم على طول والتقدم بيظهر تحت كل صورة.</div>');
    document.getElementById("upProd").addEventListener("change", function () { upState.pid = this.value; });
    document.getElementById("upKind").addEventListener("change", function () {
      upState.kind = this.value;
      picker.accept = upState.kind === "video" ? "video/mp4,video/*" : "image/jpeg,image/png,image/webp";
      upState.files = [];
      var pv = document.getElementById("upPrev"); if (pv) pv.innerHTML = "";
      var go = document.getElementById("upGo"); if (go) { go.disabled = true; go.textContent = "ارفع"; }
    });
    document.getElementById("upPick").addEventListener("click", function () { picker.value = ""; picker.click(); });
    document.getElementById("upGo").addEventListener("click", startUpload);
  }
  picker.addEventListener("change", function () {
    if (!upState) return;
    upState.files = Array.prototype.slice.call(picker.files || []).filter(function (f) {
      if (upState.kind === "video") return /^video\//.test(f.type);
      return /^image\//.test(f.type) && /jpeg|jpg|png|webp/.test(f.type);
    });
    var box = document.getElementById("upPrev");
    if (!box) return;
    box.innerHTML = upState.files.map(function (f, i) {
      var isV = upState.kind === "video";
      return '<div class="pv" id="pv' + i + '">' + (isV
        ? '<video src="' + URL.createObjectURL(f) + '#t=1" preload="metadata" muted playsinline></video>'
        : '<img src="' + URL.createObjectURL(f) + '" alt="">') + '<div class="bar"><i></i></div></div>';
    }).join("");
    var go = document.getElementById("upGo");
    if (go) { go.disabled = !upState.files.length; go.textContent = "ارفع (" + ar(upState.files.length) + ")"; }
    var note = document.getElementById("upNote");
    if (note && !upState.files.length) note.textContent = "الصيغ المسموحة JPG/PNG/WEBP بس.";
  });

  function extOf(name, type) {
    var m = /\.([a-z0-9]+)$/i.exec(name || "");
    if (m) return m[1].toLowerCase();
    if (/^video\//.test(type || "")) return "mp4";
    return type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
  }
  function uploadOne(file, onProgress) {
    return new Promise(function (resolve, reject) {
      var token = state.session && state.session.access_token;
      if (!token) return reject(new Error("الجلسة انتهت — سجّل دخول تاني"));
      var path = "uploads/" + isoOf(new Date()) + "/" + Date.now() + "-" + Math.random().toString(36).slice(2, 8) + "." + extOf(file.name, file.type);
      var xhr = new XMLHttpRequest();
      xhr.open("POST", CFG.supabaseUrl + "/storage/v1/object/" + CFG.bucket + "/" + path);
      xhr.setRequestHeader("Authorization", "Bearer " + token);
      xhr.setRequestHeader("apikey", CFG.supabaseAnonKey);
      xhr.setRequestHeader("Content-Type", file.type || "image/jpeg");
      xhr.setRequestHeader("x-upsert", "false");
      xhr.setRequestHeader("cache-control", "max-age=31536000");
      xhr.upload.onprogress = function (e) { if (e.lengthComputable) onProgress(e.loaded / e.total); };
      xhr.onload = function () {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve({ path: path, url: CFG.supabaseUrl + "/storage/v1/object/public/" + CFG.bucket + "/" + path });
        } else reject(new Error("فشل الرفع (" + xhr.status + ")"));
      };
      xhr.onerror = function () { reject(new Error("انقطع الاتصال أثناء الرفع")); };
      xhr.send(file);
    });
  }

  function startUpload() {
    if (!upState || !upState.files.length) return;
    var files = upState.files.slice();
    var pid = upState.pid;
    var go = document.getElementById("upGo");
    if (go) { go.disabled = true; go.textContent = "بيرفع…"; }
    var note = document.getElementById("upNote");
    var done = 0, failed = 0;
    var chain = Promise.resolve();
    files.forEach(function (f, i) {
      chain = chain.then(function () {
        var pv = document.getElementById("pv" + i);
        var bar = pv ? pv.querySelector(".bar i") : null;
        if (note) note.textContent = "بيرفع " + ar(i + 1) + " من " + ar(files.length) + "…";
        return uploadOne(f, function (p) { if (bar) bar.style.width = Math.round(p * 100) + "%"; }).then(function (r) {
          if (bar) bar.style.width = "100%";
          return makeThumb(f).then(function (blob) {
            if (!blob) return r.url;
            return uploadBlob(blob, thumbPathFor(r.path), blob.type || "image/webp").catch(function () { return r.url; });
          }).then(function (thumbUrl) {
          return sb.from("assets").insert({
            product_id: pid || null, kind: (/^video\//.test(f.type) ? "video" : "image"), storage_path: r.path, public_url: r.url,
            thumb_url: thumbUrl, title: f.name.replace(/\.[a-z0-9]+$/i, ""), original_name: f.name,
            mime_type: f.type, size_bytes: f.size, source: "upload"
          }).then(function (res) {
            if (res.error) throw res.error;
            done++;
            if (pv) { var ok = document.createElement("div"); ok.className = "ok"; ok.textContent = "✓"; pv.appendChild(ok); }
          });
          });
        }).catch(function (e) { failed++; if (note) note.textContent = e.message; });
      });
    });
    chain.then(function () {
      upState = null;
      toast(failed ? "تم رفع " + ar(done) + " وفشل " + ar(failed) : "تم رفع " + ar(done) + " صورة", !!failed);
      closeModal();
      return loadAll().then(render);
    });
  }

  /* ---------- الحذف والاسترجاع ---------- */
  function postsForAsset(id) { return livePosts().filter(function (p) { return p.asset_id === id; }); }
  function askDelete(ids) {
    if (!state.admin) return;
    if (!ids.length) { toast("مفيش صور محددة", true); return; }
    var linked = 0;
    ids.forEach(function (id) { linked += postsForAsset(id).length; });
    modal("<h3>حذف " + (ids.length > 1 ? ar(ids.length) + " صور" : "الصورة") + "</h3>" +
      "<p>الصور هتتنقل لسلة المهملات، مش هتتمسح نهائي، وتقدر ترجعها في أي وقت.</p>" +
      (linked ? '<div class="note" style="color:#ffb4b4">⚠ في ' + ar(linked) + " منشور مرتبط بالصور دي. لو حذفتها، المنشور هيفضل موجود بس من غير صورة.</div>" : "") +
      '<div class="actions"><button class="btn" data-close>إلغاء</button><button class="btn danger" id="okDel">🗑 حذف</button></div>');
    document.getElementById("okDel").addEventListener("click", function () {
      var btn = this; btn.disabled = true; btn.textContent = "بيحذف…";
      sb.from("assets").update({ deleted_at: new Date().toISOString(), deleted_by: state.session.user.id }).in("id", ids).then(function (r) {
        if (r.error) { toast("مش قادر أحذف، جرب تاني", true); return; }
        state.sel = {}; closeModal();
        toast("تم الحذف — تقدر ترجعه من سلة المهملات");
        loadAll().then(render);
      });
    });
  }
  function restore(id) {
    sb.from("assets").update({ deleted_at: null, deleted_by: null }).eq("id", id).then(function (r) {
      if (r.error) { toast("مش قادر أرجّع، جرب تاني", true); return; }
      toast("تم استرجاع الصورة"); loadAll().then(render);
    });
  }

  /* ---------- تعديل صورة ---------- */
  function assetMenu(id) {
    var a = byId(state.assets, id); if (!a) return;
    var opts = '<option value="">بدون تصنيف</option>' + state.products.map(function (p) {
      return '<option value="' + p.id + '"' + (p.id === a.product_id ? " selected" : "") + ">" + esc(p.name_ar) + "</option>";
    }).join("");
    modal("<h3>تعديل الصورة</h3>" +
      '<label>اسم الصورة</label><input id="edTitle" value="' + esc(a.title || "") + '">' +
      '<label>التصنيف</label><select id="edProd">' + opts + "</select>" +
      '<div class="actions"><button class="btn" data-close>إلغاء</button><button class="btn primary" id="edSave">حفظ</button></div>' +
      '<div class="actions" style="margin-top:8px"><button class="btn" id="edReplace">🔄 استبدال الملف</button>' +
      '<button class="btn" id="edCover">⭐ خليها غلاف التصنيف</button>' +
      '<button class="btn" id="edDown">⬇ تنزيل</button></div>' +
      '<div class="actions" style="margin-top:8px"><button class="btn danger" id="edDel">🗑 حذف الصورة</button></div>');
    document.getElementById("edSave").addEventListener("click", function () {
      var t = document.getElementById("edTitle").value.trim();
      var pid = document.getElementById("edProd").value || null;
      sb.from("assets").update({ title: t || null, product_id: pid }).eq("id", id).then(function (r) {
        if (r.error) { toast("مش قادر أحفظ، جرب تاني", true); return; }
        closeModal(); toast("تم الحفظ"); loadAll().then(render);
      });
    });
    document.getElementById("edCover").addEventListener("click", function () {
      if (!a.product_id) { toast("اختار التصنيف الأول واحفظ", true); return; }
      sb.from("products").update({ cover_asset_id: a.id }).eq("id", a.product_id).then(function (r) {
        if (r.error) { toast("حصلت مشكلة، جرب تاني", true); return; }
        closeModal(); toast("بقت غلاف التصنيف"); loadAll().then(render);
      });
    });
    document.getElementById("edDown").addEventListener("click", function () { download(a); });
    document.getElementById("edReplace").addEventListener("click", function () { closeModal(); replaceAsset(id); });
    document.getElementById("edDel").addEventListener("click", function () { closeModal(); askDelete([id]); });
  }

  /* ---------- منتجات ---------- */
  function addProduct() {
    if (!state.admin) return;
    modal("<h3>منتج / تصنيف جديد</h3><p>الاسم اللي هيتعرض في الموقع.</p>" +
      '<label>الاسم</label><input id="npName" placeholder="مثال: كحك بالتمر">' +
      '<div class="actions"><button class="btn" data-close>إلغاء</button><button class="btn primary" id="npSave">إضافة</button></div>');
    document.getElementById("npSave").addEventListener("click", function () {
      var name = document.getElementById("npName").value.trim();
      if (!name) { toast("اكتب الاسم", true); return; }
      var slug = "p-" + Date.now().toString(36);
      var order = (state.products.length ? Math.max.apply(null, state.products.map(function (p) { return p.sort_order || 0; })) : 0) + 10;
      sb.from("products").insert({ slug: slug, name_ar: name, sort_order: order }).then(function (r) {
        if (r.error) { toast("مش قادر أضيف التصنيف، جرب تاني", true); return; }
        closeModal(); toast("تمت الإضافة"); loadAll().then(render);
      });
    });
  }
  function editProduct(pid) {
    var p = byId(state.products, pid); if (!p) return;
    modal("<h3>تعديل التصنيف</h3><label>الاسم</label><input id=\"epName\" value=\"" + esc(p.name_ar) + "\">" +
      '<div class="actions"><button class="btn" data-close>إلغاء</button><button class="btn primary" id="epSave">حفظ</button></div>');
    document.getElementById("epSave").addEventListener("click", function () {
      var name = document.getElementById("epName").value.trim();
      if (!name) return;
      sb.from("products").update({ name_ar: name }).eq("id", pid).then(function (r) {
        if (r.error) { toast("حصلت مشكلة، جرب تاني", true); return; }
        closeModal(); toast("تم الحفظ"); loadAll().then(render);
      });
    });
  }

  /* ---------- عرض / تنزيل / نسخ ---------- */
  function zoom(id) {
    var a = byId(state.assets, id); if (!a) return;
    if (a.kind === "video") { window.open(a.public_url, "_blank"); return; }
    var lb = document.getElementById("lightbox");
    lb.querySelector("img").src = a.public_url;
    lb.querySelector(".lb-cap").textContent = a.title || a.original_name || "";
    lb.hidden = false;
  }
  document.querySelector("#lightbox .lb-close").addEventListener("click", function () { document.getElementById("lightbox").hidden = true; });
  document.getElementById("lightbox").addEventListener("click", function (e) { if (e.target.id === "lightbox") this.hidden = true; });
  function download(a) {
    var el = document.createElement("a");
    el.href = a.public_url; el.download = a.original_name || "asset";
    el.target = "_blank"; document.body.appendChild(el); el.click(); el.remove();
  }
  function copyCap(pid) {
    var p = byId(state.posts, pid); if (!p || !p.caption) return;
    var text = p.caption + (p.hashtags ? "\n" + p.hashtags : "");
    var done = function () { toast("تم نسخ الكابشن"); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done);
    else {
      var ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); done(); } catch (e) {} ta.remove();
    }
  }

  /* ---------- الأحداث ---------- */
  app.addEventListener("click", function (e) {
    var el = e.target.closest("[data-act]");
    if (!el) return;
    var act = el.getAttribute("data-act"), id = el.getAttribute("data-id"), pid = el.getAttribute("data-pid");
    if (act === "openProduct") { navigate("#/p/" + encodeURIComponent(el.getAttribute("data-slug"))); return; }
    if (act === "upload") { openUpload(pid); return; }
    if (act === "addProduct") { addProduct(); return; }
    if (act === "editProduct") { editProduct(pid); return; }
    if (act === "pickMode") { state.pickMode = !state.pickMode; state.sel = {}; render(); return; }
    if (act === "toggleSel") {
      if (state.sel[id]) delete state.sel[id]; else state.sel[id] = true;
      render(); return;
    }
    if (act === "deleteSel") { askDelete(Object.keys(state.sel)); return; }
    if (act === "askDelete") { askDelete([id]); return; }
    if (act === "assetMenu") { assetMenu(id); return; }
    if (act === "restore") { restore(id); return; }
    if (act === "zoom") { zoom(id); return; }
    if (act === "zoomAsset") { if (id) zoom(id); return; }
    if (act === "download") { var a = byId(state.assets, id); if (a) download(a); return; }
    if (act === "copyCap") { copyCap(id); return; }
    if (act === "copyTags") { copyTags(id); return; }
    if (act === "setStatus") { setStatus(id, el.getAttribute("data-st")); return; }
    if (act === "openNotes") { openNotes(id); return; }
    if (act === "toggleFav") { toggleFav(id); return; }
    if (act === "editCaption") { editCaption(id); return; }
    if (act === "delNote") { delNote(id); return; }
    if (act === "delPost") { delPost(id); return; }
    if (act === "restorePost") { restorePost(id); return; }
    if (act === "purgePost") { purgePost(id); return; }
    if (act === "dayFilter") { DAYF[el.getAttribute("data-k")] = el.getAttribute("data-v"); render(); return; }
    if (act === "dayReset") { DAYF = { type: "", status: "", from: "", to: "" }; render(); return; }
    if (act === "calView") { CAL.view = el.getAttribute("data-v"); render(); return; }
    if (act === "calNav") { calNav(el.getAttribute("data-v")); return; }
    if (act === "calToday") { CAL.anchor = today(); render(); return; }
    if (act === "movePost") { movePost(id); return; }
    if (act === "bulkMove") { bulkMove(Object.keys(state.postSel)); return; }
    if (act === "pickPosts") { state.pickPosts = !state.pickPosts; state.postSel = {}; render(); return; }
    if (act === "togglePostSel") { if (state.postSel[id]) delete state.postSel[id]; else state.postSel[id] = true; render(); return; }
    if (act === "newCampaign") { newCampaign(); return; }
    if (act === "linkPosts") { linkPosts(id); return; }
    if (act === "delCampaign") { delCampaign(id); return; }
    if (act === "readOne") { markRead(id); return; }
    if (act === "readAll") { markAllRead(); return; }
    if (act === "replaceAsset") { replaceAsset(id); return; }
    if (act === "desFilter") { DESF[el.getAttribute("data-k")] = el.getAttribute("data-v"); render(); return; }
    if (act === "libFilter") { LIBF[el.getAttribute("data-k")] = el.getAttribute("data-v"); render(); return; }
    if (act === "libReset") { LIBF = { type: "", product: "", from: "", to: "" }; if (searchInput) searchInput.value = ""; render(); return; }
    if (act === "moreCap") {
      var capEl = document.getElementById("cap-" + id);
      if (capEl) {
        var open = capEl.classList.toggle("clamp");
        el.textContent = open ? "اقرأ المزيد" : "أقل";
      }
      return;
    }
  });


  /* ---------- التقويم ---------- */
  var CAL = { view: "month", anchor: null };
  function calAnchor() { return CAL.anchor || today(); }
  function monthGrid(anchor) {
    var p = anchor.split("-"), y = +p[0], m = +p[1] - 1;
    var first = new Date(y, m, 1);
    var start = new Date(y, m, 1 - first.getDay());
    var cells = [];
    for (var i = 0; i < 42; i++) {
      var d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      cells.push({ iso: isoOf(d), inMonth: d.getMonth() === m, day: d.getDate() });
    }
    return cells;
  }
  function postsByDay() {
    var map = {};
    livePosts().forEach(function (p) { (map[p.day] = map[p.day] || []).push(p); });
    return map;
  }
  function viewCalendar() {
    var map = postsByDay();
    var anchor = calAnchor();
    var html = '<div class="page-head"><div class="grow"><h1>تقويم المنشورات</h1><p>' + ar(livePosts().length) + " منشور مجدول</p></div></div>";
    html += '<div class="filterbar">' +
      chipBtn("شهري", "calView", "month", CAL.view === "month") +
      chipBtn("أسبوعي", "calView", "week", CAL.view === "week") +
      chipBtn("يومي", "calView", "day", CAL.view === "day") + "</div>";
    var p = anchor.split("-");
    html += '<div class="calbar"><button class="btn sm" data-act="calNav" data-v="-1">‹ السابق</button>' +
      '<b>' + (CAL.view === "day" ? esc(fmtDay(anchor)) : MONTHS[+p[1] - 1] + " " + ar(+p[0])) + "</b>" +
      '<button class="btn sm" data-act="calNav" data-v="1">التالي ›</button>' +
      '<button class="btn sm" data-act="calToday">النهاردة</button></div>';
    if (CAL.view === "month") {
      html += '<div class="calgrid">' + ["أحد","اثنين","ثلاثاء","أربعاء","خميس","جمعة","سبت"].map(function (d) { return '<div class="calhead">' + d + "</div>"; }).join("");
      monthGrid(anchor).forEach(function (c) {
        var list = map[c.iso] || [];
        html += '<a class="calcell' + (c.inMonth ? "" : " dim") + (c.iso === today() ? " today" : "") + '" href="#/day/' + c.iso + '">' +
          '<span class="cn">' + ar(c.day) + "</span>" +
          (list.length ? '<span class="cc">' + ar(list.length) + "</span>" : "") +
          '<span class="cdots">' + list.slice(0, 3).map(function (p) {
            var st = STATUS[p.status] || STATUS.new;
            return '<i class="dot ' + (st.c === "ok" ? "ok" : st.c === "no" ? "no" : "") + '"></i>';
          }).join("") + "</span></a>";
      });
      html += "</div>";
    } else if (CAL.view === "week") {
      var base = new Date(anchor + "T00:00:00");
      var start = new Date(base.getFullYear(), base.getMonth(), base.getDate() - base.getDay());
      html += '<div class="weekgrid">';
      for (var i = 0; i < 7; i++) {
        var d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
        var iso = isoOf(d), list = map[iso] || [];
        html += '<div class="weekcol' + (iso === today() ? " today" : "") + '"><div class="whead"><b>' + esc(fmtShort(iso)) + "</b><span>" + ar(list.length) + "</span></div>" +
          list.map(function (p) { return '<a class="wev" href="#/day/' + iso + '">' + esc((p.title || "منشور").slice(0, 22)) + "</a>"; }).join("") +
          '<a class="wev add" href="#/day/' + iso + '">+</a></div>';
      }
      html += "</div>";
    } else {
      var list = map[anchor] || [];
      html += '<div class="posts">' + (list.length ? list.map(postCard).join("") : '<div class="empty"><b>مفيش منشورات اليوم ده</b></div>') + "</div>";
    }
    app.innerHTML = html;
  }
  function calNav(dir) {
    var a = calAnchor().split("-"), d = new Date(+a[0], +a[1] - 1, +a[2]);
    if (CAL.view === "month") d = new Date(d.getFullYear(), d.getMonth() + (+dir), 1);
    else if (CAL.view === "week") d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7 * (+dir));
    else d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + (+dir));
    CAL.anchor = isoOf(d); render();
  }

  /* ---------- نقل المواعيد ---------- */
  function movePost(pid) {
    var p = byId(state.posts, pid); if (!p) return;
    var time = p.scheduled_at ? p.scheduled_at.slice(11, 16) : "12:00";
    modal("<h3>تغيير موعد النشر</h3><p>" + esc(p.title || "") + "</p>" +
      '<label>التاريخ</label><input type="date" id="mvDay" value="' + esc(p.day) + '">' +
      '<label>الوقت</label><input type="time" id="mvTime" value="' + esc(time) + '">' +
      '<div class="actions"><button class="btn" data-close>إلغاء</button><button class="btn primary" id="mvSave">حفظ</button></div>');
    document.getElementById("mvSave").addEventListener("click", function () {
      var d = document.getElementById("mvDay").value, t = document.getElementById("mvTime").value || "12:00";
      if (!d) { toast("اختار التاريخ", true); return; }
      sb.from("posts").update({ day: d, scheduled_at: d + "T" + t + ":00+02:00", updated_at: new Date().toISOString() }).eq("id", pid).then(function (r) {
        if (r.error) { toast("مش قادر أحفظ، جرب تاني", true); return; }
        closeModal(); toast("اتغيّر الموعد"); loadAll().then(render);
      });
    });
  }
  function bulkMove(ids) {
    if (!ids.length) { toast("اختار منشورات الأول", true); return; }
    modal("<h3>نقل " + ar(ids.length) + " منشور</h3>" +
      '<label>التاريخ الجديد</label><input type="date" id="bmDay" value="' + esc(today()) + '">' +
      '<label>الوقت</label><input type="time" id="bmTime" value="12:00">' +
      '<div class="actions"><button class="btn" data-close>إلغاء</button><button class="btn primary" id="bmSave">نقل</button></div>');
    document.getElementById("bmSave").addEventListener("click", function () {
      var d = document.getElementById("bmDay").value, t = document.getElementById("bmTime").value || "12:00";
      if (!d) { toast("اختار التاريخ", true); return; }
      sb.from("posts").update({ day: d, scheduled_at: d + "T" + t + ":00+02:00", updated_at: new Date().toISOString() }).in("id", ids).then(function (r) {
        if (r.error) { toast("مش قادر أنقل، جرب تاني", true); return; }
        state.postSel = {}; state.pickPosts = false; closeModal();
        toast("اتنقل " + ar(ids.length) + " منشور"); loadAll().then(render);
      });
    });
  }

  /* ---------- الحملات ---------- */
  function viewCampaigns() {
    var camps = state.campaigns.filter(function (c) { return !c.deleted_at; });
    var html = '<div class="page-head"><div class="grow"><h1>الحملات الإعلانية</h1><p>' + ar(camps.length) + " حملة</p></div>" +
      (state.admin ? '<button class="btn primary sm" data-act="newCampaign">➕ حملة جديدة</button>' : "") + "</div>";
    if (!camps.length) { app.innerHTML = html + '<div class="empty"><b>مفيش حملات لسه</b>اعمل حملة واربط بيها التصميمات.</div>'; return; }
    html += '<div class="grid prods">' + camps.map(function (c) {
      var posts = livePosts().filter(function (p) { return p.campaign_id === c.id; });
      var ok = posts.filter(function (p) { return p.status === "approved" || p.status === "published"; }).length;
      return '<a class="card camp" href="#/c/' + c.id + '"><div class="body">' +
        "<h3>" + esc(c.name) + "</h3>" +
        '<div class="meta">' + esc([c.starts_on, c.ends_on].filter(Boolean).join(" ← ")) + "</div>" +
        '<div class="row" style="margin-top:8px"><span class="chip">' + ar(posts.length) + " منشور</span><span class=\"chip ok\">" + ar(ok) + " معتمد</span></div>" +
        (c.goal ? '<div class="pmeta" style="margin-top:6px">' + esc(c.goal) + "</div>" : "") +
        "</div></a>";
    }).join("") + "</div>";
    app.innerHTML = html;
  }
  function newCampaign() {
    modal("<h3>حملة جديدة</h3>" +
      '<label>اسم الحملة</label><input id="cpName" placeholder="مثال: حملة رمضان">' +
      '<label>الهدف</label><input id="cpGoal" placeholder="مثال: زيادة أوردرات الكحك">' +
      '<label>من تاريخ</label><input type="date" id="cpFrom">' +
      '<label>إلى تاريخ</label><input type="date" id="cpTo">' +
      '<div class="actions"><button class="btn" data-close>إلغاء</button><button class="btn primary" id="cpSave">إنشاء</button></div>');
    document.getElementById("cpSave").addEventListener("click", function () {
      var name = document.getElementById("cpName").value.trim();
      if (!name) { toast("اكتب اسم الحملة", true); return; }
      sb.from("campaigns").insert({
        name: name,
        goal: document.getElementById("cpGoal").value.trim() || null,
        starts_on: document.getElementById("cpFrom").value || null,
        ends_on: document.getElementById("cpTo").value || null
      }).then(function (r) {
        if (r.error) { toast("مش قادر أعمل الحملة، جرب تاني", true); return; }
        closeModal(); toast("اتعملت الحملة"); loadAll().then(render);
      });
    });
  }
  function viewCampaign(id) {
    var c = byId(state.campaigns, id);
    if (!c) { app.innerHTML = '<div class="empty"><b>الحملة مش موجودة</b><a class="btn sm" href="#/campaigns">رجوع</a></div>'; return; }
    var posts = livePosts().filter(function (p) { return p.campaign_id === c.id; });
    var st = {};
    posts.forEach(function (p) { st[p.status] = (st[p.status] || 0) + 1; });
    var html = '<div class="page-head"><div class="grow"><h1>' + esc(c.name) + "</h1><p>" + esc([c.starts_on, c.ends_on].filter(Boolean).join(" ← ") || "بدون تواريخ") + "</p></div>" +
      '<a class="btn sm" href="#/campaigns">كل الحملات</a></div>';
    if (c.goal) html += '<div class="card" style="padding:12px;margin-bottom:12px"><b style="font-size:13px">الهدف:</b> ' + esc(c.goal) + "</div>";
    html += '<div class="grid stats">' + stat(posts.length, "منشور في الحملة") +
      stat(posts.filter(function (p) { return p.status === "approved" || p.status === "published"; }).length, "معتمد/منشور") +
      stat(posts.filter(function (p) { return p.status === "needs_edit"; }).length, "يحتاج تعديل") + "</div>";
    if (state.admin) html += '<div class="filterbar" style="margin-top:12px"><button class="btn sm primary" data-act="linkPosts" data-id="' + c.id + '">➕ ضم منشورات للحملة</button>' +
      '<button class="btn sm danger" data-act="delCampaign" data-id="' + c.id + '">حذف الحملة</button></div>';
    html += '<div class="section-title">محتوى الحملة</div>';
    html += '<div class="posts">' + (posts.length ? posts.map(postCard).join("") : '<div class="empty"><b>مفيش محتوى لسه</b></div>') + "</div>";
    app.innerHTML = html;
  }
  function linkPosts(cid) {
    var free = livePosts().filter(function (p) { return p.campaign_id !== cid; });
    modal("<h3>ضم منشورات للحملة</h3><p>اختار المنشورات اللي تنضم.</p>" +
      '<div class="picklist">' + (free.length ? free.map(function (p) {
        return '<label class="pickrow"><input type="checkbox" value="' + p.id + '"> <span>' + esc((p.title || "منشور") + " — " + p.day) + "</span></label>";
      }).join("") : '<div class="empty">كل المنشورات مضمومة خلاص</div>') + "</div>" +
      '<div class="actions"><button class="btn" data-close>إلغاء</button><button class="btn primary" id="lkSave">ضم</button></div>');
    document.getElementById("lkSave").addEventListener("click", function () {
      var ids = Array.prototype.slice.call(modalRoot.querySelectorAll(".picklist input:checked")).map(function (i) { return i.value; });
      if (!ids.length) { toast("اختار منشور واحد على الأقل", true); return; }
      sb.from("posts").update({ campaign_id: cid }).in("id", ids).then(function (r) {
        if (r.error) { toast("حصلت مشكلة، جرب تاني", true); return; }
        closeModal(); toast("اتضم " + ar(ids.length) + " منشور"); loadAll().then(render);
      });
    });
  }
  function delCampaign(id) {
    modal("<h3>حذف الحملة</h3><p>المنشورات مش هتتمسح، بس هتخرج من الحملة.</p>" +
      '<div class="actions"><button class="btn" data-close>إلغاء</button><button class="btn danger" id="dcOk">حذف</button></div>');
    document.getElementById("dcOk").addEventListener("click", function () {
      sb.from("campaigns").update({ deleted_at: new Date().toISOString() }).eq("id", id).then(function () {
        return sb.from("posts").update({ campaign_id: null }).eq("campaign_id", id);
      }).then(function () { closeModal(); toast("اتمسحت"); navigate("#/campaigns"); loadAll().then(render); });
    });
  }

  /* ---------- الإشعارات ---------- */
  function unreadCount() { return state.notifs.filter(function (n) { return !n.read_at; }).length; }
  function refreshBell() {
    var b = document.getElementById("bellBtn"); if (!b) return;
    var n = unreadCount();
    b.innerHTML = "🔔" + (n ? '<i class="badge-n">' + ar(n) + "</i>" : "");
  }
  function viewNotifications() {
    var list = state.notifs.slice(0, 200);
    var html = '<div class="page-head"><div class="grow"><h1>الإشعارات</h1><p>' + ar(unreadCount()) + " غير مقروء</p></div>" +
      (state.admin && unreadCount() ? '<button class="btn sm" data-act="readAll">تحديد الكل كمقروء</button>' : "") + "</div>";
    var t = today();
    var todayPosts = livePosts().filter(function (p) { return p.day === t; });
    if (todayPosts.length) {
      html += '<div class="card" style="padding:12px;margin-bottom:12px"><b>📅 منشور النهاردة</b><div class="pmeta">' + ar(todayPosts.length) + " منشور مجدول النهاردة</div></div>";
    }
    if (!list.length) { app.innerHTML = html + '<div class="empty"><b>مفيش إشعارات</b></div>'; return; }
    html += list.map(function (n) {
      var link = n.ref_type === "post" ? "#/calendar" : "#/gallery";
      return '<div class="notif' + (n.read_at ? "" : " unread") + '">' +
        '<div class="ntxt"><b>' + esc(n.title) + "</b><span>" + esc(n.body || "") + "</span>" +
        '<i>' + esc((n.created_at || "").slice(0, 16).replace("T", " ")) + "</i></div>" +
        (state.admin && !n.read_at ? '<button class="btn sm" data-act="readOne" data-id="' + n.id + '">مقروء</button>' : "") +
        "</div>";
    }).join("");
    app.innerHTML = html;
  }
  function markRead(id) {
    sb.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id).then(function () {
      var n = byId(state.notifs, id); if (n) n.read_at = new Date().toISOString();
      refreshBell(); render();
    });
  }
  function markAllRead() {
    var ids = state.notifs.filter(function (n) { return !n.read_at; }).map(function (n) { return n.id; });
    if (!ids.length) return;
    sb.from("notifications").update({ read_at: new Date().toISOString() }).in("id", ids).then(function () {
      state.notifs.forEach(function (n) { n.read_at = n.read_at || new Date().toISOString(); });
      refreshBell(); render();
    });
  }

  /* ---------- استبدال صورة ---------- */
  var replaceFor = null;
  function replaceAsset(aid) {
    var a = byId(state.assets, aid); if (!a) return;
    replaceFor = a;
    picker.value = "";
    picker.accept = "image/jpeg,image/png,image/webp";
    picker.click();
  }
  picker.addEventListener("change", function () {
    if (!replaceFor) return;
    var f = (picker.files || [])[0];
    var a = replaceFor; replaceFor = null;
    if (!f) return;
    toast("بيستبدل الصورة…");
    uploadOne(f, function () {}).then(function (r) {
      var oldPath = a.storage_path;
      return makeThumb(f).then(function (blob) {
        if (!blob) return r.url;
        return uploadBlob(blob, thumbPathFor(r.path), blob.type || "image/webp").catch(function () { return r.url; });
      }).then(function (thumbUrl) {
      return sb.from("assets").update({
        storage_path: r.path, public_url: r.url, thumb_url: thumbUrl, size_bytes: f.size,
        mime_type: f.type, original_name: f.name
      }).eq("id", a.id).then(function (res) {
        if (res.error) throw res.error;
        if (oldPath) {
          sb.storage.from(CFG.bucket).remove([oldPath]).catch(function () {});
        }
        toast("اتستبدلت — نفس المكان والبيانات");
        return loadAll().then(render);
      });
      });
    }).catch(function (e) { toast("مش قادر أستبدل الملف، جرب تاني", true); });
  });


  /* ---------- الصور المصغرة ---------- */
  function makeThumb(file) {
    return new Promise(function (resolve) {
      try {
        if (/^image\//.test(file.type)) {
          var img = new Image();
          img.onload = function () {
            var w = Math.min(520, img.naturalWidth || 520);
            var h = Math.round((img.naturalHeight || 520) * (w / (img.naturalWidth || 520)));
            var c = document.createElement("canvas"); c.width = w; c.height = h;
            c.getContext("2d").drawImage(img, 0, 0, w, h);
            c.toBlob(function (b) { resolve(b); }, "image/webp", 0.72);
          };
          img.onerror = function () { resolve(null); };
          img.src = URL.createObjectURL(file);
        } else if (/^video\//.test(file.type)) {
          var v = document.createElement("video");
          v.preload = "metadata"; v.muted = true; v.playsInline = true;
          var done = false;
          v.onloadeddata = function () { try { v.currentTime = Math.min(1, (v.duration || 2) / 2); } catch (e) {} };
          v.onseeked = function () {
            if (done) return; done = true;
            var vw = v.videoWidth || 390, vh = v.videoHeight || 700;
            var w = Math.min(520, vw), h = Math.round(vh * (w / vw));
            var c = document.createElement("canvas"); c.width = w; c.height = h;
            c.getContext("2d").drawImage(v, 0, 0, w, h);
            c.toBlob(function (b) { resolve(b); }, "image/jpeg", 0.8);
          };
          v.onerror = function () { resolve(null); };
          setTimeout(function () { if (!done) { done = true; resolve(null); } }, 8000);
          v.src = URL.createObjectURL(file);
        } else resolve(null);
      } catch (e) { resolve(null); }
    });
  }
  function uploadBlob(blob, path, mime) {
    return new Promise(function (resolve, reject) {
      var token = state.session && state.session.access_token;
      var xhr = new XMLHttpRequest();
      xhr.open("POST", CFG.supabaseUrl + "/storage/v1/object/" + CFG.bucket + "/" + path);
      xhr.setRequestHeader("Authorization", "Bearer " + token);
      xhr.setRequestHeader("apikey", CFG.supabaseAnonKey);
      xhr.setRequestHeader("Content-Type", mime);
      xhr.setRequestHeader("x-upsert", "true");
      xhr.onload = function () { (xhr.status >= 200 && xhr.status < 300) ? resolve(CFG.supabaseUrl + "/storage/v1/object/public/" + CFG.bucket + "/" + path) : reject(new Error("thumb " + xhr.status)); };
      xhr.onerror = function () { reject(new Error("thumb")); };
      xhr.send(blob);
    });
  }
  function thumbPathFor(filePath) { return "thumbs/" + filePath.replace(/^uploads\//, "u/").replace(/\.[a-z0-9]+$/i, "") + ".webp"; }

  /* ---------- سلة مهملات المنشورات + الأرشيف ---------- */
  function archiveCutoff() {
    var d = new Date(); d.setDate(d.getDate() - 60);
    return isoOf(d);
  }
  function assetDate(a) {
    var d = null;
    for (var i = 0; i < state.posts.length; i++) {
      var p = state.posts[i];
      if (p.asset_id === a.id && p.day && (!d || p.day > d)) d = p.day;
    }
    return d || (a.created_at || "").slice(0, 10);
  }
  function isArchived(a) { return assetDate(a) < archiveCutoff(); }
  function viewArchive() {
    var list = liveAssets().filter(isArchived);
    var html = '<div class="page-head"><div class="grow"><h1>الأرشيف</h1><p>' + ar(list.length) + " ملف أقدم من ٦٠ يوم</p></div>" +
      '<a class="btn sm" href="#/gallery">المكتبة</a></div>';
    html += list.length ? '<div class="grid assets">' + list.map(assetCard).join("") + "</div>"
      : '<div class="empty"><b>الأرشيف فاضي</b>أي محتوى أقدم من ٦٠ يوم بينتقل هنا تلقائيًا، ويرجع للمكتبة في أي وقت.</div>';
    app.innerHTML = html;
  }
  function delPost(pid) {
    var p = byId(state.posts, pid); if (!p) return;
    modal("<h3>حذف المنشور</h3><p>" + esc(p.title || "") + "</p><p>هينتقل لسلة المهملات وتقدر ترجعه.</p>" +
      '<div class="actions"><button class="btn" data-close>إلغاء</button><button class="btn danger" id="dpOk">🗑 حذف</button></div>');
    document.getElementById("dpOk").addEventListener("click", function () {
      sb.from("posts").update({ deleted_at: new Date().toISOString() }).eq("id", pid).then(function (r) {
        if (r.error) { toast("مش قادر أحذف المنشور، جرب تاني", true); return; }
        closeModal(); toast("المنشور في سلة المهملات"); loadAll().then(render);
      });
    });
  }
  function restorePost(pid) {
    sb.from("posts").update({ deleted_at: null }).eq("id", pid).then(function (r) {
      if (r.error) { toast("مش قادر أرجّع المنشور، جرب تاني", true); return; }
      toast("رجعت المنشور"); loadAll().then(render);
    });
  }
  function purgePost(pid) {
    modal("<h3>حذف نهائي</h3><p>المنشور هيتشال من قاعدة البيانات نهائي ومش هينفع ترجعه.</p>" +
      '<div class="actions"><button class="btn" data-close>إلغاء</button><button class="btn danger" id="ppOk">حذف نهائي</button></div>');
    document.getElementById("ppOk").addEventListener("click", function () {
      sb.from("posts").delete().eq("id", pid).then(function (r) {
        if (r.error) { toast("مش قادر أحذف نهائي، جرب تاني", true); return; }
        closeModal(); toast("اتشال نهائي"); loadAll().then(render);
      });
    });
  }

  /* ---------- البدء ---------- */
  loadAll().then(render).catch(function (e) {
    app.innerHTML = '<div class="empty"><b>مش قادر أحمّل البيانات</b>اتأكد من النت وجرب تاني.<br><button class="btn sm" onclick="location.reload()">إعادة المحاولة</button></div>';
  });
  render();
})();
