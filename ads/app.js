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
  var state = { products: [], assets: [], posts: [], notes: [], session: null, admin: false, loading: true, sel: {}, pickMode: false, upload: null };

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
      sb.from("review_notes").select("*").order("created_at", { ascending: false })
    ]).then(function (res) {
      if (res[0].error) throw res[0].error;
      state.products = res[0].data || [];
      state.assets = res[1].data || [];
      state.posts = res[2].data || [];
      state.notes = res[3].data || [];
      state.loading = false;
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
  function viewGallery() {
    var q = (searchInput.value || "").trim();
    var f = (location.hash.split("?f=")[1] || "").split("&")[0];
    var list = liveAssets();
    if (f === "designs") list = list.filter(function (a) { return a.source === "legacy" || a.batch; });
    if (f === "videos") list = list.filter(function (a) { return a.kind === "video"; });
    if (q) list = list.filter(function (a) {
      var prod = a.product_id ? byId(state.products, a.product_id) : null;
      return ((a.title || "") + " " + (a.original_name || "") + " " + (prod ? prod.name_ar : "")).toLowerCase().indexOf(q.toLowerCase()) >= 0;
    });
    var sel = Object.keys(state.sel).length;
    var html = '<div class="page-head"><div class="grow"><h1>مكتبة الصور</h1><p>' + ar(list.length) + " ملف</p></div>" +
      (state.admin ? '<button class="btn primary sm" data-act="upload" data-pid="">⬆ رفع صور</button>' : "") + "</div>";
    html += '<div class="row" style="display:flex;gap:7px;margin-bottom:12px;flex-wrap:wrap">' +
      chipLink("الكل", "#/gallery", !f) + chipLink("التصميمات", "#/gallery?f=designs", f === "designs") +
      chipLink("الفيديوهات", "#/gallery?f=videos", f === "videos") + "</div>";
    if (state.admin) {
      html += '<div class="row" style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap">' +
        '<button class="btn sm ' + (state.pickMode ? "primary" : "") + '" data-act="pickMode">☑ اختيار متعدد</button>' +
        (state.pickMode ? '<button class="btn sm danger" data-act="deleteSel" data-pid="">🗑 حذف المحدد (' + ar(sel) + ")</button>" : "") + "</div>";
    }
    html += list.length ? '<div class="grid assets">' + list.map(assetCard).join("") + "</div>" : '<div class="empty"><b>مفيش نتائج</b></div>';
    app.innerHTML = html;
  }
  function chipLink(t, href, on) { return '<a class="chip' + (on ? " gold" : "") + '" href="' + href + '">' + esc(t) + "</a>"; }

  function assetCard(a) {
    var sel = !!state.sel[a.id];
    var prod = a.product_id ? byId(state.products, a.product_id) : null;
    var h = '<article class="asset' + (sel ? " selected" : "") + '" data-id="' + a.id + '">';
    if (state.admin && state.pickMode) h += '<div class="pick" data-act="toggleSel" data-id="' + a.id + '">' + (sel ? "✓" : "") + "</div>";
    h += '<div class="media" data-act="zoom" data-id="' + a.id + '">' +
      '<img loading="lazy" decoding="async" src="' + esc(thumb(a)) + '" alt="' + esc(a.title || "") + '">' +
      (a.kind === "video" ? '<span class="vid">▶</span>' : "") + "</div>";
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
    if (p.campaign) meta.push(p.campaign);
    if (p.created_at) meta.push("أُضيف " + fmtShort(p.created_at.slice(0, 10)));
    if (p.scheduled_at) meta.push("النشر " + fmtShort(p.scheduled_at.slice(0, 10)));
    var h = '<article class="post" data-id="' + p.id + '">';
    if (a) {
      h += '<div class="pmedia" data-act="zoomAsset" data-id="' + a.id + '">' +
        '<img loading="lazy" decoding="async" src="' + esc(a.thumb_url || a.public_url) + '" alt="">' +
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
    if (a) h += '<button class="btn sm" data-act="download" data-id="' + a.id + '">⬇ الملف</button>';
    if (a) h += '<button class="btn sm" data-act="zoomAsset" data-id="' + a.id + '">' + (a.kind === "video" ? "▶ تشغيل" : "🔍 تكبير") + "</button>";
    h += "</div></div></article>";
    return h;
  }

  /* ---------- حالات وملاحظات ---------- */
  function setStatus(pid, st) {
    if (!state.admin) return;
    sb.from("posts").update({ status: st, updated_at: new Date().toISOString() }).eq("id", pid).then(function (r) {
      if (r.error) { toast("فشل تحديث الحالة", true); return; }
      var p = byId(state.posts, pid); if (p) p.status = st;
      toast("الحالة: " + (STATUS[st] || {}).t); render();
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
        if (r.error) { toast("فشل حفظ الملاحظة", true); return; }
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
      if (r.error) { toast("فشل الحذف", true); return; }
      toast("اتمسحت"); loadAll().then(render);
    });
  }
  function toggleFav(aid) {
    var a = byId(state.assets, aid); if (!a) return;
    var v = !a.is_favorite;
    sb.from("assets").update({ is_favorite: v }).eq("id", aid).then(function (r) {
      if (r.error) { toast("فشل", true); return; }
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
        if (r.error) { toast("فشل الحفظ", true); return; }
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
      '<input type="date" id="dayFrom" value="' + esc(DAYF.from) + '" aria-label="من تاريخ">' +
      '<input type="date" id="dayTo" value="' + esc(DAYF.to) + '" aria-label="إلى تاريخ">' +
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
  function chipBtn(t, k, v, on) {
    return '<button class="chip' + (on ? " gold" : "") + '" data-act="dayFilter" data-k="' + k + '" data-v="' + esc(v) + '">' + esc(t) + "</button>";
  }

  function viewDay(date) {
    var list = livePosts().filter(function (p) { return p.day === date; });
    var html = '<div class="page-head"><div class="grow"><h1>' + esc(fmtDay(date)) + "</h1><p>" + ar(list.length) + " منشور</p></div>" +
      '<a class="btn sm" href="#/days">كل الأيام</a></div>';
    html += list.length ? '<div class="posts">' + list.map(function (p) { return postCard(p); }).join("") + "</div>"
      : '<div class="empty"><b>مفيش شغل في اليوم ده</b>اليوم فاضي في قاعدة البيانات.</div>';
    app.innerHTML = html;
  }

  /* ---------- سلة المهملات ---------- */
  function viewTrash() {
    if (!state.admin) { app.innerHTML = '<div class="empty"><b>سلة المهملات للإدارة</b><a class="btn sm" href="#/login">دخول</a></div>'; return; }
    var list = state.assets.filter(function (a) { return !!a.deleted_at; });
    var html = '<div class="page-head"><div class="grow"><h1>سلة المهملات</h1><p>' + ar(list.length) + " ملف محذوف</p></div></div>";
    if (!list.length) { app.innerHTML = html + '<div class="empty"><b>السلة فاضية</b>أي صورة تحذفها هتظهر هنا وتقدر ترجعها.</div>'; return; }
    html += '<div class="grid assets">' + list.map(function (a) {
      return '<article class="asset" data-id="' + a.id + '">' +
        '<div class="media"><img loading="lazy" src="' + esc(thumb(a)) + '" alt=""><span class="vid" style="background:rgba(0,0,0,.45)">🗑</span></div>' +
        '<div class="cap"><b>' + esc(a.title || a.original_name || "") + "</b></div>" +
        '<div style="padding:0 9px 10px"><button class="btn sm primary" data-act="restore" data-id="' + a.id + '">↩ استرجاع</button></div></article>';
    }).join("") + "</div>";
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
    upState = { pid: pid || (state.products[0] && state.products[0].id), files: [] };
    modal('<h3>رفع صور</h3><p>اختار صور من معرض الموبايل. JPG أو PNG أو WEBP، وكذا صورة مرة واحدة.</p>' +
      '<label>التصنيف</label><select id="upProd">' + opts + "</select>" +
      '<div class="previews" id="upPrev"></div>' +
      '<div class="actions"><button class="btn" data-close>إلغاء</button><button class="btn" id="upPick">📷 اختيار صور</button>' +
      '<button class="btn primary" id="upGo" disabled>ارفع</button></div>' +
      '<div class="note" id="upNote">الحجم الأقصى للصورة ٥٠ ميجا. الرفع بيتم على طول والتقدم بيظهر تحت كل صورة.</div>');
    document.getElementById("upProd").addEventListener("change", function () { upState.pid = this.value; });
    document.getElementById("upPick").addEventListener("click", function () { picker.value = ""; picker.click(); });
    document.getElementById("upGo").addEventListener("click", startUpload);
  }
  picker.addEventListener("change", function () {
    if (!upState) return;
    upState.files = Array.prototype.slice.call(picker.files || []).filter(function (f) {
      return /^image\//.test(f.type) && /jpeg|jpg|png|webp/.test(f.type);
    });
    var box = document.getElementById("upPrev");
    if (!box) return;
    box.innerHTML = upState.files.map(function (f, i) {
      return '<div class="pv" id="pv' + i + '"><img src="' + URL.createObjectURL(f) + '" alt=""><div class="bar"><i></i></div></div>';
    }).join("");
    var go = document.getElementById("upGo");
    if (go) { go.disabled = !upState.files.length; go.textContent = "ارفع (" + ar(upState.files.length) + ")"; }
    var note = document.getElementById("upNote");
    if (note && !upState.files.length) note.textContent = "الصيغ المسموحة JPG/PNG/WEBP بس.";
  });

  function extOf(name, type) {
    var m = /\.([a-z0-9]+)$/i.exec(name || "");
    if (m) return m[1].toLowerCase();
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
          return sb.from("assets").insert({
            product_id: pid || null, kind: "image", storage_path: r.path, public_url: r.url,
            thumb_url: r.url, title: f.name.replace(/\.[a-z0-9]+$/i, ""), original_name: f.name,
            mime_type: f.type, size_bytes: f.size, source: "upload"
          }).then(function (res) {
            if (res.error) throw res.error;
            done++;
            if (pv) { var ok = document.createElement("div"); ok.className = "ok"; ok.textContent = "✓"; pv.appendChild(ok); }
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
        if (r.error) { toast("فشل الحذف: " + r.error.message, true); return; }
        state.sel = {}; closeModal();
        toast("تم الحذف — تقدر ترجعه من سلة المهملات");
        loadAll().then(render);
      });
    });
  }
  function restore(id) {
    sb.from("assets").update({ deleted_at: null, deleted_by: null }).eq("id", id).then(function (r) {
      if (r.error) { toast("فشل الاسترجاع", true); return; }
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
      '<div class="actions" style="margin-top:8px"><button class="btn" id="edCover">⭐ خليها غلاف التصنيف</button>' +
      '<button class="btn" id="edDown">⬇ تنزيل</button></div>' +
      '<div class="actions" style="margin-top:8px"><button class="btn danger" id="edDel">🗑 حذف الصورة</button></div>');
    document.getElementById("edSave").addEventListener("click", function () {
      var t = document.getElementById("edTitle").value.trim();
      var pid = document.getElementById("edProd").value || null;
      sb.from("assets").update({ title: t || null, product_id: pid }).eq("id", id).then(function (r) {
        if (r.error) { toast("فشل الحفظ", true); return; }
        closeModal(); toast("تم الحفظ"); loadAll().then(render);
      });
    });
    document.getElementById("edCover").addEventListener("click", function () {
      if (!a.product_id) { toast("اختار التصنيف الأول واحفظ", true); return; }
      sb.from("products").update({ cover_asset_id: a.id }).eq("id", a.product_id).then(function (r) {
        if (r.error) { toast("فشل", true); return; }
        closeModal(); toast("بقت غلاف التصنيف"); loadAll().then(render);
      });
    });
    document.getElementById("edDown").addEventListener("click", function () { download(a); });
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
        if (r.error) { toast("فشل: " + r.error.message, true); return; }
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
        if (r.error) { toast("فشل", true); return; }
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
    if (act === "dayFilter") { DAYF[el.getAttribute("data-k")] = el.getAttribute("data-v"); render(); return; }
    if (act === "dayReset") { DAYF = { type: "", status: "", from: "", to: "" }; render(); return; }
    if (act === "moreCap") {
      var capEl = document.getElementById("cap-" + id);
      if (capEl) {
        var open = capEl.classList.toggle("clamp");
        el.textContent = open ? "اقرأ المزيد" : "أقل";
      }
      return;
    }
  });

  /* ---------- البدء ---------- */
  loadAll().then(render).catch(function (e) {
    app.innerHTML = '<div class="empty"><b>مشكلة في تحميل البيانات</b>' + esc(e.message || "") + '<br><button class="btn sm" onclick="location.reload()">إعادة المحاولة</button></div>';
  });
  render();
})();
