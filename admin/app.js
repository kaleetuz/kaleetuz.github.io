/* Kaleet Admin — boshqaruv paneli.
   Barcha ma'lumot Supabase'dagi admin_* funksiyalaridan olinadi (supabase/admin.sql).
   Har bir funksiya chaqiruvchi admin ekanini serverda tekshiradi. */
(function () {
  "use strict";

  var CFG = {
    url: "https://mbtswvehjtmcheocgosf.supabase.co",
    key: "sb_publishable_ZVv4y53suvbbAI7UXZdwTw_kkvlGnTm",
    loginDomain: "admin.kaleet.uz"
  };
  var SK = "kaleet.admin.session", TK = "kaleet.admin.theme";
  var S = load(SK), ME = null, NAVC = {}, REFRESH = null;
  var root = document.getElementById("root");

  /* ---------- yordamchilar ---------- */
  function load(k) { try { return JSON.parse(localStorage.getItem(k) || "null") } catch (e) { return null } }
  function save(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function num(n) { n = Number(n) || 0; return n.toLocaleString("ru-RU").replace(/ /g, " ") }
  function pct(a, b) { return b ? Math.round(a / b * 100) : 0 }
  function pad(n) { return (n < 10 ? "0" : "") + n }
  function dt(s) {
    if (!s) return "—"; var d = new Date(s);
    return pad(d.getDate()) + "." + pad(d.getMonth() + 1) + "." + d.getFullYear() + ", " + pad(d.getHours()) + ":" + pad(d.getMinutes());
  }
  function dOnly(s) { if (!s) return "—"; var d = new Date(s); return pad(d.getDate()) + "." + pad(d.getMonth() + 1) + "." + d.getFullYear() }
  function ago(s) {
    if (!s) return "—"; var m = Math.round((Date.now() - new Date(s).getTime()) / 60000);
    if (m < 2) return "Hozir"; if (m < 60) return m + " daqiqa oldin";
    var h = Math.round(m / 60); if (h < 24) return h + " soat oldin";
    var d = Math.round(h / 24); if (d === 1) return "Kecha"; if (d < 7) return d + " kun oldin";
    if (d < 35) return Math.round(d / 7) + " hafta oldin"; if (d < 365) return Math.round(d / 30) + " oy oldin";
    return dOnly(s);
  }
  function ini(name, email) {
    var n = String(name || "").trim();
    if (n) { var p = n.split(/\s+/); return (p[0][0] + (p[1] ? p[1][0] : "")).toUpperCase() }
    return String(email || "?").charAt(0).toUpperCase();
  }
  /* Profil rasmi: avval harflar ko'rinadi, rasm bazadan kelgach ustiga qo'yiladi */
  /* Ilovadagi bilan bir xil: ism bosh harfi + Apple ranglaridagi gradient (rang ismga qarab, har doim bir xil);
     ism bo'lmasa — kulrang fon va odamcha belgisi */
  var AVC = [["#4a6fb5", "#1b2f5e"], ["#3e9a6e", "#14513a"], ["#5aaeff", "#0a6fe0"], ["#6fd3e8", "#1e9db8"], ["#6bdd8a", "#26a84a"], ["#ffbe5c", "#f0850a"], ["#ff7e98", "#e0304f"], ["#a5abb9", "#7d828e"]];
  var IC_USER = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20c1-4 4-6 8-6s7 2 8 6"/></svg>';
  function avCol(n) { var h = 0, i; n = String(n || "").trim().toLowerCase(); for (i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) >>> 0; return AVC[h % AVC.length] }
  function av(cls, uid, name) {
    name = String(name || "").trim();
    var c = name ? avCol(name) : AVC[7];
    return '<span class="' + cls + ' avx" style="--g1:' + c[0] + ";--g2:" + c[1] + '"' + (uid ? ' data-photo="' + esc(uid) + '"' : "") + ' aria-hidden="true">' +
      (name ? esc(Array.from(name)[0].toUpperCase()) : IC_USER) + "</span>";
  }
  var PHOTO = {}, PHOTO_OFF = false, photoBusy = false;
  function paintPhotos() {
    $$("[data-photo]").forEach(function (el) {
      var url = PHOTO[el.dataset.photo];
      if (!url || el.querySelector("img")) return;
      var im = new Image(); im.alt = ""; im.decoding = "async"; im.referrerPolicy = "no-referrer";
      im.onload = function () { el.classList.add("has-ph") };
      im.onerror = function () { im.remove(); el.classList.remove("has-ph") };
      im.src = url; el.appendChild(im);
      if (el.classList.contains("pa")) { el.title = "Rasmni kattaroq ko'rish"; el.dataset.big = url }
    });
  }
  function loadPhotos() {
    if (PHOTO_OFF || photoBusy || !S) return;
    var ids = [];
    $$("[data-photo]").forEach(function (el) { var id = el.dataset.photo; if (!(id in PHOTO) && ids.indexOf(id) < 0) ids.push(id) });
    if (!ids.length) return paintPhotos();
    photoBusy = true;
    rpc("admin_user_photos", { p_ids: ids.slice(0, 500) }).then(function (m) {
      ids.forEach(function (id) { PHOTO[id] = (m && m[id]) || "" });
    }, function (e) {
      if (/admin_user_photos|PGRST202|Could not find/.test((e.code || "") + " " + (e.message || ""))) PHOTO_OFF = true;  /* SQL hali qo'shilmagan */
    }).then(function () { photoBusy = false; paintPhotos(); if (!PHOTO_OFF) setTimeout(loadPhotos, 0) });
  }
  new MutationObserver(debounce(loadPhotos, 60)).observe(root, { childList: true, subtree: true });

  function debounce(fn, ms) { var t; return function () { var a = arguments; clearTimeout(t); t = setTimeout(function () { fn.apply(null, a) }, ms) } }
  function $(sel, el) { return (el || document).querySelector(sel) }
  function $$(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)) }

  var ROLE = { owner: "Mulk egasi", buyer: "Xaridor", realtor: "Rieltor", none: "Ko'rsatilmagan", "": "Ko'rsatilmagan" };
  var PLAT = { ios: "iOS", android: "Android", web: "Web" };
  var LANGN = { uz: "O'zbek", ru: "Rus", none: "Noma'lum" };
  var PROV = { google: "Google", phone: "Telefon (SMS)", email: "Email", apple: "Apple", telegram: "Telegram" };
  /* Telegram orqali kirganlar Supabase'da «email» bo'lib yoziladi (…@tg.kaleet.uz) — ularni Telegram deb ko'rsatamiz */
  function provOf(u) { return /@tg\.kaleet\.uz$/i.test(u.email || "") ? "telegram" : u.provider }
  var LST = { active: ["Faol", "ok"], pending: ["Moderatsiyada", "warn"], rejected: ["Rad etilgan", "bad"], archived: ["Arxivda", "mut"] };
  var RST = { "new": ["Yangi", "warn"], in_progress: ["Ko'rib chiqilmoqda", "acc"], resolved: ["Hal qilingan", "ok"], dismissed: ["Asossiz", "mut"] };
  var ACT = {
    listing_ai_approved: "AI avtomatik tasdiqladi", listing_ai_rejected: "AI avtomatik rad etdi", ai_mod_settings: "AI moderatsiya sozlamalari",
    product_grant: "Paket/tarif berildi", notif_text: "Xabar matni o'zgartirildi", notif_send: "Xabar yuborildi", min_ver: "Majburiy yangilash o'zgartirildi", role_changed: "Foydalanuvchi turi o'zgartirildi",
    user_blocked: "Bloklandi", user_unblocked: "Blokdan chiqarildi", user_warned: "Ogohlantirish berildi", note_added: "Izoh qo'shildi",
    listing_active: "E'lon faollashtirildi", listing_rejected: "E'lon rad etildi", listing_archived: "E'lon arxivlandi", listing_pending: "E'lon moderatsiyaga qaytarildi",
    report_resolved: "Shikoyat hal qilindi", report_dismissed: "Shikoyat asossiz deb topildi", report_in_progress: "Shikoyat ko'rib chiqilmoqda", report_new: "Shikoyat qayta ochildi",
    reel_live: "Reels tasdiqlandi", reel_rejected: "Reels rad etildi", reel_hidden: "Reels berkitildi", reels_settings: "Reels sozlamalari",
    listing_posted: "Kaleet Group nomidan e'lon joylandi",
    admin_role_set: "Admin roli berildi", admin_role_removed: "Admin roli olib tashlandi",
    rx_verified: "Rieltorga ✓ belgisi berildi", rx_unverified: "Rieltordan ✓ belgisi olindi", user_meta: "Manba / test belgisi o'zgartirildi"
  };
  function badge(map, k) { var v = map[k] || [k, "mut"]; return '<span class="b ' + v[1] + '">' + esc(v[0]) + "</span>" }

  var I = {
    stats: '<path d="M4 20V11M10 20V5M16 20v-6M21 20H3"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5c1.9.6 3.1 2.6 3.5 5.5"/>',
    home: '<path d="M3 10.5 12 3l9 7.5M5 9v11h14V9M10 20v-6h4v6"/>',
    reel: '<rect x="4" y="3.6" width="16" height="16.8" rx="4.8"/><path d="M10.2 8.7v6.6l5.3-3.3z"/>',
    bell: '<path d="M6 9.5a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4s2-1.500 2-6.500z"/><path d="M10 19.500a2.200 2.200 0 0 0 4 0"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>', shield: '<path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6l-8-3Z"/><path d="m9 12 2 2 4-4"/>',
    out: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>', arch: '<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8M10 12h4"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>', more: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    left: '<path d="m15 6-6 6 6 6"/>', right: '<path d="m9 6 6 6-6 6"/>',
    save: '<path d="M6.5 4h11v16.2L12 15.6l-5.5 4.6z"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    photo: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-8 8"/>',
    pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>',
    ban: '<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>',
    alert: '<path d="M12 3 2 21h20L12 3ZM12 10v5M12 18h.01"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    tag: '<path d="M3.5 12.6V4.5a1 1 0 0 1 1-1h8.1l7.9 7.9a1.4 1.4 0 0 1 0 2L13.4 20.5a1.4 1.4 0 0 1-2 0z"/><circle cx="8.3" cy="8.3" r="1.5"/>',
    money: '<rect x="3" y="6" width="18" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.5"/><path d="M6.5 9.5v5M17.5 9.5v5"/>',
    trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    map: '<path d="M9 4 3 6.5V20l6-2.5 6 2.5 6-2.5V4l-6 2.5L9 4Z"/><path d="M9 4v13.5M15 6.5V20"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>',
    ads: '<path d="M4 10v4a1 1 0 0 0 1 1h2l6 4V5L7 9H5a1 1 0 0 0-1 1Z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/>',
    sort: '<path d="M7 4v16M3.5 7.5 7 4l3.5 3.5M17 20V4M13.5 16.5 17 20l3.5-3.5"/>'
  };
  function ic(n, s) { return '<svg width="' + (s || 20) + '" height="' + (s || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[n] + "</svg>" }

  /* ---------- mavzu ---------- */
  function theme() { var t = load(TK); if (t === "dark" || t === "light") return t; return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light" }
  function applyTheme() { document.documentElement.setAttribute("data-theme", theme()) }
  function themeBtn() { return '<button class="ib" type="button" data-act="theme" aria-label="Yorug\' / qorong\'i rejim">' + ic(theme() === "dark" ? "sun" : "moon") + "</button>" }
  applyTheme();
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () { if (!load(TK)) { applyTheme(); render() } });

  /* ---------- toast va dialog ---------- */
  function toast(msg) {
    var t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); t.textContent = msg;
    document.body.appendChild(t); setTimeout(function () { t.remove() }, 3200);
  }
  function ask(o) {
    return new Promise(function (res) {
      var d = document.createElement("div"); d.className = "dlg";
      d.innerHTML = '<div class="in" role="dialog" aria-modal="true" aria-labelledby="dlg-t"><h2 id="dlg-t">' + esc(o.title) + "</h2>" +
        (o.text ? "<p>" + esc(o.text) + "</p>" : "") +
        (o.input ? '<label class="field">' + esc(o.input) + (o.single ? '<input class="aski" type="text" maxlength="' + (o.max || 300) + '" placeholder="' + esc(o.ph || "") + '" value="' + esc(o.val || "") + '">' : '<textarea maxlength="' + (o.max || 300) + '" placeholder="' + esc(o.ph || "") + '"></textarea>') + '</label>' : "") +
        (o.word ? '<label class="field"><span>Tasdiqlash uchun katta harflarda <b style="color:var(--tx)">' + esc(o.word) + '</b> deb yozing</span><input type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="' + esc(o.word) + '"></label>' : "") +
        '<div class="acts"><button class="btn soft" type="button" data-x="0">Bekor qilish</button><button class="btn ' + (o.danger ? "bad" : "pri") + '" type="button" data-x="1"' + (o.word ? " disabled" : "") + ">" + esc(o.ok || "Tasdiqlash") + "</button></div></div>";
      document.body.appendChild(d);
      var ta = $("textarea", d) || $(".aski", d), wi = o.word ? $("input", d) : null, okb = $('[data-x="1"]', d);
      (ta || wi || okb).focus();
      if (wi) wi.addEventListener("input", function () { okb.disabled = wi.value.trim() !== o.word });
      function done(v) { d.remove(); document.removeEventListener("keydown", key); res(v) }
      function key(e) { if (e.key === "Escape") done(null); else if (e.key === "Enter" && wi && !okb.disabled) done(true); else if (e.key === "Enter" && o.single && e.target === ta) { e.preventDefault(); okb.click() } }
      document.addEventListener("keydown", key);
      d.addEventListener("click", function (e) {
        if (e.target === d) return done(null);
        var x = e.target.closest("[data-x]"); if (!x) return;
        if (x.dataset.x === "0") return done(null);
        if (wi && wi.value.trim() !== o.word) { wi.focus(); return }
        var v = ta ? ta.value.trim() : true;
        if (ta && o.required && !v) { ta.focus(); return }
        done(v);
      });
    });
  }

  /* ---------- Supabase ---------- */
  function E(code, msg, status) { var e = new Error(msg || code); e.code = code; e.status = status; return e }
  function req(path, o) {
    o = o || {};
    var h = { apikey: CFG.key, "Content-Type": "application/json" };
    if (o.token) h.Authorization = "Bearer " + o.token;
    return fetch(CFG.url + path, { method: o.method || "POST", headers: h, body: o.body != null ? JSON.stringify(o.body) : undefined })
      .then(function (r) {
        return r.text().then(function (t) {
          var j = null; try { j = t ? JSON.parse(t) : null } catch (x) {}
          if (!r.ok) throw E(String((j && (j.error_code || j.message || j.code || j.error)) || "error"), String((j && (j.msg || j.message || j.error_description)) || ""), r.status);
          return j;
        });
      }, function () { throw E("network") });
  }
  function setSession(j) {
    S = { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at || Math.floor(Date.now() / 1000) + (j.expires_in || 3600) };
    save(SK, S);
  }
  var refreshing = null;
  function token() {
    if (!S) return Promise.reject(E("auth_required"));
    if (S.expires_at * 1000 - Date.now() > 60000) return Promise.resolve(S.access_token);
    if (!refreshing) refreshing = req("/auth/v1/token?grant_type=refresh_token", { body: { refresh_token: S.refresh_token } })
      .then(function (j) { refreshing = null; setSession(j); return S.access_token },
            function (e) { refreshing = null; if (e.code !== "network") signOut(true); throw E("auth_required") });
    return refreshing;
  }
  function rpc(fn, args) {
    return token().then(function (t) { return req("/rest/v1/rpc/" + fn, { token: t, body: args || {} }) })
      .catch(function (e) {
        if (e.status === 401 || e.code === "not_admin" || e.code === "auth_required") { signOut(true); }
        throw e;
      });
  }
  /* VAQTINCHA: foydalanuvchining listing-photos/<id>/ papkasidagi barcha rasmlarni o'chirish */
  function purgeFiles(id) {
    function list() {
      return token().then(function (tk) { return req("/storage/v1/object/list/listing-photos", { token: tk, body: { prefix: id + "/", limit: 1000, offset: 0 } }) });
    }
    function step(n) {
      return list().then(function (a) {
        var names = (a || []).filter(function (x) { return x && x.id && x.name }).map(function (x) { return id + "/" + x.name });
        if (!names.length) return;
        if (n > 20) throw E("storage_not_empty");
        return token().then(function (tk) { return req("/storage/v1/object/listing-photos", { method: "DELETE", token: tk, body: { prefixes: names } }) })
          .then(function () { return step(n + 1) });
      });
    }
    return step(0);
  }
  function errText(e) {
    var c = e && e.code || "";
    if (c === "network") return "Internet aloqasi yo'q. Qayta urinib ko'ring.";
    if (c === "developer_only") return "Bu amal faqat dasturchi uchun.";
    if (c === "cannot_block_admin") return "Adminni bloklab bo'lmaydi.";
    if (c === "login_not_found") return "Bu login Supabase'da topilmadi. Avval foydalanuvchini yarating.";
    if (c === "cannot_remove_self") return "O'zingizni olib tashlay olmaysiz.";
    if (c === "cannot_delete_self") return "O'zingizni o'chira olmaysiz.";
    if (c === "cannot_delete_admin") return "Adminni o'chirib bo'lmaydi. Avval uni adminlar ro'yxatidan olib tashlang.";
    if (c === "storage_not_empty") return "Foydalanuvchi rasmlarini o'chirib bo'lmadi. Bazada app_update_8.sql o'rnatilganini tekshiring.";
    if (/admin_delete_user/.test(c + (e.message || ""))) return "Bazada o'chirish funksiyasi yo'q (supabase/app_update_8.sql).";
    if (/admin_stats|Could not find the function|PGRST202/.test(c + (e.message || ""))) return "Bazada admin funksiyalari hali o'rnatilmagan (supabase/admin.sql).";
    return "Xatolik yuz berdi. Qayta urinib ko'ring.";
  }
  function signOut(silent) {
    var t = S && S.access_token;
    S = null; ME = null; save(SK, null); clearInterval(REFRESH);
    if (t) req("/auth/v1/logout", { token: t }).catch(function () {});
    if (!silent) toast("Hisobdan chiqdingiz.");
    if (location.hash !== "#/login") location.hash = "#/login"; else render();
  }

  /* ---------- kirish ---------- */
  var KEYSVG = '<svg class="lgk" viewBox="20 20 1400 1466" aria-hidden="true"><path d="M77.22 122.65 L28.66 721.21 A130 130 0 0 0 66.31 823.64 L281.88 1039.21 A130 130 0 0 0 395.84 1075.40 L746.88 1015.00 A75 75 0 0 1 812.63 1035.88 L1228.78 1452.03 A75 75 0 0 0 1281.82 1474.00 L1356.86 1474.00 A50 50 0 0 0 1406.86 1424.00 L1406.86 1250.32 A75 75 0 0 0 1384.89 1197.29 L1335.46 1147.86 A30 30 0 0 0 1296.36 1144.99 L1266.01 1167.53 A30 30 0 0 1 1226.91 1164.66 L1177.91 1115.66 A20 20 0 0 1 1173.18 1094.89 L1195.43 1031.48 A30 30 0 0 0 1188.34 1000.34 L1124.60 936.60 A30 30 0 0 0 1085.50 933.73 L1053.63 957.40 A30 30 0 0 1 1014.53 954.53 L882.62 822.62 A75 75 0 0 0 816.87 801.74 L527.61 851.51 A130 130 0 0 1 413.65 815.31 L262.35 664.02 A75 75 0 0 1 240.63 604.92 L265.90 293.39 A50 50 0 0 1 311.76 247.59 L627.64 222.40 A75 75 0 0 1 686.63 244.13 L754.50 312.00 A50 50 0 0 0 801.20 325.34 L963.94 287.41 A36 36 0 0 0 981.22 226.89 L821.32 66.99 A130 130 0 0 0 719.06 29.32 L123.08 76.85 A50 50 0 0 0 77.22 122.65 Z"/><path d="M581.70 392.77 L614.23 425.30 A28 28 0 0 1 614.23 464.90 L581.70 497.43 A28 28 0 0 1 542.10 497.43 L509.57 464.90 A28 28 0 0 1 509.57 425.30 L542.10 392.77 A28 28 0 0 1 581.70 392.77 Z"/><path d="M676.20 487.27 L708.73 519.80 A28 28 0 0 1 708.73 559.40 L676.20 591.93 A28 28 0 0 1 636.60 591.93 L604.07 559.40 A28 28 0 0 1 604.07 519.80 L636.60 487.27 A28 28 0 0 1 676.20 487.27 Z"/><path d="M581.70 581.77 L614.23 614.30 A28 28 0 0 1 614.23 653.90 L581.70 686.43 A28 28 0 0 1 542.10 686.43 L509.57 653.90 A28 28 0 0 1 509.57 614.30 L542.10 581.77 A28 28 0 0 1 581.70 581.77 Z"/><path d="M487.20 487.27 L519.73 519.80 A28 28 0 0 1 519.73 559.40 L487.20 591.93 A28 28 0 0 1 447.60 591.93 L415.07 559.40 A28 28 0 0 1 415.07 519.80 L447.60 487.27 A28 28 0 0 1 487.20 487.27 Z"/></svg>';
  function loginView(err) {
    return '<div class="lg2"><div class="lgb">' + KEYSVG +
      '<p class="lgw">Kaleet</p><div class="lgr"></div><p class="lgt">Kalitimiz bir!</p>' +
      '<p class="foot lgc">© ' + new Date().getFullYear() + ' Kaleet</p>' +
      '<div class="top lgtb">' + themeBtn() + '</div></div>' +
      '<div class="lgf"><div class="top lgtf">' + themeBtn() + '</div><div class="mid"><div class="lgbox">' +
      '<div class="lgh"><h1>Kaleet</h1><span class="lgbadge">ADMIN</span></div>' +
      '<form id="lf" novalidate>' +
      '<label class="field">Login<input name="login" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" required placeholder="Loginingizni kiriting"></label>' +
      '<label class="field">Parol<span class="pw"><input name="pw" type="password" autocomplete="current-password" required placeholder="Parolingizni kiriting">' +
      '<button class="ib" type="button" data-act="pw" aria-label="Parolni ko\'rsatish">' + ic("eye") + "</button></span></label>" +
      (err ? '<div class="err" role="alert">' + esc(err) + "</div>" : "") +
      '<button class="btn pri" type="submit">Kirish</button></form>' +
      '<div class="note" role="note">' + ic("shield", 18) + "<span>Login va parolni dasturchi beradi. Ruxsatsiz urinishlar qayd etiladi.</span></div>" +
      '</div></div><p class="foot lgcm">© ' + new Date().getFullYear() + " Kaleet</p></div></div>";
  }
  function bindLogin() {
    var f = $("#lf"); if (!f) return;
    f.login.focus();
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var login = f.login.value.trim(), pw = f.pw.value;
      if (!login || !pw) { root.innerHTML = loginView("Login va parolni kiriting."); bindLogin(); return }
      var b = $("button[type=submit]", f); b.disabled = true; b.textContent = "Tekshirilmoqda…";
      var email = login.indexOf("@") > 0 ? login.toLowerCase() : login.toLowerCase() + "@" + CFG.loginDomain;
      req("/auth/v1/token?grant_type=password", { body: { email: email, password: pw } })
        .then(function (j) { setSession(j); return rpc("admin_me") })
        .then(function (me) {
          if (!me) { signOut(true); throw E("not_admin") }
          ME = me; location.hash = "#/"; render();
        })
        .catch(function (e) {
          if (S) { S = null; save(SK, null) }
          var m = e.code === "network" ? "Internet aloqasi yo'q. Qayta urinib ko'ring."
            : e.code === "not_admin" ? "Bu hisobga panelga kirish ruxsati yo'q."
            : e.status === 429 ? "Urinishlar juda ko'p. Birozdan keyin qayta urinib ko'ring."
            : e.status === 400 || /invalid/i.test(e.code + " " + e.message) ? "Login yoki parol noto'g'ri."
            : errText(e);
          root.innerHTML = loginView(m); bindLogin(); $("#lf").login.value = login;
        });
    });
  }

  /* ---------- karkas ---------- */
  function shell(active, body) {
    var dev = ME && ME.role === "developer";
    function a(id, href, icon, label, cnt) {
      return '<a href="' + href + '" data-oid="' + id + '" class="' + (active === id ? "on" : "") + '"' + (active === id ? ' aria-current="page"' : "") + ">" + ic(icon) + label +
        (cnt ? '<span class="cnt">' + num(cnt) + "</span>" : "") + "</a>";
    }
    return '<div class="app"><aside class="side">' +
      '<a class="brand" href="#/" aria-label="Kaleet Admin"><span class="bkey">' + KEYSVG + '</span><span class="bwm"><b>Kaleet</b><span class="lgbadge">ADMIN</span></span></a>' +
      '<nav class="nav" aria-label="Asosiy menyu">' +
      ordSort("nav", [["stats", "#/", "stats", "Statistika"], ["users", "#/users", "users", "Foydalanuvchilar"],
        ["listings", "#/listings", "home", "E'lonlar", (NAVC.pending || 0) + (NAVC.review || 0)], ["reels", "#/reels", "reel", "Reels", NAVC.reels], ["post", "#/post", "plus", "E'lon qo'shish"], ["reports", "#/reports", "flag", "Shikoyatlar", NAVC.reports],
        ["revenue", "#/revenue", "money", "Daromad"]].concat(dev ? [["prices", "#/prices", "tag", "Narxlar"], ["msgs", "#/msgs", "bell", "Xabarlar"], ["ads", "#/ads", "ads", "Reklama"], ["roadmap", "#/roadmap", "map", "Roadmap"], ["admins", "#/admins", "shield", "Adminlar"]] : []))
        .map(function (x) { return a(x[0], x[1], x[2], x[3], x[4]) }).join("") +
      '<button type="button" class="navord ordb" data-ord="nav" aria-label="Menyu tartibini o\'zgartirish">' + ic("sort", 18) + "<span>Tartibni o'zgartirish</span></button></nav>" +
      '<div class="me">' + av("av", "", ME && (ME.name || ME.login)) + '<span class="who"><b>' + esc(ME && (ME.name || ME.login) || "") +
      "</b><small>" + (dev ? "Dasturchi" : "Moderator") + "</small></span>" +
      '<button class="ib ghost" type="button" data-act="logout" aria-label="Chiqish">' + ic("out") + "</button></div>" +
      '</aside><main id="main">' + body + "</main>" +
      /* telefon: pastki menyu (E'lon qo'shish, Roadmap, Adminlar telefonda yo'q) */
      '<nav class="mnav" aria-label="Menyu">' + [["listings", "#/listings", "home", "E'lonlar", (NAVC.pending || 0) + (NAVC.review || 0)], ["users", "#/users", "users", "Odamlar"], ["stats", "#/", "stats", "Statistika"],
        dev ? ["ads", "#/ads", "ads", "Reklama"] : ["reports", "#/reports", "flag", "Shikoyat", NAVC.reports]].map(function (x) {
        return '<a href="' + x[1] + '" class="' + (active === x[0] || active === "user" && x[0] === "users" ? "on" : "") + '">' + ic(x[2], 22) + (x[4] ? '<i class="cnt">' + num(x[4]) + "</i>" : "") + "<span>" + x[3] + "</span></a>" }).join("") +
      '<button type="button" data-act="more" class="' + ((dev ? ["reels", "revenue", "reports"] : ["reels", "revenue"]).indexOf(active) > -1 ? "on" : "") + '">' + ic("more", 22) + "<span>Ko'proq</span></button></nav></div>";
  }
  function reloadBtn() { return '<button class="ib" type="button" data-act="reload" aria-label="Yangilash" title="Yangilash">' + ic("refresh") + "</button>" }
  function header(title, sub, extra) {
    return '<header class="hd"><div><h1>' + esc(title) + "</h1>" + (sub ? "<p>" + sub + "</p>" : "") + '</div><div class="tools">' + (extra || "") + reloadBtn() +
      '<button class="ib mob" type="button" data-act="logout" aria-label="Chiqish">' + ic("out") + "</button>" + themeBtn() + "</div></header>";
  }
  function setNavCounts(st) {
    NAVC.pending = st.listings_by_status && st.listings_by_status.pending || 0;
    NAVC.reports = st.reports_new || 0;
  }

  /* ---------- 1. Statistika ---------- */
  function statsPage() {
    root.innerHTML = shell("stats", header("Statistika", "Yuklanmoqda…") + '<div class="loading">Ma\'lumotlar olinmoqda…</div>');
    var load = function () {
      return Promise.all([rpc("admin_stats"), rpc("admin_sold_stats").catch(function () { return null }),
        rpc("admin_versions", { p_days: 30 }).catch(function () { return null }), rpc("app_min_ver").catch(function () { return undefined }), rpc("admin_activity", { p_days: ACTP }).catch(function () { return null })]).then(function (r) {
        ACT = r[4];
        if (route().name !== "stats") return;
        VMIN = r[3]; VROWS = (r[2] && r[2].rows) || [];
        setNavCounts(r[0]);
        root.innerHTML = shell("stats", statsView(r[0], r[1], r[2]));
      });
    };
    load().catch(showErr);
    clearInterval(REFRESH);
    REFRESH = setInterval(function () { if (route().name === "stats" && !document.hidden && !$(".dlg")) load().catch(function () {}) }, 30000);
  }
  function statsView(s, sold, vers) {
    var on = s.online_registered + s.online_guests, d = new Date(s.now);
    var dn = ["Yakshanba", "Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba"][d.getDay()];
    var ls = s.listings_by_status || {}, tracking = !!s.tracking_since;
    var up = function (v) { return +v ? '<span class="stup">+' + num(v) + " / 7 kun</span>" : "—" };
    var cell = function (l, v, sub) { return '<div><span class="stk">' + l + '</span><span class="stv">' + v + "</span>" + (sub ? '<span class="sts">' + sub + "</span>" : "") + "</div>" };
    var tbl = function (title, rows) {
      return '<section class="card stc"><h2>' + title + '</h2><table class="stt"><tbody>' + rows.map(function (r) {
        return "<tr><td>" + (r[3] ? '<a href="' + r[3] + '">' + r[0] + "</a>" : r[0]) + '</td><td class="v">' + r[1] + '</td><td class="c">' + (r[2] == null ? "—" : r[2]) + "</td></tr>";
      }).join("") + "</tbody></table></section>";
    };
    var dist = function (title, obj, names, total, empty) {
      var ks = Object.keys(obj || {}).sort(function (a, b) { return obj[b] - obj[a] }), mx = ks.length ? obj[ks[0]] : 1;
      return '<section class="card stc"><h2>' + title + "</h2>" + (ks.length && total ? '<table class="stt std"><tbody>' + ks.map(function (k) {
        return "<tr><td>" + esc(names[k] || k) + '</td><td class="b"><div class="stb"><span style="width:' + (obj[k] / mx * 100) + '%"></span></div></td><td class="v">' + num(obj[k]) + '</td><td class="p">' + pct(obj[k], total) + "%</td></tr>";
      }).join("") + "</tbody></table>" : empty) + "</section>";
    };
    var noTrack = '<p class="mut" style="margin:0;font-size:14px">Ilova faollik signalini yuboradigan versiya chiqqach shu yerda paydo bo\'ladi.</p>';
    var h = header("Statistika", esc(dn + ", " + dt(s.now)) + " holatiga · har 30 soniyada yangilanadi");

    /* Bugun */
    h += '<h2 class="stl">Bugun</h2><section class="card sttd" aria-label="Bugungi ko\'rsatkichlar">' +
      cell("Bugun ro'yxatdan o'tdi", num(s.users_today)) + cell("Bugun e'lon joylandi", num(s.listings_today)) +
      cell('<span class="dot pulse stdot"></span>Hozir onlayn', tracking ? num(on) : "—",
        tracking ? "<b>" + num(s.online_registered) + "</b> a'zo · <b>" + num(s.online_guests) + "</b> mehmon" : "Yangi versiyadan hisoblanadi") +
      cell("Moderatsiya kutmoqda", num(ls.pending || 0), '<a class="sky" href="#/listings?s=pending">Ko\'rib chiqish →</a>') +
      cell("Yangi shikoyatlar", num(s.reports_new), '<a class="sky" href="#/reports">Ochish →</a>') + "</section>";

    if (ACT) h += '<div id="act" class="actw">' + actView(ACT) + "</div>";

    /* Asosiy ko'rsatkichlar */
    var via = sold && sold.via_kaleet != null, vt = via ? (+sold.via_kaleet + +sold.via_other) : 0;
    h += '<h2 class="stl">Asosiy ko\'rsatkichlar</h2><div class="st3">' +
      tbl("Foydalanuvchilar", [["Jami ro'yxatdan o'tgan", num(s.users_total), up(s.users_7d)], ["Kunlik faol (DAU)", tracking ? num(s.dau) : "—"],
        ["Oylik faol (MAU)", tracking ? num(s.mau) : "—"], ["Bloklangan", num(s.users_blocked)]]) +
      tbl("E'lonlar", [["Jami", num(s.listings_total), up(s.listings_7d)], ["Faol", num(ls.active || 0), null, "#/listings?s=active"],
        ["Rad etilgan", num(ls.rejected || 0), null, "#/listings?s=rejected"], ["Arxivda", num(ls.archived || 0), null, "#/listings?s=archived"]]) +
      (sold ? tbl("Natijalar", [["Sotildi", num(sold.sold), up(sold.sold_7d)], ["Ijaraga berildi", num(sold.rented), up(sold.rented_7d)]].concat(via ? [
        ["Kaleet orqali topildi", num(sold.via_kaleet), vt ? '<span class="stup">' + Math.round(100 * sold.via_kaleet / vt) + "%</span>" : null], ["Boshqa joydan", num(sold.via_other)]] : []))
        : '<section class="card stc"><h2>Natijalar</h2><p class="mut" style="margin:0;font-size:14px">Ma\'lumot hozircha yo\'q</p></section>') + "</div>";

    /* Taqsimot */
    var plat = s.devices_by_platform || {}, pt = 0; Object.keys(plat).forEach(function (k) { pt += plat[k] });
    var lang = s.devices_by_lang || {}, lt = 0; Object.keys(lang).forEach(function (k) { lt += lang[k] });
    var ct = s.listings_total || 0, cities = s.listings_by_city || [], cobj = {}, rest = 0;
    cities.slice(0, 8).forEach(function (c) { cobj[c.city] = c.n });
    cities.slice(8).forEach(function (c) { rest += c.n });
    var noL = '<p class="mut" style="margin:0;font-size:14px">E\'lonlar hali yo\'q</p>';
    var cityT = dist("Hududlar", cobj, {}, ct, noL);
    if (rest && cities.length) cityT = cityT.replace("</tbody>", '<tr><td>Boshqalar</td><td class="b"><div class="stb"><span style="width:' + Math.min(100, rest / cities[0].n * 100) + '%"></span></div></td><td class="v">' + num(rest) + '</td><td class="p">' + pct(rest, ct) + "%</td></tr></tbody>");
    h += '<h2 class="stl">Taqsimot</h2><div class="st3">' +
      dist("Foydalanuvchi turlari", s.users_by_role, ROLE, s.users_total, '<p class="mut" style="margin:0;font-size:14px">Foydalanuvchilar hali yo\'q</p>') +
      dist("Platformalar", plat, PLAT, pt, noTrack) + dist("Interfeys tili", lang, LANGN, lt, noTrack) + "</div>" +
      '<div class="' + (vers ? "st3" : "st2") + '">' + dist("Mulk turlari", s.listings_by_category, {}, ct, noL) + cityT + (vers ? verCard(vers) : "") + "</div>";
    return h;
  }

  /* ---------- Faollik: ko'rishlar, qo'ng'iroqlar va boshqa bosishlar (app_update_64) ---------- */
  var ACT = null, ACTP = 30, ACTT = "view";
  function actDraw() { var b = $("#act"); if (b && ACT) b.innerHTML = actView(ACT) }
  function actLoad() {
    var p = ACTP; actDraw();
    rpc("admin_activity", { p_days: p }).then(function (a) { if (p === ACTP) { ACT = a; actDraw() } }).catch(function (e) { toast(errText(e)) });
  }
  function actDelta(n, p) {
    if (!p) return "";
    var d = Math.round((n - p) / p * 100);
    return d ? '<span class="' + (d > 0 ? "stup" : "stdn") + '">' + (d > 0 ? "+" : "−") + Math.abs(d) + "%</span>" : '<span class="stsm">o\'zgarmadi</span>';
  }
  function actView(a) {
    var k = function (x) { return a.now[x] || [0, 0] }, p = function (x) { return (a.prev[x] || [0])[0] }, t0 = a.since ? a.since.split("-").reverse().join(".") : "";
    var big = function (l, icn, x, w) {
      return '<div class="ack"><span class="stk">' + ic(icn, 16) + l + '</span><span class="stv">' + num(k(x)[0]) + "</span>" +
        '<span class="sts">' + actDelta(k(x)[0], p(x)) + "<span" + (w ? ' title="Har bir bosish ' + t0 + ' dan sanaladi"' : "") + ">" + (w ? "jami " + num(k(x)[1]) + " marta " + w : "ta e'lon saqlandi") + "</span></span></div>";
    };
    var cr = k("view")[0] ? k("call")[0] / k("view")[0] * 100 : 0, cp = p("view") ? p("call") / p("view") * 100 : 0, df = cr - cp;
    var h = '<div class="ach"><h2 class="stl">Faollik</h2><div class="seg" role="group" aria-label="Faollik davri">' + [[1, "Bugun"], [7, "7 kun"], [30, "30 kun"], [0, "Jami"]].map(function (x) {
      return '<button type="button" data-actp="' + x[0] + '" class="' + (ACTP === x[0] ? "on" : "") + '" aria-pressed="' + (ACTP === x[0]) + '">' + x[1] + "</button>" }).join("") + "</div></div>";
    h += '<section class="card sttd act4" aria-label="Faollik">' + big("Ko'rishlar", "eye", "view", "ochildi") + big("Qo'ng'iroqlar", "phone", "call", "bosildi") + big("Saqlashlar", "save", "save") +
      '<div class="ack"><span class="stk">Ko\'rishdan qo\'ng\'iroqqa</span><span class="stv">' + String(cr.toFixed(1)).replace(".", ",") + '%</span><span class="sts">' +
      (p("view") && Math.abs(df) >= .05 ? '<span class="' + (df > 0 ? "stup" : "stdn") + '">' + (df > 0 ? "+" : "−") + String(Math.abs(df).toFixed(1)).replace(".", ",") + "</span>" : "") + "<span>100 ta ko'rishdan " + Math.round(cr) + " tasi</span></span></div></section>";
    var row = function (l, i, r) {
      var im = kImgs({ images: [l.img] })[0];
      return '<button type="button" class="acr" data-open="' + l.id + '">' + (i ? '<b class="aci">' + i + "</b>" : "") + (im ? '<img src="' + esc(im) + '" alt="" loading="lazy">' : '<span class="acp">' + ic("photo", 18) + "</span>") +
        '<span class="act"><b>' + esc(l.title) + "</b><small>" + esc(l.price) + (l.deal === "rent" ? " / oy" : "") + (l.address ? " · " + esc(String(l.address).split(",")[0]) : "") + "</small></span>" + r + "</button>" };
    var none = function (t) { return '<p class="mut" style="margin:0;padding:12px 0 4px;border-top:1px solid var(--ln);font-size:14px">' + t + "</p>" };
    var o = ACTT;
    h += '<div class="st2"><section class="card stc"><div class="ch"><h2>Eng faol e\'lonlar</h2><div class="seg sm" role="group" aria-label="Saralash">' + [["view", "Ko'rish"], ["call", "Qo'ng'iroq"]].map(function (x) {
        return '<button type="button" data-actt="' + x[0] + '" class="' + (o === x[0] ? "on" : "") + '">' + x[1] + "</button>" }).join("") + "</div></div><div>" +
      a.top[o].map(function (l, i) { return row(l, i + 1, '<span class="acn"><span>' + ic("eye", 15) + num(l.view) + "</span><span>" + ic("phone", 15) + num(l.call) + "</span></span>") }).join("") + (a.top[o].length ? "" : none("Bu davrda hali yo'q")) + "</div></section>" +
      '<section class="card stc"><div class="ch"><div><h2>Ko\'rilyapti, lekin qo\'ng\'iroq yo\'q</h2><span>Joylangandan beri. Ko\'pincha narxi yoki rasmiga bog\'liq</span></div></div><div>' +
      a.cold.map(function (l) { return row(l, 0, '<span class="acn"><span>' + ic("eye", 15) + num(l.view) + '</span><span class="z">' + ic("phone", 15) + "0</span></span>") }).join("") + (a.cold.length ? "" : none("Bunday e'lon yo'q: 15 va undan ko'p odam ko'rgan hamma e'longa qo'ng'iroq bo'lgan")) + "</div></section></div>";
    var oth = [["Reels ko'rildi", "reel"], ["Reels yoqdi", "like"], ["Ulashildi", "share"], ["Rieltor sahifasi ochildi", "page"], ["Instagram bosildi", "ig"]];
    h += '<section class="card stc"><h2>Boshqa bosishlar</h2><div class="aco">' + oth.map(function (x) { return "<div><span>" + x[0] + "</span><b>" + num(k(x[1])[0]) + "</b>" + (actDelta(k(x[1])[0], p(x[1])) || "") + "</div>" }).join("") + "</div></section>";
    return h;
  }
  /* Ilova versiyalari: so'nggi 30 kunda faol telefonlar (app_update_40) */
  var VMIN, VROWS = [];
  /* Majburiy yangilash: shundan past versiya ochilmaydi. 2.0 dan eski ilovalar bu sonni o'qimaydi (app_update_51) */
  function minRow() {
    if (VMIN === undefined) return "";
    return '<div style="display:flex;align-items:center;gap:12px;margin-top:12px;padding-top:12px;border-top:1px solid var(--ln)"><div style="flex:1;min-width:0"><b style="font-weight:600;font-size:14px">Majburiy yangilash</b><p class="mut" style="margin:2px 0 0;font-size:13px">' +
      (VMIN ? esc(VMIN) + " dan eski versiya ochilmaydi" : "O'chiq") + "</p></div>" + (ME && ME.role === "developer" ? '<button class="btn soft sm" type="button" data-minver>O\'zgartirish</button>' : "") + "</div>";
  }
  function minDlg() {
    ask({ title: "Majburiy yangilash", text: "Shu versiyadan eskisi ochilmaydi, «Kaleet'ni yangilang» sahifasi chiqadi. Faqat jiddiy xatoda yoqing. O'chirish uchun bo'sh qoldiring.", input: "Eng past ruxsat etilgan versiya", single: true, max: 11, ph: "masalan, 2.1", val: VMIN || "", ok: "Saqlash" }).then(function (v) {
      if (v === null || v === (VMIN || "")) return;
      if (v && !/^\d{1,3}(\.\d{1,3}){1,2}$/.test(v)) { toast("Versiya 2.1 ko'rinishida yoziladi"); return }
      if (v && vcmp(v, "2.0") <= 0) { toast("2.0 dan yuqori versiya yozing: undan eskilarida bu sahifa yo'q"); return }
      var n = VROWS.reduce(function (a, r) { return a + (v && r.plat === "ios" && r.ver && vcmp(r.ver, "2.0") >= 0 && vcmp(r.ver, v) < 0 ? r.n : 0) }, 0);
      (v ? ask({ title: v + " dan eskisi yopilsinmi?", text: num(n) + " ta telefon yangilamaguncha ilovani ocha olmaydi. App Store'da " + v + " hali chiqmagan bo'lsa, hech kim yopilmaydi.", ok: "Yopish", danger: true }) : Promise.resolve(true)).then(function (y) {
        if (y) rpc("admin_min_ver_set", { p_ver: v }).then(function (r) { VMIN = r || null; toast(r ? "Majburiy yangilash yoqildi" : "Majburiy yangilash o'chirildi"); statsPage() }).catch(function (e) { toast(errText(e)) });
      });
    });
  }
  document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("[data-minver]")) minDlg() });
  function verCard(v) {
    var rows = v.rows || [], tot = 0, old = 0, mx = 1;
    rows.forEach(function (r) { tot += r.n; mx = Math.max(mx, r.n); if (r.ver && vcmp(r.ver, "1.3") < 0) old += r.n });
    var known = tot - rows.filter(function (r) { return !r.ver }).reduce(function (a, r) { return a + r.n }, 0);
    return '<section class="card stc"><h2>Ilova versiyalari</h2><p class="mut" style="margin:-4px 0 4px;font-size:13px">So\'nggi ' + v.days + " kunda faol telefonlar" +
      (known ? ' · eski versiyada: <b style="color:var(--tx)">' + pct(old, known) + "%</b>" : "") + "</p>" +
      (rows.length ? '<table class="stt std"><tbody>' + rows.map(function (r) {
        return "<tr><td>" + (PLAT[r.plat] || r.plat) + " · " + (r.ver ? (vcmp(r.ver, "1.3") >= 0 ? '<b style="color:var(--kgt)">' + esc(r.ver) + "</b>" : esc(r.ver)) + (vcmp(r.ver, "1.3") < 0 ? ' <span class="mut">(eski)</span>' : "") : '<span class="mut">hali ochilmagan</span>') +
          '</td><td class="v">' + num(r.n) + '</td><td class="p">' + pct(r.n, tot) + "%</td></tr>";
      }).join("") + "</tbody></table>" : '<p class="mut" style="margin:0;font-size:14px">Hali ma\'lumot yo\'q</p>') +
      '<p class="mut" style="margin:0;font-size:12px">«Hali ochilmagan» — versiya yozila boshlaganidan beri ilovani ochmagan telefonlar.</p>' + minRow() + '</section>';
  }
  function vcmp(a, b) { a = String(a).split("."); b = String(b).split("."); for (var i = 0; i < Math.max(a.length, b.length); i++) { var d = (+a[i] || 0) - (+b[i] || 0); if (d) return d } return 0 }
  function kpi(l, v, s) { return '<div class="kpi"><span class="l">' + l + '</span><span class="v">' + v + "</span>" + s + "</div>" }
  function mini(l, v) { return "<div><span>" + l + "</span><b>" + v + "</b></div>" }
  function bars(obj, names, total) {
    var ks = Object.keys(obj).sort(function (a, b) { return obj[b] - obj[a] }), mx = ks.length ? obj[ks[0]] : 1;
    return ks.map(function (k) {
      return '<div class="brow"><div class="t"><span style="font-weight:500">' + esc(names[k] || k) + '</span><span class="mut">' + num(obj[k]) + " · " + pct(obj[k], total) +
        '%</span></div><div class="bar"><span style="width:' + (obj[k] / mx * 100) + '%"></span></div></div>';
    }).join("");
  }

  /* ---------- 2. Foydalanuvchilar ---------- */
  var UQ = { q: "", f: "all", page: 0 }, UPS = 25;
  function usersPage() {
    var p = route().params; if (p.f) UQ.f = p.f;
    root.innerHTML = shell("users", header("Foydalanuvchilar", "Yuklanmoqda…") +
      '<div class="row"><label class="search">' + ic("search", 18) + '<span class="sr">Qidirish</span><input id="uq" type="search" value="' + esc(UQ.q) + '" placeholder="Ism, email, telefon yoki ID bo\'yicha qidirish"></label></div>' +
      '<section class="card" id="rxreq" hidden style="margin-bottom:16px"></section>' +
      '<div class="chips" id="uf" role="group" aria-label="Filtr"></div><section class="card flush" id="ut"><div class="loading">Yuklanmoqda…</div></section>');
    rxReqLoad();
    $("#uq").addEventListener("input", debounce(function (e) { UQ.q = e.target.value.trim(); UQ.page = 0; loadUsers() }, 300));
    loadUsers();
  }
  function loadUsers() {
    return rpc("admin_users", { p_search: UQ.q, p_filter: UQ.f, p_limit: UPS, p_offset: UQ.page * UPS }).then(function (r) {
      if (route().name !== "users") return;
      var c = r.counts || {};
      $(".hd p").textContent = "Jami " + num(c.all) + " ta ro'yxatdan o'tgan";
      $("#uf").innerHTML = ordSort("users", [["all", "Hammasi"], ["active", "Faol"], ["blocked", "Bloklangan"], ["owner", "Mulk egalari"], ["buyer", "Xaridorlar"], ["realtor", "Rieltorlar"], ["android", "Android"], ["ios", "iOS"], ["ads", "Meta Ads"], ["tgads", "TG Ads"]].concat(c.nosrc !== undefined ? [["nosrc", "Manba belgilanmagan"]] : [])).map(function (x) {
        return '<button type="button" class="chip' + (UQ.f === x[0] ? " on" : "") + '" data-uf="' + x[0] + '" data-oid="' + x[0] + '" aria-pressed="' + (UQ.f === x[0]) + '"' + (x[0] === "ads" ? ' title="Meta Ads: «Qayerdan bildingiz?» savoliga «Instagram reklamasi» deb javob berganlar"' : x[0] === "tgads" ? ' title="Telegram Ads: «Telegram» deb javob berib, Telegram Ads boshlangan kundan keyin ro\'yxatdan o\'tganlar"' : x[0] === "nosrc" ? ' title="«Qayerdan bildingiz?» savoliga javob bermagan va admin ham manbasini belgilamagan foydalanuvchilar"' : "") + '>' + x[1] + " <i>" + num(c[x[0]] || 0) + "</i></button>";
      }).join("") + ordBtn("users", "chip");
      var rows = r.rows || [];
      $("#ut").innerHTML = rows.length ? '<div class="tw"><table><thead><tr><th>Foydalanuvchi</th><th>Turi</th><th>E\'lonlar</th><th>Holat</th><th>Kirish usuli</th><th>Platforma</th><th>Ro\'yxatdan o\'tgan</th><th>Oxirgi faollik</th></tr></thead><tbody>' +
        rows.map(function (u) {
          return "<tr><td><a class=\"u\" href=\"#/user/" + esc(u.id) + '">' + av("ua", u.id, u.name, u.email) + "<span><b>" + esc(u.name || "Ism kiritilmagan") +
            "</b><small>" + (u.sid ? "ID " + esc(sidFmt(u.sid)) : "—") + "</small></span></a></td><td class=\"nw\">" + esc(ROLE[u.role] || u.role) + '</td><td style="font-weight:600">' + num(u.listings) +
            '</td><td class="ust">' + (u.blocked ? '<span class="b bad">Bloklangan</span>' : '<span class="b ok">Faol</span>') + '</td><td class="nw mut">' + esc(PROV[provOf(u)] || provOf(u) || "—") +
            '</td><td class="nw mut">' + esc(PLAT[u.platform] || "—") + '</td><td class="nw mut">' + dOnly(u.created_at) + '</td><td class="nw mut">' + ago(u.last_seen || u.last_sign_in_at) +
            "</td></tr>";
        }).join("") + "</tbody></table></div>" + pager(UQ.page, UPS, r.total, "u")
        : '<div class="empty">' + (UQ.q || UQ.f !== "all" ? "Mos foydalanuvchi topilmadi" : "Hali ro'yxatdan o'tgan foydalanuvchi yo'q") + "</div>";
    }).catch(showErr);
  }
  function pager(page, size, total, k) {
    if (total <= size) return '<div class="pager"><span>' + num(total) + " ta</span></div>";
    var from = page * size + 1, to = Math.min(total, (page + 1) * size);
    return '<div class="pager"><span>' + num(from) + "–" + num(to) + " / " + num(total) + '</span><div class="row">' +
      '<button class="ib" type="button" data-pg="' + k + ':-1" aria-label="Oldingi sahifa"' + (page ? "" : " disabled") + ">" + ic("left", 18) + "</button>" +
      '<button class="ib" type="button" data-pg="' + k + ':1" aria-label="Keyingi sahifa"' + (to < total ? "" : " disabled") + ">" + ic("right", 18) + "</button></div></div>";
  }

  function sidFmt(x) { x = String(x || "").replace(/\D/g, ""); return x.length === 9 ? x.slice(0, 3) + "-" + x.slice(3, 6) + "-" + x.slice(6) : x }

  /* ---------- Pullik xizmatlar katalogi (app_update_24 bilan bir xil) ---------- */
  var PCAT = [
    ["Reklama to'plamlari (e'longa)", [["bundle_light", "Start", "TOP 7 kun · 3 ko'tarish", 49900], ["bundle_fast", "Tez sotish", "VIP 5 kun · TOP 10 kun · 5 ko'tarish", 129900], ["bundle_turbo", "Turbo", "VIP 15 kun · TOP 30 kun · 10 ko'tarish", 359900], ["bump", "Ko'tarish", "1 marta", 10000]]],
    ["Rieltor tariflari (30 kun)", [["plan_start", "Rieltor Lite", "10 ta faol e'lon · 10 ko'tarish", 79900], ["plan_pro", "Rieltor Pro", "30 ta e'lon · 30 ko'tarish · rieltor sahifasi", 179900], ["plan_agency", "Rieltor Max", "100 ta e'lon · 100 ko'tarish · sahifa + VIP hoshiya", 549900]]],
    ["Boshqa", [["slot", "Qo'shimcha e'lon joyi", "30 kun", 25000]]]];
  var PNEED = { bundle_light: 1, bundle_fast: 1, bundle_turbo: 1, bump: 1 };
  var PLN = { start: "Rieltor Lite", pro: "Rieltor Pro", agency: "Rieltor Max" };
  var UBILL = null;
  /* «Qayerdan keldi», «Test hisob», rieltor sahifasi (✓) — app_update_27 */
  var SRC = { "": "Belgilanmagan", ads: "Meta Ads (Instagram reklamasi)", telegram: "Telegram (sanaga qarab)", tgads: "Telegram Ads", tg_org: "Telegram — reklamasiz",
    friends: "Tanishlar", store: "App Store / Google Play", other: "Boshqa" };
  var SRCU = { ads: "Instagram reklamasi", telegram: "Telegram", friends: "Tanishlar", store: "App Store / Google Play", other: "Boshqa" };
  var CHN = { meta: "Meta Ads", tg: "Telegram Ads", org: "O'zi kelgan (reklamasiz)" };
  function userMeta(id) {
    var box = $("#umeta"); if (!box) return;
    rpc("admin_user_meta", { p_user: id }).then(function (m) {
      box = $("#umeta"); if (!box) return;
      var rx = m.rx || {}, on = !!m.rx_plan;
      var h = '<h2>Manba va rieltor sahifasi</h2><dl class="kv">' +
        '<dt>Qayerdan keldi</dt><dd><select id="usrc" aria-label="Qayerdan keldi" style="font:inherit;padding:6px 8px;border-radius:8px;border:1px solid var(--ln);background:var(--card);color:var(--tx)">' +
        Object.keys(SRC).filter(function (k) { return m.chan != null || (k !== "tgads" && k !== "tg_org") }).map(function (k) { return '<option value="' + k + '"' + (m.src === k ? " selected" : "") + ">" + SRC[k] + "</option>" }).join("") + "</select>" +
        '<small class="mut" style="display:block;margin-top:4px">Foydalanuvchi javobi: ' + esc(SRCU[m.src_user] || "javob bermagan") + (m.src_admin ? " · admin o'zgartirgan" : "") + "</small>" +
        (m.chan ? '<small style="display:block;margin-top:2px">Hisoblanadi: <b>' + esc(CHN[m.chan] || m.chan) + "</b>" +
          (m.src === "telegram" ? ' <span class="mut">· ' + (m.tg_since ? "Telegram Ads " + dmy(m.tg_since) + " dan boshlangan" : "Telegram Ads boshlangan kun kiritilmagan") + "</span>" : "") + "</small>" : "") + "</dd>" +
        '<dt>Test hisob</dt><dd><label style="display:inline-flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" id="utest"' + (m.test ? " checked" : "") + '> Statistikada hisoblanmasin</label></dd>' +
        "<dt>Rieltor sahifasi</dt><dd>" + (on ? esc(PLN[m.rx_plan] || m.rx_plan) : '<span class="mut">Rieltor Pro / Max tarifi yo\'q</span>') + "</dd>";
      if (on || rx.ver) {
        h += "<dt>✓ belgi</dt><dd>" + (rx.ver === "ok" ? '<span class="b ok">Berilgan</span> ' : rx.ver === "wait" ? '<span class="b warn">Tekshiruvni kutyapti</span> ' : '<span class="b mut">Yo\'q</span> ') +
          '<button type="button" class="btn' + (rx.ver === "ok" ? "" : " pri") + '" data-rxv="' + (rx.ver === "ok" ? "0" : "1") + '" style="margin-left:6px">' + (rx.ver === "ok" ? "✓ ni olib tashlash" : "✓ berish") + "</button></dd>" +
          "<dt>Tajriba</dt><dd>" + (rx.exp != null ? num(rx.exp) + " yil" : "—") + "</dd>" +
          "<dt>Instagram</dt><dd>" + (rx.ig ? '<a href="https://www.instagram.com/' + encodeURIComponent(rx.ig) + '/" target="_blank" rel="noopener">@' + esc(rx.ig) + "</a>" : "—") + "</dd>" +
          "<dt>Muqova</dt><dd>" + (rx.cover ? '<img src="' + esc(rx.cover) + '" alt="Muqova" style="display:block;width:100%;max-width:320px;aspect-ratio:12/5;object-fit:cover;border-radius:10px">' : "—") + "</dd>";
      }
      box.innerHTML = h + "</dl>";
      $("#usrc").addEventListener("change", function (e) { rpc("admin_set_user_meta", { p_user: id, p_src: e.target.value, p_test: null }).then(function () { toast("Manba saqlandi"); userMeta(id) }).catch(showErr) });
      $("#utest").addEventListener("change", function (e) { rpc("admin_set_user_meta", { p_user: id, p_src: null, p_test: e.target.checked }).then(function () { toast(e.target.checked ? "Test hisob deb belgilandi" : "Test belgisi olib tashlandi"); userMeta(id) }).catch(showErr) });
      var vb = box.querySelector("[data-rxv]");
      if (vb) vb.addEventListener("click", function () { vb.disabled = true; rpc("admin_rx_verify", { p_user: id, p_on: vb.dataset.rxv === "1" }).then(function () { toast(vb.dataset.rxv === "1" ? "✓ belgisi berildi" : "✓ belgisi olib tashlandi"); userMeta(id); rxReqLoad() }).catch(function (e) { vb.disabled = false; showErr(e) }) });
    }).catch(function (e) { var b = $("#umeta"); if (b) b.innerHTML = '<h2>Manba va rieltor sahifasi</h2><p class="mut" style="margin:0">' + (/admin_user_meta|PGRST20/.test(String(e && (e.message || e.code) || "")) ? "Server yangilanmagan: app_update_27.sql ni ishga tushiring." : esc(e && e.message || "Xato")) + "</p>" });
  }
  /* Odamlar sahifasi tepasida: ✓ tekshiruv so'rovlari */
  function rxReqLoad() {
    var box = $("#rxreq"); if (!box) return;
    rpc("admin_rx_requests", {}).then(function (r) {
      box = $("#rxreq"); if (!box) return;
      if (!r || !r.length) { box.hidden = true; box.innerHTML = ""; return }
      box.hidden = false;
      box.innerHTML = '<div class="ch"><h2>✓ tekshiruv so\'rovlari</h2><span>' + num(r.length) + " ta</span></div><div>" + r.map(function (x) {
        return '<div class="li"><span style="min-width:0"><b>' + esc(x.name || "—") + "</b><small>" + esc((x.phone ? "+998 " + x.phone + " · " : "") + (PLN[x.plan] || x.plan || "tarif tugagan") + " · " + num(x.active) + " ta faol e'lon · " + ago(x.at)) + "</small></span>" +
          '<span class="row" style="gap:6px"><a class="btn" href="#/user/' + esc(x.id) + '">Ochish</a><button type="button" class="btn pri" data-rxok="' + esc(x.id) + '">✓ berish</button></span></div>';
      }).join("") + "</div>";
    }).catch(function () { var b = $("#rxreq"); if (b) b.hidden = true });
  }
  function userBill(id) {
    var box = $("#ubill"); if (!box) return;
    rpc("admin_user_billing", { p_user: id }).then(function (b) {
      UBILL = b; box = $("#ubill"); if (!box) return;
      var pl = b.plan, pr = b.promos || [], ps = b.purchases || [], tx = b.tx || [];
      function until(x) { return x && new Date(x) > new Date() ? dOnly(x) + " gacha" : null }
      var h = '<h2>To\'lovlar va tariflar</h2><div class="stat4" style="margin-bottom:14px">' +
        '<div style="background:var(--page)"><span>Hamyon</span><b>' + som(b.balance) + '</b></div>' +
        '<div style="background:var(--page)"><span>Tarif</span><b style="font-size:17px">' + (pl ? esc(PLN[pl.plan] || pl.plan) + '<small style="display:block;font-size:12px;font-weight:500;color:var(--tx2)">' + dOnly(pl.until) + " gacha · ko'tarish " + num(pl.bumps_left) + (pl.tops_left ? " · Start " + num(pl.tops_left) : "") + "</small>" : "Bepul") + "</b></div>" +
        '<div style="background:var(--page)"><span>Faol e\'lonlar</span><b>' + (b.unlimited ? num(b.used) + " / ∞" : num(b.used) + " / " + num(b.quota)) + (b.slots ? '<small style="display:block;font-size:12px;font-weight:500;color:var(--tx2)">+' + num(b.slots) + " qo'shimcha joy</small>" : "") + "</b></div>" +
        '<div style="background:var(--page)"><span>Jami to\'lagan</span><b>' + som(b.spent) + "</b></div></div>";
      if (pr.length) h += '<h3 style="margin:4px 0 6px;font-size:14px">Faol reklamalar</h3><div>' + pr.map(function (x) {
        var t = [until(x.vip_until) && "VIP " + until(x.vip_until), until(x.top_until) && "TOP " + until(x.top_until), until(x.autobump_until) && "Avto " + until(x.autobump_until), x.bumps_left ? "ko'tarish: " + num(x.bumps_left) : null].filter(Boolean).join(" · ");
        return '<div class="li"><span style="min-width:0"><b>' + esc(x.title) + "</b><small>" + esc(t) + "</small></span></div>" }).join("") + "</div>";
      h += '<h3 style="margin:14px 0 6px;font-size:14px">Xaridlar</h3>' + (ps.length ? "<div>" + ps.map(function (x) {
        return '<div class="li"><span style="min-width:0"><b>' + esc(x.title) + (x.method === "admin" ? ' <span class="b acc" style="height:18px;font-size:11px">sovg\'a</span>' : "") + (x.test ? ' <span class="b mut" style="height:18px;font-size:11px">sinov</span>' : "") +
          "</b><small>" + esc((PMN[x.method] || x.method) + " · " + dt(x.created_at) + (x.listing_title ? " · " + x.listing_title : "") + (x.valid_until ? " · " + dOnly(x.valid_until) + " gacha" : "")) + "</small></span><b>" + (x.amount ? som(x.amount) : "—") + "</b></div>" }).join("") + "</div>" : '<p class="mut" style="margin:0">Hali xarid yo\'q</p>');
      if (tx.length) h += '<h3 style="margin:14px 0 6px;font-size:14px">Hamyon harakati</h3><div>' + tx.map(function (x) {
        return '<div class="li"><span><b>' + esc(x.title || (x.kind === "topup" ? "To'ldirish" : x.kind)) + "</b><small>" + esc((PMN[x.method] || x.method || "") + " · " + dt(x.created_at)) + '</small></span><b style="color:var(--' + (x.amount > 0 ? "ok" : "tx") + ')">' + (x.amount > 0 ? "+" : "") + som(x.amount) + "</b></div>" }).join("") + "</div>";
      box.innerHTML = h;
    }).catch(function (e) { var bx = $("#ubill"); if (bx) bx.innerHTML = '<h2>To\'lovlar va tariflar</h2><div class="mut">' + esc(errText(e)) + "<br><small>Supabase'da app_update_24.sql ishga tushirilganini tekshiring.</small></div>" });
  }
  /* Foydalanuvchi turini o'zgartirish (Mulk egasi / Rieltor / Xaridor) — «Egasidan/Rieltor» belgisi shunga qaraydi */
  function roleDlg(uid, cur) {
    var d = document.createElement("div"); d.className = "dlg";
    d.innerHTML = '<div class="in" role="dialog" aria-modal="true" aria-labelledby="rl-t" style="max-width:420px"><h2 id="rl-t">Foydalanuvchi turi</h2><p>E\'lonlaridagi «Egasidan» yoki «Rieltor» belgisi va filtr shunga qarab o\'zgaradi.</p>' +
      [["owner", "Mulk egasi", "E'lonlarida «Egasidan» belgisi"], ["realtor", "Rieltor", "E'lonlarida «Rieltor» belgisi"], ["buyer", "Xaridor", "Belgi chiqmaydi"]].map(function (x) {
        return '<label class="li" style="cursor:pointer;gap:12px"><input type="radio" name="rl" value="' + x[0] + '"' + (cur === x[0] ? " checked" : "") + ' style="width:18px;height:18px;accent-color:var(--acc)"><span style="flex:1"><b>' + x[1] + "</b><small>" + x[2] + "</small></span></label>" }).join("") +
      '<div class="acts"><button class="btn soft" type="button" data-x="0">Bekor qilish</button><button class="btn pri" type="button" data-x="1">Saqlash</button></div></div>';
    document.body.appendChild(d);
    d.addEventListener("click", function (e) {
      if (e.target === d) return d.remove();
      var x = e.target.closest("[data-x]"); if (!x) return;
      if (x.dataset.x === "0") return d.remove();
      var v = (d.querySelector('input[name="rl"]:checked') || {}).value; if (!v || v === cur) return d.remove();
      x.disabled = true;
      rpc("admin_set_user_role", { p_user: uid, p_role: v }).then(function () {
        d.remove(); toast("Turi o'zgartirildi: " + (ROLE[v] || v));
        if (DW) openListing(DW.id); else if (route().name === "user") userPage(uid); else if (route().name === "listings") loadListings();
      }).catch(function (e) { x.disabled = false; showErr(e) });
    });
  }
  /* Telefon: «Ko'proq» menyusi */
  function moreSheet() {
    var dev = ME && ME.role === "developer", d = document.createElement("div"); d.className = "dlg msh";
    d.innerHTML = '<div class="in" role="dialog" aria-modal="true" aria-label="Ko\'proq">' +
      (dev ? '<a href="#/reports">' + ic("flag", 22) + "Shikoyatlar" + (NAVC.reports ? ' <span class="b warn" style="margin-left:auto">' + num(NAVC.reports) + "</span>" : "") + "</a>" : "") + '<a href="#/reels">' + ic("reel", 22) + "Reels" + (NAVC.reels ? ' <span class="b warn" style="margin-left:auto">' + num(NAVC.reels) + "</span>" : "") + '</a><a href="#/revenue">' + ic("money", 22) + "Daromad</a>" + (dev ? '<a href="#/msgs">' + ic("bell", 22) + "Xabarlar</a>" : "") +
      '<button type="button" data-m="theme">' + ic(theme() === "dark" ? "sun" : "moon", 22) + (theme() === "dark" ? "Kunduzgi rejim" : "Tungi rejim") + "</button>" +
      '<button type="button" data-m="out" class="red">' + ic("out", 22) + "Chiqish</button></div>";
    document.body.appendChild(d);
    d.addEventListener("click", function (e) {
      var b = e.target.closest("[data-m],a"); if (e.target !== d && !b) return; d.remove(); if (!b) return;
      if (b.dataset.m === "theme") { save(TK, theme() === "dark" ? "light" : "dark"); applyTheme(); render() }
      else if (b.dataset.m === "out") signOut(false)
    });
  }
  /* Paket / tarif berish oynasi */
  function grantDlg(uid, preL) {
    var ls = (UBILL && UBILL.listings) || [], sel = null;
    var d = document.createElement("div"); d.className = "dlg";
    d.innerHTML = '<div class="in" role="dialog" aria-modal="true" aria-labelledby="pg-t" style="max-width:520px;max-height:90vh;overflow:auto"><h2 id="pg-t">Paket berish</h2><p>Foydalanuvchiga pulsiz beriladi. Xaridlar tarixida «sovg\'a» deb ko\'rinadi, daromadga qo\'shilmaydi.</p>' +
      PCAT.map(function (g) { return '<h3 style="margin:14px 0 6px;font-size:13px;color:var(--tx2);font-weight:600">' + esc(g[0]) + "</h3>" + g[1].map(function (p) {
        return '<label class="li" style="cursor:pointer;gap:12px"><input type="radio" name="pc" value="' + p[0] + '" style="width:18px;height:18px;accent-color:var(--acc)"><span style="flex:1;min-width:0"><b>' + esc(p[1]) + "</b><small>" + esc(p[2]) + '</small></span><span class="mut" style="font-size:13px">' + num(p[3]) + "</span></label>" }).join("") }).join("") +
      '<label class="field" id="pgl" style="margin-top:14px;display:none">Qaysi e\'longa<select>' + (ls.length ? ls.map(function (l) { return '<option value="' + l.id + '"' + (preL == l.id ? " selected" : "") + '>' + esc("№ " + l.id + " · " + l.title + (l.status === "pending" ? " (moderatsiyada)" : "")) + "</option>" }).join("") : '<option value="">Faol e\'lon yo\'q</option>') + "</select></label>" +
      '<label class="field" style="margin-top:12px">Izoh (faqat adminlarga)<textarea maxlength="200" placeholder="Masalan: aksiya, kompensatsiya"></textarea></label>' +
      '<div class="acts"><button class="btn soft" type="button" data-x="0">Bekor qilish</button><button class="btn pri" type="button" data-x="1" disabled>Berish</button></div></div>';
    document.body.appendChild(d);
    var okb = $('[data-x="1"]', d), lw = $("#pgl", d), lsel = $("select", lw);
    function upd() { var need = sel && PNEED[sel]; lw.style.display = need ? "" : "none"; okb.disabled = !sel || (need && !lsel.value) }
    d.addEventListener("change", function (e) { if (e.target.name === "pc") { sel = e.target.value; upd() } });
    function done() { d.remove(); document.removeEventListener("keydown", key) }
    function key(e) { if (e.key === "Escape") done() }
    document.addEventListener("keydown", key);
    d.addEventListener("click", function (e) {
      if (e.target === d) return done();
      var x = e.target.closest("[data-x]"); if (!x) return;
      if (x.dataset.x === "0") return done();
      if (okb.disabled) return; okb.disabled = true; okb.textContent = "Berilmoqda…";
      rpc("admin_grant_product", { p_user: uid, p_code: sel, p_listing: PNEED[sel] ? +lsel.value : null, p_note: $("textarea", d).value.trim() })
        .then(function (r) { done(); toast(r.title + " berildi" + (r.valid_until ? " · " + dOnly(r.valid_until) + " gacha" : "")); userBill(uid) })
        .catch(function (e) { okb.disabled = false; okb.textContent = "Berish"; showErr(e) });
    });
  }


  /* ---------- Xabarlar: matnlar va qo'lda yuborish (app_update_50, faqat dasturchi) ---------- */
  var MG = [["Sotuv", "To'lov, reklama va tarifga undaydi", ["promo_first", "post_wait", "promo_top", "promo_wallet", "service_soon", "service_end", "service_soon_plan", "paid"]],
    ["E'lon holati", "Moderatsiya natijasi", ["approved", "rejected", "rejected0", "hidden", "deleted"]],
    ["Xaridorga", "Saqlangan e'lon, qidiruv va obunalar", ["price_drop", "search_match", "follow_new", "fav_sold", "fav_rented", "fav_closed"]],
    ["Reels", "Video tekshiruvi", ["reel_live", "reel_wait", "reel_rejected"]],
    ["E'lon muddati", "Reklamasiz e'lon tugashi", ["term_soon", "term_soon_rent", "term_soon_many", "term_end", "term_end_many"]],
    ["Yutuqlar", "Rieltorlarning unvon va nishonlari", ["award_level", "award_pin"]],
    ["Hisob", "Shikoyat, blok va statistika", ["report_done", "report_dismissed", "unblocked", "weekly"]]];
  var MN = { promo_first: "2 kundan beri e'lon joylamagan ega va rieltorga", post_wait: "To'lanmay qolgan tayyor e'lon, 1 soatdan keyin", promo_top: "E'lon tasdiqlangach ertasiga, reklamasi bo'lmasa", promo_wallet: "Hamyonda 3 kundan beri pul turibdi", service_soon: "Reklama 24 soat ichida tugaydi", service_end: "Reklama tugadi",
    service_soon_plan: "Tarif tugashiga 3 kun qoldi", paid: "To'lov o'tdi", approved: "E'lon tasdiqlandi", rejected: "Rad etildi, sababi bor", rejected0: "Rad etildi, sababsiz", hidden: "Moderator berkitdi", deleted: "Admin o'chirdi",
    price_drop: "Saqlangan e'lon arzonladi", search_match: "Saqlangan qidiruvga mos e'lon", follow_new: "Obuna bo'lgan sotuvchi e'lon joyladi", fav_sold: "Saqlangan e'lon sotildi", fav_rented: "Saqlangan e'lon ijaraga berildi", fav_closed: "Saqlangan e'lon yopildi",
    reel_live: "Reels lentaga chiqdi", reel_wait: "Reels tasdiqlandi, e'lon kutilmoqda", reel_rejected: "Reels rad etildi", term_soon: "Tugashiga 3 kun, sotuv", term_soon_rent: "Tugashiga 3 kun, ijara", term_soon_many: "Bir nechta e'lon tugayapti",
    term_end: "Muddati tugadi", term_end_many: "Bir nechta e'lon muddati tugadi", report_done: "Shikoyat bo'yicha chora ko'rildi", report_dismissed: "Shikoyat asossiz chiqdi", unblocked: "Blokdan chiqarildi", award_level: "Rieltor yangi unvon oldi", award_pin: "Rieltor yangi nishon oldi", weekly: "Haftalik statistika" };
  var MT = { elon: ["E'lon nomi", "“3 xonali kvartira”"], sabab: ["Sabab", "Rasm boshqa uyniki"], eski_narx: ["Eski narx", "$78 000"], yangi_narx: ["Yangi narx", "$72 000"], xizmat: ["Xizmat", "TOP · 7 kun"], korishlar: ["Ko'rishlar", "148"], qongiroqlar: ["Qo'ng'iroqlar", "12"],
    soni: ["Soni", "3"], kun: ["Kun", "3"], qidiruv: ["Qidiruv", "Yunusobod, 3 xona"], sotuvchi: ["Sotuvchi", "Jasur"], narx: ["Narx", "$78 000"], summa: ["Summa", "60 000"] };
  var MO = [["", "Hech narsa ochilmaydi"], ["promo", "Reklama"], ["plans", "Rieltor tariflari"], ["wallet", "Hamyon"], ["post", "E'lon joylash"], ["ads", "Mening e'lonlarim"], ["saved", "Saqlanganlar"]];
  var MA = { all: "Hamma", owner: "Mulk egalari", realtor: "Rieltorlar", buyer: "Xaridorlar" }, MD = null;
  function mfill(t, key) { return String(t || "").replace(/\{(\w+)\}/g, function (m, k) { return k === "xizmat" && /_plan$/.test(key || "") ? "Rieltor Pro" : k === "xizmat" && key === "award_level" ? "Sapphire Kaleet" : k === "xizmat" && key === "award_pin" ? "20 ta bitim" : MT[k] ? MT[k][1] : m }) }
  function mpush(h, p, btn, key) {
    return '<div class="mpv"><img src="icon-180.png" alt=""><div><b>' + (esc(mfill(h, key)) || '<span class="mut">Sarlavha</span>') + "</b><p>" + (esc(mfill(p, key)) || '<span class="mut">Matn</span>') + "</p>" + (btn ? '<span class="mbt">' + esc(btn) + "</span>" : "") + "</div><small>hozir</small></div>";
  }
  function merr(e) {
    var c = (e && ((e.code || "") + "|" + (e.message || ""))) || "", F = { uz_h: "O'zbekcha sarlavha", uz_p: "O'zbekcha matn", ru_h: "Ruscha sarlavha", ru_p: "Ruscha matn", btn: "Tugma yozuvi (ikkala tilda)", btn_uz: "O'zbekcha tugma", btn_ru: "Ruscha tugma", open: "Tugma ochadigan sahifa" }, m;
    if ((m = c.match(/empty:(\w+)/))) return (F[m[1]] || "Maydon") + " bo'sh qolgan.";
    if ((m = c.match(/long:(\w+)/))) return (F[m[1]] || "Matn") + " juda uzun.";
    if ((m = c.match(/token:([^|]*)/))) return "{" + m[1].trim() + "} bu xabarda ishlamaydi. Faqat pastdagi tugmalardan foydalaning.";
    if (/brace:/.test(c)) return "Matnda yopilmagan { } qavs qolgan.";
    if (/no_user/.test(c)) return "Bunday Kaleet ID topilmadi.";
    if (/old_app/.test(c)) return "Bu odamning telefonida ilovaning eski versiyasi. Yangi xabar faqat 2.0 va undan yangisida ko'rinadi.";
    if (/repeat/.test(c)) return "Xuddi shu xabar hozirgina yuborilgan. Takror yuborilmadi.";
    if (/admin_notif/.test(c)) return "Bazada bu funksiya yo'q (supabase/app_update_50.sql).";
    return errText(e);
  }
  function mdraw() {
    var by = {}; (MD.texts || []).forEach(function (t) { by[t.key] = t });
    $("#msb").innerHTML = MG.map(function (g) {
      return '<section class="card flush"><div class="msh2"><h2>' + esc(g[0]) + '</h2><span class="mut">' + esc(g[1]) + "</span></div>" + g[2].filter(function (k) { return by[k] }).map(function (k) {
        var t = by[k], sw = k === "promo_top" || k === "promo_wallet" || k === "promo_first", n = (MD.n30 || {})[k] || 0;
        return '<div class="msr' + (t.enabled ? "" : " off") + '"><button type="button" class="msx" data-medit="' + k + '"><small>' + esc(MN[k] || k) + (t.updated_at ? ' <span class="b acc">O\'zgartirilgan</span>' : "") + (t.enabled ? "" : ' <span class="b mut">O\'chiq</span>') + "</small><b>" + esc(mfill(t.uz_h, k)) + "</b><p>" + esc(mfill(t.uz_p, k)) + "</p></button>" +
          (n ? '<span class="msn" title="Oxirgi 30 kunda">' + num(n) + "<small>30 kunda</small></span>" : "") +
          (sw ? '<button type="button" class="sw' + (t.enabled ? " on" : "") + '" role="switch" aria-checked="' + !!t.enabled + '" aria-label="' + esc(MN[k]) + '" data-msw="' + k + '"><i></i></button>' : "") + "</div>" }).join("") + "</section>" }).join("") +
      '<section class="card flush"><div class="msh2"><h2>Qo\'lda yuborilganlar</h2><span class="mut">Oxirgi 20 tasi</span></div>' + ((MD.sends || []).length ? MD.sends.map(function (x) {
        return '<div class="msr"><div class="msx"><small>' + dt(x.at) + " · " + esc(MA[x.aud] || x.aud) + " · " + (x.imp ? "Muhim" : "Taklif") + "</small><b>" + esc(x.data.uz_h) + "</b><p>" + esc(x.data.uz_p) + '</p></div><span class="msn">' + num(x.n) + "<small>kishiga</small></span></div>" }).join("") : '<div class="empty">Hali yuborilmagan</div>') + "</section>" +
      '<p class="mut" style="font-size:13px;margin:12px 4px 0">Matn saqlangach darhol ishlaydi: telefonga keladigan push ham, ilovadagi Xabarlar bo\'limi ham yangilanadi. Yangi build kerak emas.</p>';
  }
  function msgsPage() {
    root.innerHTML = shell("msgs", header("Xabarlar", "Foydalanuvchiga boradigan matnlar", '<button type="button" class="btn pri" data-mnew>' + ic("plus", 18) + "Yangi xabar</button>") + '<div id="msb"><div class="card empty">Yuklanmoqda…</div></div>');
    rpc("admin_notif").then(function (d) { if (route().name === "msgs") { MD = d; mdraw() } }).catch(function (e) { if (route().name === "msgs") $("#msb").innerHTML = '<div class="card empty">' + esc(merr(e)) + "</div>" });
  }
  /* Matn oynasi: k bo'lsa mavjud xabar, bo'lmasa yangi xabar */
  function msgDlg(k) {
    var t = k ? MD.texts.find(function (x) { return x.key === k }) : null, st = { lang: "uz", aud: "all", imp: false, open: "", reach: null }, d = document.createElement("div"), last = null;
    ["uz_h", "uz_p", "ru_h", "ru_p", "btn_uz", "btn_ru"].forEach(function (f) { st[f] = t ? t[f] : "" });
    var hasBtn = t ? !!t.btn_uz : true; d.className = "dlg";
    function cnt(f, m) { var n = st[f].length; return '<i class="mct' + (n > m ? " bad" : "") + '" data-c="' + f + '">' + n + "/" + m + "</i>" }
    function chips(name, a, on) { return '<div class="chips wr" role="group" aria-label="' + name + '">' + a.map(function (x) { return '<button type="button" class="chip sm' + (on === x[0] ? " on" : "") + '" aria-pressed="' + (on === x[0]) + '" data-' + name + '="' + x[0] + '">' + esc(x[1]) + "</button>" }).join("") + "</div>" }
    function reach() {
      return st.reach ? "<b>" + num(st.reach.users) + "</b> kishi ilovada ko'radi · <b>" + num(st.reach.push) + "</b> kishiga push boradi" : "Hisoblanmoqda…";
    }
    function draw() {
      var L = st.lang, top = $(".in", d) ? $(".in", d).scrollTop : 0;
      d.innerHTML = '<form class="in msd" role="dialog" aria-modal="true" aria-labelledby="ms-t" novalidate><div><h2 id="ms-t">' + (t ? esc(MN[k]) : "Yangi xabar") + "</h2>" + (t ? "" : "<p>Siz yozasiz, siz tanlagan odamlarga hozir boradi.</p>") + "</div>" +
        '<div class="seg" role="group" aria-label="Til"><button type="button" data-l="uz" class="' + (L === "uz" ? "on" : "") + '" aria-pressed="' + (L === "uz") + '">O\'zbekcha</button><button type="button" data-l="ru" class="' + (L === "ru" ? "on" : "") + '" aria-pressed="' + (L === "ru") + '">Ruscha</button></div>' +
        '<div id="mpw">' + mpush(st[L + "_h"], st[L + "_p"], st["btn_" + L], k) + "</div>" +
        '<label class="field"><span class="mlb">Sarlavha' + cnt(L + "_h", 70) + '</span><input data-f="' + L + '_h" value="' + esc(st[L + "_h"]) + '" placeholder="' + (L === "uz" ? "E'loningiz tepada tursin!" : "Пусть ваше объявление будет сверху!") + '"></label>' +
        '<label class="field"><span class="mlb">Matn' + cnt(L + "_p", 220) + '</span><textarea data-f="' + L + '_p" rows="3" placeholder="' + (L === "uz" ? "Bitta aniq foyda yozing" : "Напишите одну понятную выгоду") + '">' + esc(st[L + "_p"]) + "</textarea></label>" +
        (t && t.tokens.length ? '<div class="field">O\'zi to\'ldiriladi<div class="chips wr">' + t.tokens.map(function (x) { return '<button type="button" class="chip sm" data-tok="' + x + '">+ ' + esc((MT[x] || [x])[0]) + "</button>" }).join("") + "</div></div>" : "") +
        (hasBtn ? '<label class="field"><span class="mlb">Tugma' + (t ? "" : " (ixtiyoriy)") + cnt("btn_" + L, 26) + '</span><input data-f="btn_' + L + '" value="' + esc(st["btn_" + L]) + '" placeholder="' + (L === "uz" ? "Tepaga chiqarish" : "Поднять наверх") + '"></label>' : "") +
        (t ? "" : '<div class="field">Bosilganda ochiladi' + chips("mopen", MO, st.open) + '</div><div class="field">Kimga' + chips("aud", Object.keys(MA).map(function (x) { return [x, MA[x]] }), st.aud) + '</div><div class="field">Turi' + chips("imp", [["0", "Taklif"], ["1", "Muhim xabar"]], st.imp ? "1" : "0") +
          '<span style="font-weight:400;line-height:1.4">' + (st.imp ? "Hammaga push boradi. Faqat xizmat o'zgarishi kabi muhim gap uchun: reklama yuborilsa, Apple qoidasi buziladi." : "Push faqat «Tavsiya va takliflar»ni yoqqanlarga boradi. Bir odamga haftasiga ko'pi bilan 2 ta taklif.") + '</span></div><div class="dbox"><p id="mrc">' + reach() + "</p></div>" +
          '<div class="mts"><label class="field">Avval o\'zingizga sinab ko\'ring<input data-f="sid" inputmode="numeric" value="' + esc(st.sid || "") + '" placeholder="Kaleet ID: 267-016-349"></label><button type="button" class="btn soft" data-x="test">Sinov</button></div>') +
        '<p class="err" role="alert" hidden></p><div class="acts">' + (t && t.updated_at ? '<button class="btn soft" type="button" data-x="reset" style="margin-right:auto">Asliga qaytarish</button>' : "") +
        '<button class="btn soft" type="button" data-x="0">Bekor qilish</button><button class="btn pri" type="submit">' + (t ? "Saqlash" : "Yuborish") + "</button></div></form>";
      $(".in", d).scrollTop = top; last = null;
    }
    function count() { st.reach = null; var key = st.aud + st.imp; rpc("admin_notif_reach", { p_aud: st.aud, p_imp: st.imp }).then(function (r) { if (key !== st.aud + st.imp) return; st.reach = r; var e = $("#mrc", d); if (e) e.innerHTML = reach() }).catch(function () { var e = $("#mrc", d); if (e) e.textContent = "Sonini hisoblab bo'lmadi" }) }
    function body(x) { var o = {}; ["uz_h", "uz_p", "ru_h", "ru_p", "btn_uz", "btn_ru"].forEach(function (f) { o[f] = st[f].trim() }); if (!t) { o.open = st.open; o.aud = st.aud; o.imp = st.imp } if (x) o.test = st.sid || ""; return o }
    function bad(e) { var m = merr(e), c = e ? e.code + " " + (e.message || "") : "", x = $(".err", d); if (/:(ru_|btn_ru)/.test(c) && st.lang !== "ru") { st.lang = "ru"; draw(); x = $(".err", d) } else if (/:(uz_|btn_uz)/.test(c) && st.lang !== "uz") { st.lang = "uz"; draw(); x = $(".err", d) } x.hidden = false; x.textContent = m; x.scrollIntoView({ block: "nearest" }) }
    function close() { d.remove(); document.removeEventListener("keydown", esc_) }
    function esc_(e) { if (e.key === "Escape" && !$(".dlg:not(:first-of-type)")) close() }
    function clean() { return t ? ["uz_h", "uz_p", "ru_h", "ru_p", "btn_uz", "btn_ru"].every(function (f) { return st[f] === t[f] }) : !(st.uz_h || st.uz_p || st.ru_h || st.ru_p) }
    draw(); document.body.appendChild(d); document.addEventListener("keydown", esc_); if (!t) count();
    d.addEventListener("focusin", function (e) { if (e.target.dataset.f && !/^(btn|sid)/.test(e.target.dataset.f)) last = e.target });
    d.addEventListener("input", function (e) {
      var f = e.target.dataset.f; if (!f) return; st[f] = e.target.value; if (f === "sid") return;
      var c = $('[data-c="' + f + '"]', d), m = /_h$/.test(f) ? 70 : /^btn/.test(f) ? 26 : 220; if (c) { c.textContent = st[f].length + "/" + m; c.classList.toggle("bad", st[f].length > m) }
      $("#mpw", d).innerHTML = mpush(st[st.lang + "_h"], st[st.lang + "_p"], st["btn_" + st.lang], k);
    });
    d.addEventListener("click", function (e) {
      if (e.target === d) { if (clean()) close(); return }
      var b = e.target.closest("button"); if (!b) return; var x = b.dataset;
      if (x.l) { st.lang = x.l; draw() } else if (x.aud) { st.aud = x.aud; draw(); count() } else if (x.imp) { st.imp = x.imp === "1"; draw(); count() } else if (x.mopen !== undefined) { st.open = x.mopen; draw() }
      else if (x.tok) { var i = last || $('[data-f$="_p"]', d), a = i.selectionStart, v = i.value, z = "{" + x.tok + "}"; i.value = v.slice(0, a) + z + v.slice(i.selectionEnd); i.focus(); i.setSelectionRange(a + z.length, a + z.length); i.dispatchEvent(new Event("input", { bubbles: true })) }
      else if (x.x === "0") close();
      else if (x.x === "reset") ask({ title: "Asl matn qaytarilsinmi?", text: "Siz yozgan matn o'chadi, birinchi matn qaytadi.", ok: "Qaytarish" }).then(function (y) { if (y) rpc("admin_notif_save", { p_key: k, p: { reset: true } }).then(function (r) { MD = r; close(); mdraw(); toast("Asl matn qaytarildi") }).catch(bad) });
      else if (x.x === "test") { b.disabled = true; rpc("admin_notif_send", { p: body(true) }).then(function () { b.disabled = false; toast("Sinov xabari yuborildi") }).catch(function (y) { b.disabled = false; bad(y) }) }
    });
    d.addEventListener("submit", function (e) {
      e.preventDefault(); var b = $('[type="submit"]', d);
      function go() {
        b.disabled = true;
        (t ? rpc("admin_notif_save", { p_key: k, p: body() }).then(function (r) { MD = r; close(); mdraw(); toast("Saqlandi. Matn darhol ishlaydi.") })
          : rpc("admin_notif_send", { p: body() }).then(function (r) { close(); toast(num(r.n) + " kishiga yuborildi"); msgsPage() })).catch(function (y) { b.disabled = false; bad(y) });
      }
      if (t) return go();
      var o = body(), miss = ["uz_h", "uz_p", "ru_h", "ru_p"].find(function (f) { return !o[f] }); if (miss) return bad({ message: "empty:" + miss });
      ask({ title: "Xabar yuborilsinmi?", text: (st.reach ? num(st.reach.users) + " kishi ilovada ko'radi, " + num(st.reach.push) + " kishiga push boradi. " : "") + "Yuborilgan xabarni qaytarib bo'lmaydi.", ok: "Yuborish" }).then(function (y) { if (y) go() });
    });
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("[data-medit],[data-msw],[data-mnew]"); if (!a || !MD) return;
    if (a.dataset.medit) msgDlg(a.dataset.medit); else if (a.dataset.msw) { a.disabled = true; rpc("admin_notif_save", { p_key: a.dataset.msw, p: { enabled: !a.classList.contains("on") } }).then(function (r) { MD = r; mdraw() }).catch(function (x) { a.disabled = false; toast(merr(x)) }) } else msgDlg("");
  });

  /* ---------- Narxlar: narx, chegirma, ko'rinish (faqat dasturchi) ---------- */
  var PGRP = { promo: "Reklama to'plamlari", svc: "Alohida xizmatlar", plan: "Rieltor tariflari (30 kun)", other: "Boshqa" };
  function ymd(x) { if (!x) return ""; var d = new Date(x); return isNaN(d) ? "" : d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) }
  function sumFmt(n) { return num(Math.round(n)) + " so'm" }
  function discPrice(p, d) { if (!d) return p; return d.kind === "pct" ? Math.round(p * (100 - d.value) / 100 / 100) * 100 : Math.min(p, d.value) }
  function discPct(p, d) { var n = discPrice(p, d); return p ? Math.round((p - n) / p * 100) : 0 }
  function discLive(d) { if (!d) return false; var t = Date.now(); return (!d.from || Date.parse(d.from) <= t) && (!d.until || Date.parse(d.until) > t) }
  var PGR3 = [
    ["promo", "Reklama tariflari", "Start, Tez sotish, Turbo — e'lon joylashning 5-qadamida va «Mening e'lonlarim»da", "ads"],
    ["plan", "Rieltor e'lon paketlari", "Lite, Pro, Max — 30 kunlik faol e'lonlar limiti, rieltor sahifasi", "users"],
    ["svc", "Alohida xizmatlar", "TOP, VIP, ko'tarish va qo'shimcha e'lon — alohida sotiladi", "tag"]];
  var GOFF = { promo: "E'lon joylashda reklama qadami chiqmaydi — e'lon to'g'ridan-to'g'ri tekshiruvga ketadi. «Mening e'lonlarim»da reklama tugmasi yo'qoladi.",
    plan: "Profilda tariflar bo'limi va «Rieltor Pro» takliflari yashiriladi. Limit tugaganda tarif taklif qilinmaydi.",
    svc: "TOP, VIP, ko'tarish va qo'shimcha e'lonni sotib olib bo'lmaydi." };
  function pricesPage() {
    root.innerHTML = shell("prices", header("Narxlar", "Pullik xizmatlar: bo'limlar, narx, chegirma va ilovada ko'rinishi") + '<div id="prb"><div class="card empty">Yuklanmoqda…</div></div>');
    Promise.all([rpc("admin_products"), rpc("admin_groups"), rpc("admin_post").catch(function () { return null })]).then(function (a) {
      var list = a[0], gr = a[1] || {}; PSET = a[2];
      if (route().name !== "prices") return;
      var by = {}; (list || []).forEach(function (x) { if (PSET && x.code === "slot" || x.code === "reel") return; var g = x.grp === "other" ? "svc" : x.grp; (by[g] = by[g] || []).push(x) });
      $("#prb").innerHTML = (PSET ? '<section class="card flush pgrp" id="pset"></section>' : "") + reelCard((list || []).find(function (x) { return x.code === "reel" })) + PGR3.filter(function (g) { return by[g[0]] }).map(function (g) {
        var on = gr[g[0]] !== false, n = by[g[0]].length;
        return '<section class="card flush pgrp' + (on ? "" : " off") + '"><div class="pgh"><span class="pgi">' + ic(g[3], 22) + '</span><div class="pgt"><h2>' + esc(g[1]) +
          (on ? ' <span class="b ok">Ilovada ko\'rinadi</span>' : ' <span class="b mut">Berkitilgan</span>') + '</h2><span class="mut">' + esc(g[2]) + " · " + n + ' ta mahsulot</span></div>' +
          '<button type="button" class="sw' + (on ? " on" : "") + '" role="switch" aria-checked="' + on + '" aria-label="' + esc(g[1]) + ' ilovada ko\'rinsin" data-grp="' + g[0] + '"' + (ME && ME.role === "developer" ? "" : " disabled") + '><i></i></button></div>' +
          (on ? "" : '<div class="pgoff">' + ic("eye", 18) + '<span><b>Bo\'lim ilovada butunlay berkitilgan.</b> ' + esc(GOFF[g[0]]) + "</span></div>") +
          '<div class="tw"><table><thead><tr><th>Mahsulot</th><th>Narx</th><th>Chegirma</th><th>Ilovada</th><th></th></tr></thead><tbody>' +
          by[g[0]].map(function (x) {
            var d = x.disc, live = discLive(d), np = discPrice(x.price, d);
            return '<tr><td><b>' + esc(x.title) + '</b><div class="mut" style="font-size:13px;margin-top:2px">' + esc(x.descr || "") + "</div></td>" +
              '<td class="nw">' + (d && live ? '<s class="mut" style="font-size:13px">' + sumFmt(x.price) + '</s><br><b>' + sumFmt(np) + "</b>" : "<b>" + sumFmt(x.price) + "</b>") + "</td>" +
              '<td class="nw">' + (d ? '<span class="b ' + (live ? "ok" : "mut") + '">−' + discPct(x.price, d) + "%</span>" +
                '<div class="mut" style="font-size:12px;margin-top:4px">' + (d.kind === "price" ? "Yangi narx · " : "Foiz · ") + (d.until ? dOnly(d.until) + " gacha" : "muddatsiz") + (live ? "" : " · boshlanmagan") + "</div>" : '<span class="mut">—</span>') + "</td>" +
              '<td class="nw">' + (!on ? '<span class="b mut">Bo\'lim berkitilgan</span>' : '<span class="b ok">Ko\'rinadi</span>') + "</td>" +
              '<td class="nw" style="text-align:right"><button type="button" class="btn soft" data-pedit="' + esc(x.code) + '">' + ic("edit", 16) + "Tahrirlash</button></td></tr>";
          }).join("") + "</tbody></table></div></section>";
      }).join("") + '<p class="mut" style="font-size:13px;margin:12px 4px 0">Bo\'lim berkitilsa, undagi mahsulotlar ilovada ko\'rinmaydi va sotib olinmaydi; narx va chegirmalar saqlanib qoladi — bo\'limni qayta yoqsangiz, hammasi avvalgidek qaytadi. Allaqachon sotib olingan reklama va tariflar muddati tugaguncha ishlayveradi.</p>';
      PRODS = list || []; if (PSET) { PST = null; psDraw() }
    }).catch(showErr);
  }
  /* Bepul limitdan keyingi bitta Reels narxi (app_update_63) */
  function reelCard(x) {
    if (!x) return ""; var live = discLive(x.disc);
    return '<section class="card flush pgrp"><div class="pgh"><span class="pgi">' + ic("reel", 22) + '</span><div class="pgt"><h2>Bitta Reels <span class="b ok">' + sumFmt(live ? discPrice(x.price, x.disc) : x.price) + '</span></h2><span class="mut">Bepul limitdan keyingi har bir Reels. Pullik joylangan yoki reklama to\'plami olingan e\'longa bepul</span></div>' +
      (ME && ME.role === "developer" ? '<button type="button" class="ib" aria-label="Bitta Reels narxini tahrirlash" data-pedit="reel">' + ic("edit", 18) + "</button>" : "") + "</div></section>";
  }
  /* E'lon joylash: bepul soni, narxi va qachondan (app_update_59) */
  var PSET = null, PST = null;
  function psText(n, p) { return n ? "<b>Har kimga " + num(n) + " ta faol e'lon bepul,</b> keyingi har biri " + sumFmt(p) + "." : "<b>Har bir yangi e'lon " + sumFmt(p) + ".</b> Hozir faol turgan e'lonlarga tegilmaydi." }
  function psDate(x) { var d = new Date(new Date(x).getTime() + 5 * 36e5); return pad(d.getUTCDate()) + "." + pad(d.getUTCMonth() + 1) + "." + d.getUTCFullYear() }
  function psVal(x) { return +String(x).replace(/\D/g, "") }
  function psDraw() {
    var box = $("#pset"); if (!box) return; var c = PSET, dev = ME && ME.role === "developer", dis = dev ? "" : " disabled";
    if (!PST) PST = { free: String(c.free), price: num(c.price), when: "now", from: "" };
    var s = PST, d1 = new Date(Date.now() + 29 * 36e5).toISOString().slice(0, 10);
    box.innerHTML = '<div class="pgh"><span class="pgi">' + ic("home", 22) + '</span><div class="pgt"><h2>E\'lon joylash <span class="b ' + (c.free ? "ok" : "warn") + '">' + (c.free ? num(c.free) + " ta bepul" : "To\'liq pullik") + '</span></h2><span class="mut">Bepul e\'lonlar soni va undan keyingi har bir e\'lon narxi</span></div></div>' +
      (c.next ? '<div class="pgoff" style="align-items:center">' + ic("bell", 18) + '<span style="flex:1"><b>' + psDate(c.next.from) + " dan:</b> " + (c.next.free ? num(c.next.free) + " ta bepul" : "to\'liq pullik") + ", bitta e\'lon " + sumFmt(c.next.price) + "</span>" + (dev ? '<button type="button" class="btn" data-ps="cancel">Bekor qilish</button>' : "") + "</div>" : "") +
      '<div class="psg"><div class="field"><span>Bepul faol e\'lonlar</span><div class="pstp"><button type="button" class="ib" data-ps="-" aria-label="Kamaytirish"' + dis + '>−</button><input data-pf="free" inputmode="numeric" maxlength="4" aria-label="Bepul faol e\'lonlar soni" value="' + esc(s.free) + '"' + dis + '><button type="button" class="ib" data-ps="+" aria-label="Ko\'paytirish"' + dis + '>+</button></div></div>' +
      '<label class="field">Bitta e\'lon narxi, so\'m<input data-pf="price" inputmode="numeric" maxlength="11" value="' + esc(s.price) + '"' + dis + "></label>" +
      '<div class="field"><span>Qachondan</span><div class="seg" role="group" aria-label="Qachondan">' + [["now", "Darhol"], ["date", "Sanadan"]].map(function (x) { return '<button type="button" data-ps="' + x[0] + '" class="' + (s.when === x[0] ? "on" : "") + '" aria-pressed="' + (s.when === x[0]) + '"' + dis + ">" + x[1] + "</button>" }).join("") + "</div>" +
      (s.when === "date" ? '<input type="date" data-pf="from" aria-label="Boshlanish sanasi" min="' + d1 + '" value="' + esc(s.from) + '">' : "") + "</div></div>" +
      '<div class="psf"><p><span id="pstx">' + psText(psVal(s.free), psVal(s.price)) + '</span><span class="mut">Reklama to\'plami olinsa, joylash bepul. Rieltor paketi va cheksiz hisoblar o\'zgarmaydi.</span></p>' + (dev ? '<button type="button" class="btn pri" data-ps="save">Saqlash</button>' : "") + "</div>";
  }
  function psErr(e) { var c = (e && (e.code + " " + (e.message || ""))) || ""; toast(/bad_date/.test(c) ? "Ertangi yoki undan keyingi sanani tanlang." : /bad_amount/.test(c) ? "Narx kamida 1 000 so'm bo'lishi kerak." : errText(e)) }
  document.addEventListener("input", function (e) { var f = e.target.dataset && e.target.dataset.pf; if (!f || !PST) return; PST[f] = e.target.value; if (f !== "from") $("#pstx").innerHTML = psText(psVal(PST.free), psVal(PST.price)) });
  document.addEventListener("change", function (e) { var f = e.target.dataset && e.target.dataset.pf; if (f === "price" && PST) { PST.price = psVal(PST.price) ? num(psVal(PST.price)) : ""; e.target.value = PST.price } });
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-ps]"); if (!b || !PST) return; var k = b.dataset.ps;
    if (k === "+" || k === "-") { PST.free = String(Math.max(0, Math.min(1000, psVal(PST.free) + (k === "+" ? 1 : -1)))); return psDraw() }
    if (k === "now" || k === "date") { PST.when = k; return psDraw() }
    if (k === "cancel") return ask({ title: "Rejadagi o'zgarish bekor qilinsinmi?", text: "Hozirgi bepul son va narx o'zgarmay qoladi.", ok: "Bekor qilish" }).then(function (v) { if (v) rpc("admin_post_cancel").then(function (c) { PSET = c; PST = null; psDraw(); toast("Reja bekor qilindi") }).catch(psErr) });
    var n = psVal(PST.free), p = psVal(PST.price), from = PST.when === "date" ? PST.from : "", day = from ? from.split("-").reverse().join(".") : "";
    if (String(PST.free).trim() === "" || n > 1000) return toast("Bepul sonni 0 dan 1000 gacha yozing."); if (p < 1000) return toast("Narx kamida 1 000 so'm bo'lishi kerak."); if (PST.when === "date" && !from) return toast("Sanani tanlang.");
    var when = from ? day + " dan boshlab" : "Hozirdan boshlab";
    ask(n ? { title: "Saqlansinmi?", text: when + " har kimga " + num(n) + " ta faol e'lon bepul, keyingi har biri " + sumFmt(p) + " bo'ladi. Faol e'lonlar joyida qoladi.", ok: "Saqlash" }
      : { title: "To'liq pullik davrga o'tilsinmi?", text: when + " har bir yangi e'lon " + sumFmt(p) + " bo'ladi. Faol e'lonlar joyida qoladi, ularning muddatini uzaytirish ham bepul.", word: "PULLIK", ok: "O'tkazish" }).then(function (v) {
      if (!v) return; b.disabled = true;
      rpc("admin_post_save", { p_free: n, p_price: p, p_from: from || null }).then(function (c) { PSET = c; PST = null; PRODS.forEach(function (x) { if (x.code === "slot") x.price = c.price }); psDraw(); toast(from ? "Saqlandi: " + day + " dan kuchga kiradi" : "Saqlandi") }).catch(function (x) { b.disabled = false; psErr(x) });
    });
  });
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-grp]"); if (!b) return;
    var g = PGR3.find(function (x) { return x[0] === b.dataset.grp }), on = b.classList.contains("on");
    ask(on ? { title: "«" + g[1] + "» berkitilsinmi?", text: GOFF[g[0]] + " Narxlar va chegirmalar saqlanib qoladi, allaqachon sotib olinganlar muddati tugaguncha ishlaydi. Foydalanuvchilar o'zgarishni ilovani keyingi ochishda ko'radi.", ok: "Berkitish" }
      : { title: "«" + g[1] + "» ilovada ko'rinsinmi?", text: "Bo'limdagi mahsulotlar ilovada yana ko'rinadi va sotib olinadi. Foydalanuvchilar o'zgarishni ilovani keyingi ochishda ko'radi.", ok: "Ko'rsatish" }).then(function (v) {
      if (!v) return;
      rpc("admin_group_set", { p_grp: g[0], p_on: !on }).then(function () { toast(on ? "«" + g[1] + "» berkitildi." : "«" + g[1] + "» ilovada ko'rinadi."); pricesPage() }).catch(showErr);
    });
  });
  var PRODS = [];
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-pedit]"); if (b) prodDlg(b.dataset.pedit) });
  /* Chegirma maydonlari (umumiy va shaxsiy oynada bir xil) */
  function discFields(st) {
    return '<div class="field">Chegirma<div class="seg" role="group" aria-label="Chegirma turi">' + [["none", "Yo'q"], ["pct", "Foiz"], ["price", "Yangi narx"]].filter(function (x) { return st.noNone ? x[0] !== "none" : true }).map(function (x) {
        return '<button type="button" data-dk="' + x[0] + '" class="' + (st.kind === x[0] ? "on" : "") + '" aria-pressed="' + (st.kind === x[0]) + '">' + x[1] + "</button>" }).join("") + "</div></div>" +
      (st.kind === "none" ? "" : '<label class="field">' + (st.kind === "pct" ? "Chegirma, %" : "Yangi narx, so'm") + '<input id="dv" inputmode="numeric" value="' + esc(st.value || "") + '" placeholder="' + (st.kind === "pct" ? "Masalan: 20" : "Masalan: 149 900") + '"></label>' +
        '<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px"><label class="field">Boshlanishi<input type="date" id="dfrom" value="' + esc(st.from || "") + '"></label><label class="field">Tugashi<input type="date" id="duntil" value="' + esc(st.until || "") + '"></label></div>');
  }
  function prevLine(price, st) {
    if (st.kind === "none" || !st.value) return '<div class="li" style="background:var(--page);border-radius:12px;padding:12px 14px"><span class="mut">Ilovada:</span>&nbsp;<b>' + sumFmt(price) + "</b></div>";
    var d = { kind: st.kind, value: +String(st.value).replace(/\D/g, "") }, n = discPrice(price, d);
    return '<div class="li" style="background:var(--page);border-radius:12px;padding:12px 14px;gap:8px"><span class="mut">Ilovada:</span><s class="mut">' + sumFmt(price) + "</s>→<b>" + sumFmt(n) + '</b><span class="b ok">−' + discPct(price, d) + "%</span></div>";
  }
  function prodDlg(code) {
    var x = PRODS.find(function (p) { return p.code === code }); if (!x) return;
    var st = { price: x.price, hidden: !!x.hidden, kind: x.disc ? x.disc.kind : "none", value: x.disc ? x.disc.value : "", from: x.disc ? ymd(x.disc.from) : "", until: x.disc ? ymd(x.disc.until) : "" };
    var d = document.createElement("div"); d.className = "dlg";
    function draw() {
      d.innerHTML = '<div class="in" role="dialog" aria-modal="true" aria-labelledby="pe-t" style="max-width:480px;max-height:92vh;overflow:auto"><h2 id="pe-t">' + esc(x.title) + "</h2><p>" + esc(x.descr || "") + "</p>" +
        '<label class="field">Narx, so\'m<input id="pp" inputmode="numeric" value="' + num(st.price) + '"></label>' +
        discFields(st) + prevLine(+String(st.price).replace(/\D/g, ""), st) +
        '<div class="acts"><button class="btn soft" type="button" data-x="0">Bekor qilish</button><button class="btn pri" type="button" data-x="1">Saqlash</button></div></div>';
    }
    draw(); document.body.appendChild(d);
    d.addEventListener("input", function (e) { var t = e.target;
      if (t.id === "pp") st.price = t.value; if (t.id === "dv") st.value = t.value; if (t.id === "dfrom") st.from = t.value; if (t.id === "duntil") st.until = t.value;
      if (t.id === "pp" || t.id === "dv") { var box = d.querySelector(".acts").previousElementSibling; box.outerHTML = prevLine(+String(st.price).replace(/\D/g, ""), st) } });
    d.addEventListener("click", function (e) {
      if (e.target === d) return d.remove();
      var k = e.target.closest("[data-dk]"); if (k) { st.kind = k.dataset.dk; draw(); return }
      var b = e.target.closest("[data-x]"); if (!b) return; if (b.dataset.x === "0") return d.remove();
      var price = +String(st.price).replace(/\D/g, ""), val = +String(st.value).replace(/\D/g, "");
      if (!price) return toast("Narxni kiriting");
      if (st.kind === "pct" && !(val >= 1 && val <= 90)) return toast("Chegirma 1% dan 90% gacha bo'lishi kerak");
      if (st.kind === "price" && !(val > 0 && val < price)) return toast("Yangi narx asosiy narxdan kam bo'lishi kerak");
      b.disabled = true; b.textContent = "Saqlanmoqda…";
      rpc("admin_product_save", { p_code: code, p_price: price, p_hidden: false, p_disc_kind: st.kind === "none" ? null : st.kind, p_disc_value: st.kind === "none" ? null : val,
        p_from: st.kind !== "none" && st.from ? st.from : null, p_until: st.kind !== "none" && st.until ? st.until : null })
        .then(function () { d.remove(); toast("Saqlandi"); pricesPage() }).catch(function (e) { b.disabled = false; b.textContent = "Saqlash"; showErr(e) });
    });
  }
  /* Shaxsiy chegirma: foydalanuvchi profilidagi «Chegirma berish» */
  function udiscDlg(uid, uname) {
    var st = { code: "", kind: "pct", value: "", until: "", uses: "1" }, list = null;
    var d = document.createElement("div"); d.className = "dlg";
    function draw() {
      var base = (PRODS.find(function (p) { return p.code === st.code }) || {}).price || 0;
      d.innerHTML = '<div class="in" role="dialog" aria-modal="true" aria-labelledby="ud-t" style="max-width:480px;max-height:92vh;overflow:auto"><h2 id="ud-t">Chegirma berish</h2><p>' + esc(uname || "Foydalanuvchi") + ' uchun shaxsiy chegirma. Faqat shu foydalanuvchi ko\'radi; umumiy chegirma bilan qo\'shilmaydi — arzonrog\'i qo\'llanadi.</p>' +
        (list && list.length ? '<div class="field">Faol chegirmalar' + list.map(function (u) { return '<div class="li" style="background:var(--page);border-radius:12px;padding:10px 14px;gap:10px"><span style="flex:1"><b>' + esc(u.title) + '</b><small>' + (u.kind === "pct" ? "−" + u.value + "%" : sumFmt(u.value)) + " · " + (u.until ? dOnly(u.until) + " gacha" : "muddatsiz") + " · " + u.left + " marta qoldi</small></span><button type=\"button\" class=\"btn soft\" data-udel=\"" + u.id + '">Bekor qilish</button></div>' }).join("") + "</div>" : "") +
        '<label class="field">Mahsulot<select id="ucode"><option value="">Tanlang</option><option value="*"' + (st.code === "*" ? " selected" : "") + '>Barcha mahsulotlar</option>' + PRODS.map(function (p) { return '<option value="' + esc(p.code) + '"' + (st.code === p.code ? " selected" : "") + ">" + esc(p.title) + " · " + num(p.price) + "</option>" }).join("") + "</select></label>" +
        discFields({ kind: st.kind, value: st.value, noNone: 1 }).replace(/<div style="display:grid[\s\S]*$/, "") +
        '<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px"><label class="field">Amal qiladi<input type="date" id="uuntil" value="' + esc(st.until) + '"></label><label class="field">Necha marta<input id="uuses" inputmode="numeric" value="' + esc(st.uses) + '"></label></div>' +
        '<div id="upv">' + (st.code && st.code !== "*" ? prevLine(base, st) : "") + "</div>" +
        '<div class="acts"><button class="btn soft" type="button" data-x="0">Bekor qilish</button><button class="btn pri" type="button" data-x="1"' + (st.code && st.value ? "" : " disabled") + ">Berish</button></div></div>";
    }
    function load() { return Promise.all([PRODS.length ? PRODS : rpc("admin_products").then(function (l) { PRODS = l || []; return PRODS }), rpc("admin_user_discounts", { p_user: uid }).then(function (l) { list = l || [] })]).then(draw) }
    draw(); document.body.appendChild(d); load().catch(showErr);
    d.addEventListener("input", function (e) { var t = e.target; if (t.id === "dv") st.value = t.value; if (t.id === "uuntil") st.until = t.value; if (t.id === "uuses") st.uses = t.value;
      var pv = $("#upv", d), base = (PRODS.find(function (p) { return p.code === st.code }) || {}).price || 0; if (pv) pv.innerHTML = st.code && st.code !== "*" ? prevLine(base, st) : "";
      var ok = $('[data-x="1"]', d); if (ok) ok.disabled = !(st.code && st.value) });
    d.addEventListener("change", function (e) { if (e.target.id === "ucode") { st.code = e.target.value; draw() } });
    d.addEventListener("click", function (e) {
      if (e.target === d) return d.remove();
      var k = e.target.closest("[data-dk]"); if (k) { st.kind = k.dataset.dk; draw(); return }
      var del = e.target.closest("[data-udel]"); if (del) { rpc("admin_user_discount_cancel", { p_id: +del.dataset.udel }).then(function () { toast("Chegirma bekor qilindi"); load() }).catch(showErr); return }
      var b = e.target.closest("[data-x]"); if (!b) return; if (b.dataset.x === "0") return d.remove(); if (b.disabled) return;
      var val = +String(st.value).replace(/\D/g, ""), uses = Math.max(1, +String(st.uses).replace(/\D/g, "") || 1);
      if (st.kind === "pct" && !(val >= 1 && val <= 100)) return toast("Chegirma 1% dan 100% gacha bo'lishi kerak");
      b.disabled = true; b.textContent = "Berilmoqda…";
      rpc("admin_user_discount_add", { p_user: uid, p_code: st.code, p_kind: st.kind, p_value: val, p_until: st.until || null, p_uses: uses })
        .then(function () { d.remove(); toast("Chegirma berildi") }).catch(function (e) { b.disabled = false; b.textContent = "Berish"; showErr(e) });
    });
  }

  /* ---------- 3. Foydalanuvchi profili ---------- */
  function userPage(id) {
    root.innerHTML = shell("users", '<div class="loading">Yuklanmoqda…</div>');
    rpc("admin_user", { p_id: id }).then(function (u) {
      if (route().name !== "user") return;
      var ls = u.listings_by_status || {}, total = 0; Object.keys(ls).forEach(function (k) { total += ls[k] });
      var dv = u.device || {};
      var h = '<div class="hd"><a href="#/users" class="backb">' + ic("left", 22) + 'Foydalanuvchilar</a><div class="tools">' + reloadBtn() + themeBtn() + "</div></div>";
      h += '<section class="prof">' + av("pa", u.id, u.name, u.email) + '<div style="flex:1 1 260px;min-width:0;display:flex;flex-direction:column;gap:8px"><h1>' +
        esc(u.name || "Ism kiritilmagan") + '</h1><span class="mut">' + esc(u.email || u.phone || "") + (provOf(u) ? " · " + esc(PROV[provOf(u)] || provOf(u)) + " orqali" : "") + "</span>" +
        '<div class="row" style="gap:8px">' + (u.blocked ? '<span class="b bad">Bloklangan</span>' : '<span class="b ok">Faol</span>') +
        '<button type="button" class="b acc" data-role="' + esc(u.role || "") + '" style="border:0;cursor:pointer">' + esc(ROLE[u.role] || "Turi belgilanmagan") + " " + ic("edit", 13) + "</button>" + (dv.platform ? '<span class="b mut">' + esc(PLAT[dv.platform]) + "</span>" : "") +
        (dv.lang ? '<span class="b mut">' + esc(LANGN[dv.lang]) + " tili</span>" : "") + "</div></div>" +
        '<div class="row"><button class="btn soft" type="button" data-act="pgrant">' + ic("plus", 18) + "Paket berish</button><button class=\"btn soft\" type=\"button\" data-act=\"udisc\">" + ic("tag", 18) + "Chegirma berish</button><button class=\"btn soft\" type=\"button\" data-act=\"grant\">" + ic("money", 18) + "Hamyonga qo'shish</button><button class=\"btn soft\" type=\"button\" data-act=\"warn\">" + ic("alert", 18) + "Ogohlantirish</button>" +
        '<button class="btn bad" type="button" data-act="block" data-v="' + (u.blocked ? 0 : 1) + '">' + ic("ban", 18) + (u.blocked ? "Blokdan chiqarish" : "Bloklash") + "</button>" +
        /* VAQTINCHA: sinov profillarini tozalash (app_update_8.sql). Kerak bo'lmaganda olib tashlanadi. */
        (ME && ME.role === "developer" ? '<button class="btn bad" type="button" data-act="purge">' + ic("trash", 18) + "Butunlay o'chirish</button>" : "") + "</div></section>";
      h += '<section class="stat4" aria-label="E\'lonlar">' + [["Jami e'lonlar", total, ""], ["Faol", ls.active, "ok"], ["Moderatsiyada", ls.pending, "warn"], ["Rad etilgan", ls.rejected, "bad"], ["Arxivda", ls.archived, ""]].map(function (x) {
        return "<div><span>" + x[0] + '</span><b style="' + (x[2] ? "color:var(--" + x[2] + ")" : "") + '">' + num(x[1] || 0) + "</b></div>";
      }).join("") + "</section>";
      h += '<section class="card" id="ubill" style="margin-bottom:16px"><h2>To\'lovlar va tariflar</h2><div class="mut">Yuklanmoqda…</div></section>';
      h += '<section class="card" id="umeta" style="margin-bottom:16px"><h2>Manba va rieltor sahifasi</h2><div class="mut">Yuklanmoqda…</div></section>';
      var ints = Array.isArray(u.interests) ? u.interests : [];
      h += '<div class="grid2"><section class="card"><h2>Asosiy ma\'lumotlar</h2><dl class="kv">' +
        "<dt>ID</dt><dd><b style=\"font-size:17px\">" + esc(sidFmt(u.sid) || "—") + "</b>" + (u.sid ? '<div class="mut" style="font-size:12px;margin-top:4px">Pul, raqam yoki hisobga oid o\'zgarishdan oldin telefon raqamini ham tasdiqlating.</div>' : "") + "</dd>" +
        "<dt>Telefon</dt><dd>" + (u.phone ? "+998 " + esc(u.phone) + (u.phone_confirmed ? " · tasdiqlangan" : " · tasdiqlanmagan") : "—") + "</dd>" +
        "<dt>Email</dt><dd>" + esc(u.email || "—") + "</dd>" +
        "<dt>Turi</dt><dd>" + esc(ROLE[u.role] || u.role || "—") + ' <button type="button" class="link" data-role="' + esc(u.role || "") + '" style="border:0;background:none;cursor:pointer;font:inherit">o\'zgartirish</button></dd>' +
        "<dt>Qiziqishlar</dt><dd>" + (ints.length ? esc(ints.join(", ")) : "—") + "</dd>" +
        "<dt>Ro'yxatdan o'tgan</dt><dd>" + dt(u.created_at) + "</dd>" +
        "<dt>Oxirgi kirish</dt><dd>" + dt(u.last_sign_in_at) + "</dd>" +
        "<dt>Oxirgi faollik</dt><dd>" + (dv.last_seen ? ago(dv.last_seen) : "—") + "</dd></dl></section>";
      var ll = u.listings || [];
      h += '<section class="card"><div class="ch"><h2>E\'lonlari</h2>' + (ll.length ? '<span>' + num(ll.length) + " ta</span>" : "") + "</div>" + (ll.length ? "<div>" + ll.map(function (l) {
        return '<div class="li"><span style="min-width:0"><b>' + esc(l.title) + "</b><small>" + esc((l.deal === "rent" ? "Ijara · " : "") + l.category + " · " + l.city + " · " + l.price + (l.deal === "rent" ? " / oy" : "") + " · " + dOnly(l.created_at)) +
          (l.moderation_note ? " · " + esc(l.moderation_note) : "") + "</small></span>" + badge(LST, l.status) + "</div>";
      }).join("") + "</div>" : '<p class="mut" style="margin:0">E\'lon joylamagan</p>') + "</section>";
      var ra = u.reports_against || [], ws = u.warnings || [];
      h += '<section class="card"><h2>Shikoyatlar va ogohlantirishlar</h2><div class="stat4">' +
        '<div style="background:var(--page)"><span>Unga kelgan</span><b>' + num(ra.length) + '</b></div><div style="background:var(--page)"><span>U yuborgan</span><b>' + num(u.reports_sent) +
        '</b></div><div style="background:var(--page)"><span>Ogohlantirish</span><b>' + num(ws.length) + "</b></div></div>" +
        (ra.length ? "<div>" + ra.map(function (r) { return '<div class="li"><span><b>' + esc(r.reason) + "</b><small>" + esc((r.reporter || "—") + " · " + ago(r.created_at)) + "</small></span>" + badge(RST, r.status) + "</div>" }).join("") + "</div>" : "") +
        (ws.length ? "<div>" + ws.map(function (w) { return '<div class="li"><span><b>' + esc(w.reason) + "</b><small>" + esc((w.author || "—") + " · " + dt(w.created_at)) + '</small></span><span class="b warn">Ogohlantirish</span></div>' }).join("") + "</div>" : "") +
        "</section>";
      var ns = u.notes || [];
      h += '<section class="card"><div class="row" style="gap:8px"><h2>Moderator izohlari</h2><span class="b mut">Faqat adminlarga ko\'rinadi</span></div>' +
        ns.map(function (n) { return '<div class="box"><span style="white-space:pre-line">' + esc(n.body) + "</span><small>" + esc((n.author || "—") + " · " + dt(n.created_at)) + "</small></div>" }).join("") +
        '<form id="nf" style="display:flex;flex-direction:column;gap:10px"><label class="field">Yangi izoh<textarea name="b" maxlength="1000" placeholder="Masalan: rieltor guvohnomasi tekshirildi"></textarea></label>' +
        '<button class="btn pri" type="submit" style="align-self:flex-end">Saqlash</button></form></section></div>';
      var lg = u.log || [];
      h += '<section class="card"><h2>Harakatlar logi</h2>' + (lg.length ? "<div>" + lg.map(function (g) {
        var why = g.details && (g.details.reason || g.details.note);
        return '<div class="tl"><i></i><span><b style="font-weight:500">' + esc(ACT[g.action] || g.action) + (why ? ": " + esc(why) : "") + "</b><small>" + esc(g.actor || "—") + "</small></span><time>" + dt(g.created_at) + "</time></div>";
      }).join("") + "</div>" : '<p class="mut" style="margin:0">Hali admin harakati yo\'q</p>') + "</section>";
      root.innerHTML = shell("users", h);
      userBill(id); userMeta(id);
      $("#nf").addEventListener("submit", function (e) {
        e.preventDefault(); var b = this.b.value.trim(); if (!b) return;
        rpc("admin_add_note", { p_id: id, p_body: b }).then(function () { toast("Izoh saqlandi."); userPage(id) }).catch(showErr);
      });
      root.dataset.user = id;
    }).catch(showErr);
  }

  /* ---------- 4. E'lonlar ---------- */
  /* Filtr tugmalari tartibi: foydalanuvchi o'zi sudrab joylashtiradi, shu brauzerda saqlanadi */
  var ORDK = "kaleet.admin.ord.";
  function ordSort(key, arr) {
    var o = load(ORDK + key); if (!o || !o.length) return arr;
    return arr.slice().sort(function (a, b) { var i = o.indexOf(a[0]), j = o.indexOf(b[0]); return (i < 0 ? 999 + arr.indexOf(a) : i) - (j < 0 ? 999 + arr.indexOf(b) : j) });
  }
  function ordBtn(key, cls) { return '<button type="button" class="' + cls + ' ordb" data-ord="' + key + '" aria-label="Tugmalar tartibini o\'zgartirish" title="Tartibni o\'zgartirish">' + ic("sort", 16) + "</button>" }
  var ORDS = null;
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-ord]"); if (!b) return;
    e.stopPropagation(); e.preventDefault();
    var box = b.parentElement, on = box.classList.toggle("ordm");
    b.innerHTML = b.classList.contains("navord") ? ic(on ? "check" : "sort", 18) + "<span>" + (on ? "Tayyor" : "Tartibni o'zgartirish") + "</span>" : on ? (b.classList.contains("tab") ? ic("check", 16) : "Tayyor") : ic("sort", 16); b.title = on ? "Tayyor" : "Tartibni o'zgartirish"; b.classList.toggle("on", on);
    if (!on) save(ORDK + b.dataset.ord, $$("[data-oid]", box).map(function (x) { return x.dataset.oid }));
  }, true);
  /* tartiblash rejimida: tugmani bosish filtrlamaydi, faqat sudraladi */
  document.addEventListener("click", function (e) { var c = e.target.closest && e.target.closest(".ordm [data-oid]"); if (c) { e.stopPropagation(); e.preventDefault() } }, true);
  document.addEventListener("pointerdown", function (e) {
    var c = e.target.closest && e.target.closest(".ordm [data-oid]"); if (!c) return;
    e.preventDefault(); ORDS = c; c.classList.add("drag"); try { c.setPointerCapture(e.pointerId) } catch (x) {}
  });
  document.addEventListener("pointermove", function (e) {
    if (!ORDS) return; var box = ORDS.parentElement, br = box.getBoundingClientRect();
    if (e.clientX > br.right - 40) box.scrollLeft += 12; else if (e.clientX < br.left + 40) box.scrollLeft -= 12;   // telefonda chetga yaqinlashganda o'zi suriladi
    var col = getComputedStyle(box).flexDirection === "column";   // chap menyu — ustun bo'lib joylashgan
    var over = $$("[data-oid]", box).filter(function (x) { if (x === ORDS) return false; var r = x.getBoundingClientRect(); return col ? e.clientY >= r.top && e.clientY <= r.bottom : e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top - 8 && e.clientY <= r.bottom + 8 })[0];
    if (!over) return; var r = over.getBoundingClientRect();
    if (col ? e.clientY < r.top + r.height / 2 : e.clientX < r.left + r.width / 2) box.insertBefore(ORDS, over); else box.insertBefore(ORDS, over.nextSibling);
  });
  function ordEnd() { if (ORDS) { ORDS.classList.remove("drag"); ORDS = null } }
  document.addEventListener("pointerup", ordEnd); document.addEventListener("pointercancel", ordEnd);
  var LQ = { s: "active", q: "", cat: "", city: "", page: 0 }, LPS = 24;
  function listingsPage() {
    var p = route().params; if (p.s) LQ.s = p.s; if (p.q != null) LQ.q = p.q;
    root.innerHTML = shell("listings", header("E'lonlar", "Yuklanmoqda…", '<button class="btn soft" type="button" data-term="1">' + ic("clock", 18) + 'Muddat</button><button class="btn soft" type="button" data-ai="cfg">' + ic("shield", 18) + "AI moderatsiya</button>") +
      '<div class="tabs" id="lt" role="group" aria-label="E\'lon holati"></div>' +
      '<div class="row"><label class="search">' + ic("search", 18) + '<span class="sr">Qidirish</span><input id="lq" type="search" value="' + esc(LQ.q) + '" placeholder="Sarlavha, manzil, ism yoki e\'lon raqami"></label>' +
      '<label><span class="sr">Mulk turi</span><select class="sel" id="lcat"><option value="">Barcha turlar</option>' + ["Hovli", "Kvartira", "Ofis", "Do'kon", "Yer maydoni", "Ombor", "O'quv markazi", "Biznes markazi", "Savdo markazi", "Restoran / Kafe"].map(function (c) {
        return '<option' + (LQ.cat === c ? " selected" : "") + ">" + esc(c) + "</option>";
      }).join("") + '</select></label><label><span class="sr">Hudud</span><select class="sel" id="lcity"><option value="">Barcha hududlar</option></select></label></div>' +
      '<div id="lg"><div class="loading">Yuklanmoqda…</div></div>');
    $("#lq").addEventListener("input", debounce(function (e) { LQ.q = e.target.value.trim(); LQ.page = 0; loadListings() }, 300));
    $("#lcat").addEventListener("change", function (e) { LQ.cat = e.target.value; LQ.page = 0; loadListings() });
    $("#lcity").addEventListener("change", function (e) { LQ.city = e.target.value; LQ.page = 0; loadListings() });
    loadListings();
  }
  function loadListings() {
    return rpc("admin_listings", { p_status: LQ.s, p_search: LQ.q, p_category: LQ.cat, p_city: LQ.city, p_limit: LPS, p_offset: LQ.page * LPS }).then(function (r) {
      if (route().name !== "listings") return;
      var c = r.counts || {}, all = 0; Object.keys(c).forEach(function (k) { all += c[k] });
      NAVC.pending = c.pending || 0; NAVC.review = c.review || 0;
      var rv = c.review || 0, pd = c.paid || 0; delete c.review; delete c.paid; all = 0; Object.keys(c).forEach(function (k) { all += c[k] });
      $(".hd p").textContent = "Jami " + num(all) + " ta e'lon";
      $("#lt").innerHTML = ordSort("listings", [["review", "To'lovli · tekshirilmagan"], ["pending", "Moderatsiyada"], ["active", "Faol"], ["paid", "Pullik"], ["rejected", "Rad etilgan"], ["archived", "Arxiv"], ["all", "Hammasi"]]).map(function (x) {
        var n = x[0] === "all" ? all : x[0] === "review" ? rv : x[0] === "paid" ? pd : c[x[0]] || 0;
        return '<button type="button" class="tab' + (LQ.s === x[0] ? " on" : "") + '" data-ls="' + x[0] + '" data-oid="' + x[0] + '" aria-pressed="' + (LQ.s === x[0]) + '">' + x[1] + ' <span class="b ' + (x[0] === "review" && n ? "warn" : "mut") + '" style="height:22px">' + num(n) + "</span></button>";
      }).join("") + ordBtn("listings", "tab");
      var cs = $("#lcity"); if (cs.options.length <= 1) (r.cities || []).sort().forEach(function (x) { var o = document.createElement("option"); o.textContent = x; o.value = x; if (x === LQ.city) o.selected = true; cs.appendChild(o) });
      var rows = r.rows || [];
      LROWS = {}; rows.forEach(function (l) { LROWS[l.id] = l });
      $("#lg").innerHTML = rows.length ? '<div class="kgrid">' + rows.map(kCard).join("") + "</div>" +
        (r.total > LPS ? '<section class="card flush" style="margin-top:16px">' + pager(LQ.page, LPS, r.total, "l") + "</section>" : "")
        : '<div class="card empty">' + (LQ.s === "pending" ? "Moderatsiya kutayotgan e'lon yo'q" : LQ.s === "review" ? "Tekshirilmagan pullik e'lon yo'q" : "Mos e'lon topilmadi") + "</div>";
      if (rows.length) aiMark(rows);
    }).catch(showErr);
  }
  function som(n) { return num(n) + " so'm" }

  /* ---------- E'lon: ilovadagi kartochka va ochilgan sahifa ---------- */
  var LROWS = {}, DW = null;
  var KI = { top: '<path d="M5 21V4h11l-2 4 2 4H5"/>', vip: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>' };
  function kic(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + KI[n] + "</svg>" }
  function kOn(t) { return t && Date.parse(t) > Date.now() }
  function kAgo(s) { if (!s) return ""; var d = Math.floor((Date.now() - Date.parse(s)) / 864e5); return d <= 0 ? "bugun" : d === 1 ? "kecha" : d < 7 ? d + " kun oldin" : dOnly(s) }
  function kPrice(l) { return esc(l.price) + (l.deal === "rent" ? '<small> / oy</small>' : "") }
  function kRole(r) { return r === "owner" ? '<span class="srt o">Egasidan</span> · ' : r === "realtor" ? '<span class="srt">Rieltor</span> · ' : "" }
  function kImgs(l) { var a = (l.images || []).filter(function (u) { return /^(https:\/\/|data:image\/)/.test(u) }); if (!a.length && l.image) a = [l.image]; return a }
  function kPhone(l) { var p = String(l.contact_phone || l.owner_phone || "").replace(/\D/g, "").replace(/^998/, ""); return p.length === 9 ? "+998 " + p.slice(0, 2) + " " + p.slice(2, 5) + " " + p.slice(5, 7) + " " + p.slice(7) : p ? "+" + p : "" }
  function kBadges(l) { return (kOn(l.vip_until) ? '<i class="v">' + kic("vip") + "VIP</i>" : "") + (kOn(l.top_until) ? '<i class="t">' + kic("top") + "TOP</i>" : "") }
  function kActs(l, big) {
    var a = "", paid = !!l.paid_at, id = l.id, sz = big ? "" : " sm";
    if (l.review_needed) a += '<button class="btn pri' + sz + '" type="button" data-rev="' + id + '">' + ic("check", 18) + "Ko'rib chiqildi</button>";
    if (l.status === "pending") a += '<button class="btn bad' + sz + '" type="button" data-mod="rejected" data-id="' + id + '">' + ic("x", 18) + 'Rad etish</button><button class="btn okb' + sz + '" type="button" data-mod="active" data-id="' + id + '">' + ic("check", 18) + "Tasdiqlash</button>";
    else if (l.status === "active") a += (big ? "" : '<button class="btn soft' + sz + '" type="button" data-open="' + id + '">' + ic("eye", 18) + "Ochish</button>") +
      (paid ? "" : '<button class="btn soft' + sz + '" type="button" data-mod="archived" data-id="' + id + '">' + ic("arch", 18) + "Arxiv</button>") +
      (paid ? "" : '<button class="btn bad' + sz + '" type="button" data-mod="rejected" data-id="' + id + '">' + ic("x", 18) + "Rad etish</button>");
    else if (l.status === "rejected" || l.status === "archived") a += (big ? "" : '<button class="btn soft' + sz + '" type="button" data-open="' + id + '">' + ic("eye", 18) + "Ochish</button>") + '<button class="btn okb' + sz + '" type="button" data-mod="active" data-id="' + id + '">' + ic("check", 18) + (l.status === "rejected" ? "Qayta faollashtirish" : "Faollashtirish") + "</button>";
    return a;
  }
  function kStrip(l) {
    var t = '<span class="no">№ ' + l.id + "</span>" + badge(LST, l.status) + (l.deal === "rent" ? '<span class="b acc">Ijara</span>' : "") +
      (l.closed_reason ? '<span class="b ok">' + (l.closed_reason === "rented" ? "Ijaraga berildi" : "Sotildi") + "</span>" : "") +
      (l.edited_at && (l.status === "pending" || l.review_needed) ? '<span class="b acc">Tahrirlangan</span>' : "") +
      (l.review_needed && !l.edited_at ? '<span class="b warn">To\'lov bilan faollashgan</span>' : l.paid_at && !l.review_needed ? '<span class="b acc">Pullik</span>' : "") +
      (l.dups && l.dups.length ? '<span class="b warn" title="Bir xil telefon yoki egasi">O\'xshash: ' + l.dups.map(function (x) { return "№ " + x }).join(", ") + "</span>" : "");
    var ph = kPhone(l);
    return '<div class="kstrip">' + t + '<span style="flex:1"></span>' + (ph ? '<a class="kph" href="tel:' + esc(ph.replace(/ /g, "")) + '">' + ic("phone", 14) + esc(ph) + "</a>" : "") + "</div>" +
      (l.moderation_note ? '<div class="kmn">' + esc(l.moderation_note) + "</div>" : "");
  }
  function kCard(l) {
    var im = kImgs(l), n = im.length;
    return '<div class="kitem"><article class="card' + (kOn(l.vip_until) ? " vip" : "") + '" data-open="' + l.id + '"><div class="pic"' + (im[0] ? ' style="background-image:url(\'' + esc(im[0]) + '\')"' : "") + ">" +
      (im[0] ? "" : ic("photo", 44)) + '<span class="pbd">' + kBadges(l) + "</span>" + (n > 1 ? '<span class="pcnt">' + n + " rasm</span>" : "") + "</div>" +
      '<div class="info"><div class="top"><div class="price">' + kPrice(l) + '</div><div class="when">' + kRole(l.owner_role) + kAgo(l.bumped_at && Date.parse(l.bumped_at) > Date.parse(l.created_at) ? l.bumped_at : l.created_at) + "</div></div>" +
      '<div class="name">' + esc(l.title) + '</div><div class="meta">' + esc([l.address, l.city].filter(Boolean).join(", ")) + "</div>" + (l.details ? '<div class="meta">' + esc(l.details) + "</div>" : "") + "</div></article>" +
      kStrip(l) + '<div class="kacts">' + kActs(l) + "</div></div>";
  }
  /* ---------- Reels (app_update_44) ---------- */
  var RHOST = "https://reels.kaleet.uz/", RQ = { s: "review" }, RROWS = {}, RCFG = {};
  var RST = { review: ["Tasdiq kutyapti", "warn"], checking: ["AI ko'ryapti", "mut"], live: ["Faol", "ok"], rejected: ["Rad etilgan", "bad"], hidden: ["Berkitilgan", "mut"] };
  var RCK = [["property", "Ko'chmas mulk", "Ko'chmas mulk emas"], ["safe", "Nomaqbul narsa yo'q", "Nomaqbul narsa bor"], ["clean", "Raqam, havola, belgi yo'q", "Raqam, havola yoki belgi bor"], ["matches", "E'longa mos", "E'longa mos emas"]];
  var RWHY = ["Videoda telefon raqami yoki havola bor", "Video ko'chmas mulk haqida emas", "Boshqa ilova yoki kanal belgisi bor", "Video e'longa mos emas", "Nomaqbul kontent", "Video juda qorong'i yoki tushunarsiz"];
  function rTime(ms) { var t = Math.round(ms / 1000); return Math.floor(t / 60) + ":" + ("0" + t % 60).slice(-2) }
  function rAi(x) {
    if (!x.verdict) return x.status === "checking" ? '<span class="b mut">AI: tekshirilmoqda</span>' : "";
    var v = AIV[x.verdict]; return '<span class="b ' + v[0] + '">' + v[1] + (x.confidence != null && x.verdict !== "error" ? " · " + x.confidence + "%" : "") + "</span>";
  }
  function rActs(x, big) {
    var c = big ? "" : " sm", b = function (st, cls, icn, t) { return '<button class="btn ' + cls + c + '" type="button" data-reel="' + st + '" data-id="' + x.id + '">' + ic(icn, 18) + t + "</button>" };
    if (x.status === "review" || x.status === "checking") return b("rejected", "bad", "x", "Rad etish") + b("live", "okb", "check", "Tasdiqlash");
    if (x.status === "live") return b("hidden", "soft", "eye", "Berkitish") + b("rejected", "bad", "x", "Rad etish");
    return b("live", "okb", "check", "Faollashtirish");
  }
  function rCard(x) {
    var w = (x.reasons || []);
    return '<div class="kitem rl"><article class="card" data-ropen="' + x.id + '"><div class="pic" style="background-image:url(\'' + esc(RHOST + x.cover) + '\')"><span class="rlp">' + ic("reel", 22) + '</span><span class="rlt">' + rTime(x.ms) + '</span><div class="rlb"><b>' + kPrice(x) + "</b><span>" + esc(x.title) + "</span><small>" + esc(x.address) + "</small></div></div></article>" +
      '<div class="kstrip">' + (x.status === "review" ? "" : badge(RST, x.status)) + rAi(x) + '<span style="flex:1"></span><span class="no">' + ago(x.created_at) + "</span></div>" +
      (w.length && x.status === "review" ? '<div class="kai">' + ic("alert", 16) + "<span>" + w.map(esc).join(" · ") + "</span></div>" : "") +
      (x.note ? '<div class="kmn">' + esc(x.note) + "</div>" : "") + '<div class="kacts">' + rActs(x) + "</div></div>";
  }
  /* Boshqa bo'limda turganda ham menyuda navbat soni ko'rinsin */
  function reelCount() {
    rpc("admin_reels").then(function (r) { NAVC.reels = r.counts && r.counts.review || 0; var a = $('.nav a[data-oid="reels"]'); if (NAVC.reels && a && !$(".cnt", a)) a.insertAdjacentHTML("beforeend", '<span class="cnt">' + num(NAVC.reels) + "</span>") }).catch(function () {});
  }
  function reelsPage() {
    var p = route().params; if (p.s) RQ.s = p.s;
    root.innerHTML = shell("reels", header("Reels", "Yuklanmoqda…", '<button class="btn soft" type="button" data-rcfg="1">' + ic("shield", 18) + "Sozlamalar</button>") +
      '<div class="tabs" id="rt" role="group" aria-label="Reels holati"></div><div id="rg"><div class="loading">Yuklanmoqda…</div></div>');
    loadReels();
  }
  function loadReels() {
    return rpc("admin_reels", { p_status: RQ.s }).then(function (r) {
      var c = r.counts || {}; NAVC.reels = c.review || 0; RCFG = r.cfg || {};
      if (route().name !== "reels") return;
      var all = 0; ["review", "checking", "live", "rejected", "hidden"].forEach(function (k) { all += c[k] || 0 });
      $(".hd p").textContent = "Jami " + num(all) + " ta video" + (RCFG.mode === "auto" ? " · toza videolar o'zi chiqadi" : " · har birini siz tasdiqlaysiz");
      $("#rt").innerHTML = [["review", "Tasdiq kutyapti"], ["checking", "AI ko'ryapti"], ["live", "Faol"], ["rejected", "Rad etilgan"], ["hidden", "Berkitilgan"], ["all", "Hammasi"]].map(function (x) {
        var n = x[0] === "all" ? all : c[x[0]] || 0;
        return '<button type="button" class="tab' + (RQ.s === x[0] ? " on" : "") + '" data-rtab="' + x[0] + '" aria-pressed="' + (RQ.s === x[0]) + '">' + x[1] + ' <span class="b ' + (x[0] === "review" && n ? "warn" : "mut") + '" style="height:22px">' + num(n) + "</span></button>";
      }).join("");
      var a = r.items || []; RROWS = {}; a.forEach(function (x) { RROWS[x.id] = x });
      $("#rg").innerHTML = a.length ? '<div class="kgrid rgrid">' + a.map(rCard).join("") + "</div>" : '<div class="card empty">' + (RQ.s === "review" ? "Tasdiq kutayotgan Reels yo'q" : "Bu yerda hozircha Reels yo'q") + "</div>";
    }).catch(function (e) { if (route().name === "reels") $("#rg").innerHTML = '<div class="card empty">' + esc(errText(e)) + "</div>" });
  }
  function openReel(id) {
    var x = RROWS[id]; if (!x) return; closeListing();
    var ck = x.checks || {}, w = x.reasons || [], d = document.createElement("div"); d.className = "dw";
    function kv(k, v) { return "<div><span>" + k + "</span><b>" + v + "</b></div>" }
    var ai = '<div class="dbox dai"><h4>AI xulosasi</h4><div class="daih">' + (rAi(x) || '<span class="b mut">AI tekshirmagan</span>') + (x.checked_at ? '<small class="mut">' + dt(x.checked_at) + "</small>" : "") + "</div>" +
      (x.verdict === "error" ? "<p>AI videoni tekshira olmadi. O'zingiz ko'rib qaror qiling.</p>" : w.length ? '<ul class="daiw">' + w.map(function (y) { return "<li>" + esc(y) + "</li>" }).join("") + "</ul>" : x.verdict === "ok" ? '<p style="margin-bottom:8px">Muammo topilmadi.</p>' : "") +
      '<div class="daic">' + RCK.filter(function (c) { return c[0] in ck }).map(function (c) { return '<span class="' + (ck[c[0]] ? "y" : "n") + '">' + ic(ck[c[0]] ? "check" : "x", 14) + esc(ck[c[0]] ? c[1] : c[2]) + "</span>" }).join("") + "</div>" +
      (ck.speech ? '<p><span class="mut">Videoda aytilgani:</span> ' + esc(ck.speech) + "</p>" : "") + "</div>";
    d.innerHTML = '<div class="dwb" data-dwx="1"></div><div class="dwp rdw" role="dialog" aria-modal="true" aria-label="Reels № ' + id + '"><div class="dapp"><div class="rvid"><video src="' + esc(RHOST + x.video) + '" poster="' + esc(RHOST + x.cover) + '" controls playsinline loop preload="metadata"></video><button class="dbk" type="button" data-dwx="1" aria-label="Yopish">' + ic("left", 26) + "</button></div></div>" +
      '<div class="dside"><div class="dshd"><span class="no">Reels № ' + id + "</span>" + badge(RST, x.status) + '<span style="flex:1"></span><button class="ib" type="button" data-dwx="1" aria-label="Yopish">' + ic("x", 20) + "</button></div>" +
      '<div class="dacts">' + rActs(x, true) + "</div>" + (x.note ? '<div class="dbox"><h4>Rad etish sababi</h4><p>' + esc(x.note) + "</p></div>" : "") + ai +
      '<div class="dbox"><h4>Biriktirilgan e\'lon</h4><div class="dkv">' + kv("E'lon", '<a class="link" href="#/listings?s=all&q=' + x.listing_id + '">№ ' + x.listing_id + "</a>") + kv("Narxi", kPrice(x)) + kv("Nomi", esc(x.title)) + kv("Manzil", esc(x.address)) + kv("Holati", badge(LST, x.listing_status)) + "</div>" +
      (x.listing_status !== "active" ? '<p class="mut" style="margin-top:8px;font-size:13px">E\'lon faol bo\'lmaguncha video lentada ko\'rinmaydi.</p>' : "") + "</div>" +
      '<div class="dbox"><h4>Joylagan</h4><a class="downer" href="#/user/' + esc(x.owner_id) + '">' + av("ua", x.owner_id, x.owner_name) + "<span><b>" + esc(x.owner_name || "—") + "</b><small>" + dt(x.created_at) + " · " + rTime(x.ms) + (x.bytes ? " · " + (x.bytes / 1048576).toFixed(1).replace(".", ",") + " MB" : "") + "</small></span>" + ic("right", 18) + "</a></div></div>" +
      '<div class="dbar"><div class="dbt"><span class="no">Reels № ' + id + "</span>" + rAi(x) + '</div><div class="dbb">' + rActs(x, true) + "</div></div></div>";
    document.body.appendChild(d); DW = { el: d, id: "r" + id }; document.body.classList.add("dwon");
    requestAnimationFrame(function () { d.classList.add("open"); var v = $("video", d); if (v && v.play) { var q = v.play(); if (q && q.catch) q.catch(function () {}) } });
  }
  function reelSet(id, st, note) {
    return rpc("admin_reel_set", { p_id: +id, p_status: st, p_note: note || null }).then(function () {
      closeListing(); toast(st === "live" ? "Tasdiqlandi. Reels lentaga chiqdi." : st === "hidden" ? "Berkitildi." : "Rad etildi."); loadReels();
    }).catch(function (e) { toast(errText(e)) });
  }
  function reelReject(id) {
    var x = RROWS[id] || {}, d = document.createElement("div"); d.className = "dlg";
    d.innerHTML = '<form class="in" role="dialog" aria-modal="true" aria-labelledby="rr-t" novalidate><h2 id="rr-t">Reels\'ni rad etish</h2><p>Sababni foydalanuvchi ko\'radi.</p><div class="chips wr">' +
      RWHY.map(function (t) { return '<button type="button" class="chip sm" data-w="' + esc(t) + '">' + esc(t) + "</button>" }).join("") + '</div><label class="field">Sabab<textarea maxlength="500" placeholder="Sababni tanlang yoki yozing">' + esc(x.ai_note || "") + "</textarea></label>" +
      '<div class="acts"><button class="btn soft" type="button" data-x="0">Bekor qilish</button><button class="btn bad" type="submit">Rad etish</button></div></form>';
    document.body.appendChild(d);
    var ta = $("textarea", d);
    function close() { d.remove(); document.removeEventListener("keydown", key) }
    function key(e) { if (e.key === "Escape") close() }
    document.addEventListener("keydown", key);
    d.addEventListener("click", function (e) {
      if (e.target === d || e.target.closest('[data-x="0"]')) return close();
      var c = e.target.closest("[data-w]"); if (c) { $$(".chip", d).forEach(function (y) { y.classList.toggle("on", y === c) }); ta.value = c.dataset.w }
    });
    $("form", d).addEventListener("submit", function (e) { e.preventDefault(); var v = ta.value.trim(); if (!v) { ta.focus(); return } close(); reelSet(id, "rejected", v) });
  }
  function reelCfg() {
    var c = RCFG, dev = ME && ME.role === "developer", d = document.createElement("div"); d.className = "dlg";
    var sw = function (k, on, t, sub) { return '<div class="aisw"><span><b>' + t + "</b><small>" + sub + '</small></span><button type="button" class="sw' + (on ? " on" : "") + '" role="switch" aria-checked="' + !!on + '" data-k="' + k + '" aria-label="' + esc(t) + '"' + (dev ? "" : " disabled") + "><i></i></button></div>" };
    d.innerHTML = '<form class="in" role="dialog" aria-modal="true" aria-labelledby="rc-t" novalidate><h2 id="rc-t">Reels sozlamalari</h2><p>Gemini har bir videoni ovozi bilan tekshiradi. AI javob bermasa ham video o\'zi chiqib ketmaydi.</p>' +
      sw("enabled", c.enabled, "Reels joylash", "O'chirilsa, yangi video qabul qilinmaydi. Eskilari qoladi") +
      sw("mode", c.mode === "auto", "Avtomatik tasdiqlash", "Ishonchli videolar darhol faol bo'ladi, aniq qoidabuzarlik rad etiladi. Sizga faqat shubhalilari keladi") +
      '<div class="rm2"><label class="field">Bepul Reels soni<input name="free" type="number" min="0" max="100" value="' + esc(c.free) + '"' + (dev ? "" : " disabled") + '></label><label class="field">AI kunlik chegarasi<input name="daily" type="number" min="0" max="5000" value="' + esc(c.daily) + '"' + (dev ? "" : " disabled") + '></label></div><div class="err" role="alert" hidden></div>' +
      '<div class="acts"><button class="btn soft" type="button" data-x="0">Yopish</button>' + (dev ? '<button class="btn pri" type="submit">Saqlash</button>' : "") + "</div></form>";
    document.body.appendChild(d);
    var f = $("form", d);
    function close() { d.remove(); document.removeEventListener("keydown", key) }
    function key(e) { if (e.key === "Escape") close() }
    document.addEventListener("keydown", key);
    d.addEventListener("click", function (e) {
      if (e.target === d || e.target.closest('[data-x="0"]')) return close();
      var b = e.target.closest(".sw[data-k]"); if (b && !b.disabled) { var on = !b.classList.contains("on"); b.classList.toggle("on", on); b.setAttribute("aria-checked", on) }
    });
    f.addEventListener("submit", function (e) {
      e.preventDefault(); var on = function (k) { return $('.sw[data-k="' + k + '"]', f).classList.contains("on") }, n = function (v, z) { return v === "" ? z : +v };
      rpc("admin_reels_save", { p: { enabled: on("enabled"), mode: on("mode") ? "auto" : "advise", free: n(f.free.value, c.free), daily: n(f.daily.value, c.daily) } }).then(function () { close(); toast("Saqlandi."); loadReels() })
        .catch(function (x) { var er = $(".err", f); er.hidden = false; er.textContent = errText(x) });
    });
  }
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-rtab],[data-ropen],[data-reel],[data-rcfg]"); if (!t) return;
    var d = t.dataset;
    if (d.rtab) { RQ.s = d.rtab; loadReels() }
    else if (d.rcfg) reelCfg();
    else if (d.reel) { if (d.reel === "rejected") reelReject(d.id); else { t.disabled = true; reelSet(d.id, d.reel).then(function () { t.disabled = false }) } }
    else openReel(d.ropen);
  });

  /* ---------- Reklamasiz e'lon muddati (app_update_48) ---------- */
  function termCfg() {
    rpc("admin_term").then(function (c) {
      var dev = ME && ME.role === "developer", d = document.createElement("div"); d.className = "dlg";
      function kv(v, t) { return "<div><b>" + num(v) + "</b><small>" + t + "</small></div>" }
      d.innerHTML = '<form class="in" role="dialog" aria-modal="true" aria-labelledby="tc-t" novalidate><h2 id="tc-t">E\'lon muddati</h2><p>Muddati tugagan e\'lon o\'chirilmaydi, berkitiladi. Egasi uni bepul uzaytiradi. TOP va VIP turganda muddat o\'tmaydi.</p>' +
        '<div class="tst">' + kv(c.active, "faol e\'lon") + kv(c.soon, "javob kutilyapti") + kv(c.expired, "muddati tugagan") + "</div>" +
        '<div class="aisw"><span><b>Muddat yoqilgan</b><small>Yoqilgan kundan hamma e\'lonning muddati yangidan boshlanadi, hech narsa birdaniga berkilmaydi</small></span><button type="button" class="sw' + (c.enabled ? " on" : "") + '" role="switch" aria-checked="' + !!c.enabled + '" aria-label="Muddat yoqilgan"' + (dev ? "" : " disabled") + "></button></div>" +
        '<label class="field">Necha kun faol turadi<input name="days" type="number" min="7" max="180" value="' + esc(c.days) + '"' + (dev ? "" : " disabled") + '></label><p class="mut" style="font-size:13px;margin-top:6px">Egasiga ' + esc(c.warn) + " kun oldin xabar boradi." + '</p><p class="err" role="alert" hidden></p>' +
        '<div class="acts"><button class="btn soft" type="button" data-x="0">Yopish</button>' + (dev ? '<button class="btn pri" type="submit">Saqlash</button>' : "") + "</div></form>";
      document.body.appendChild(d);
      var f = $("form", d);
      function close() { d.remove(); document.removeEventListener("keydown", key) }
      function key(e) { if (e.key === "Escape") close() }
      document.addEventListener("keydown", key);
      d.addEventListener("click", function (e) {
        if (e.target === d || e.target.closest('[data-x="0"]')) return close();
        var b = e.target.closest(".sw"); if (b && !b.disabled) { var on = !b.classList.contains("on"); b.classList.toggle("on", on); b.setAttribute("aria-checked", on) }
      });
      f.addEventListener("submit", function (e) {
        e.preventDefault(); var n = +f.days.value, er = $(".err", f);
        if (!(n >= 7 && n <= 180)) { er.hidden = false; er.textContent = "7 dan 180 gacha kun yozing."; return f.days.focus() }
        rpc("admin_term_save", { p: { enabled: $(".sw", f).classList.contains("on"), days: n } }).then(function (r) { close(); toast(r.enabled ? "Saqlandi. Muddat: " + r.days + " kun." : "Saqlandi. Muddat o'chiq.") })
          .catch(function (x) { er.hidden = false; er.textContent = errText(x) });
      });
    }).catch(function (e) { toast(errText(e)) });
  }
  document.addEventListener("click", function (e) { if (e.target.closest("[data-term]")) termCfg() });

  /* ---------- AI moderatsiya (app_update_43) ---------- */
  var AIV = { ok: ["ok", "AI: ishonchli"], warn: ["warn", "AI: shubhali"], bad: ["bad", "AI: qoidabuzar"], error: ["mut", "AI: xato"] };
  function aiBadge(a, st) {
    if (!a) return st === "pending" ? '<span class="b mut" title="AI tekshiruvi kutilmoqda">AI: tekshirilmoqda</span>' : "";
    if (a.stale && st === "pending") return '<span class="b mut" title="E\'lon tahrirlangan — qayta tekshirilmoqda">AI: qayta tekshirilmoqda</span>';
    if (a.action === "approved") return '<span class="b ok" title="AI avtomatik tasdiqladi">AI tasdiqladi</span>';
    if (a.action === "rejected") return '<span class="b bad" title="AI avtomatik rad etdi">AI rad etdi</span>';
    var v = AIV[a.verdict]; return v ? '<span class="b ' + v[0] + '">' + v[1] + (a.confidence != null && a.verdict !== "error" ? " · " + a.confidence + "%" : "") + "</span>" : "";
  }
  function aiWhy(a) { return a ? (a.reasons || []).concat(a.rules || []) : [] }
  function aiMark(rows) {
    rpc("admin_ai_for", { p_ids: rows.map(function (l) { return l.id }) }).then(function (m) {
      if (route().name !== "listings") return;
      rows.forEach(function (l) {
        var a = m[l.id], art = $('.kitem article[data-open="' + l.id + '"]'); if (!art) return;
        var it = art.parentNode, sp = $(".kstrip", it), b = aiBadge(a, l.status); if (!sp || !b) return;
        var no = $(".no", sp), stb = no.nextElementSibling; (stb && stb.classList.contains("b") ? stb : no).insertAdjacentHTML("afterend", b);
        var why = aiWhy(a);
        if (l.status === "pending" && why.length && !a.stale) sp.insertAdjacentHTML("afterend", '<div class="kai">' + ic("alert", 16) + "<span>" + why.map(esc).join(" · ") + "</span></div>");
      });
    }).catch(function () { /* SQL 43 hali ishga tushirilmagan */ });
  }
  function aiBox(id, st) {
    rpc("admin_ai_for", { p_ids: [+id] }).then(function (m) {
      if (!DW || DW.id != id) return;
      var a = m[id], acts = $(".dside .dacts", DW.el); if (!acts) return;
      if (!a && st !== "pending") return;
      var why = aiWhy(a), ck = a && a.checks || {}, CK = [["photos_property", "Rasmlar — ko'chmas mulk"], ["photos_clean", "Rasmlar toza"], ["photos_safe", "Rasmlar maqbul"], ["matches", "Matn va rasmlar mos"], ["text_clean", "Matn toza"], ["price_ok", "Narx mos"]];
      var h = '<div class="dbox dai"><h4>AI tekshiruvi</h4>' + (!a ? '<p class="mut" style="margin:0;font-size:14px">Tekshirilmoqda… Odatda bir necha soniya.</p>' :
        '<div class="daih">' + aiBadge(a, st) + '<small class="mut">' + dt(a.checked_at) + "</small></div>" +
        (a.verdict === "error" ? '<p class="mut" style="margin:0;font-size:13px">' + esc(a.error || "AI javob bermadi") + "</p>" : "") +
        (why.length ? '<ul class="daiw">' + why.map(function (x) { return "<li>" + esc(x) + "</li>" }).join("") + "</ul>" : (a.verdict === "ok" ? '<p style="margin:0;font-size:14px">Muammo topilmadi.</p>' : "")) +
        (Object.keys(ck).length ? '<div class="daic">' + CK.filter(function (c) { return c[0] in ck }).map(function (c) {
          return '<span class="' + (ck[c[0]] ? "y" : "n") + '">' + ic(ck[c[0]] ? "check" : "x", 14) + esc(c[1]) + "</span>";
        }).join("") + "</div>" : "") +
        (a.note ? '<p style="margin:0;font-size:13px"><span class="mut">Egasiga yozilgan sabab:</span> ' + esc(a.note) + "</p>" : "")) +
        (st === "pending" && ME && ME.role === "developer" ? '<button class="btn soft sm" type="button" data-ai="re" data-id="' + id + '">' + ic("refresh", 16) + "Qayta tekshirish</button>" : "") + "</div>";
      acts.insertAdjacentHTML("afterend", h);
    }).catch(function () { });
  }
  function aiCfgOpen() {
    rpc("admin_ai_stats", { p_days: 30 }).then(function (s) {
      var c = s.cfg || {}, dev = ME && ME.role === "developer", d = document.createElement("div"); d.className = "dlg";
      var sw = function (k, t, sub) { return '<div class="aisw"><span><b>' + t + "</b><small>" + sub + '</small></span><button type="button" class="sw' + (c[k] ? " on" : "") + '" role="switch" aria-checked="' + !!c[k] + '" data-k="' + k + '" aria-label="' + esc(t) + '"' + (dev ? "" : " disabled") + "><i></i></button></div>" };
      var n = function (k, v) { return '<div class="aist"><b>' + v + "</b><span>" + k + "</span></div>" };
      d.innerHTML = '<form class="in" role="dialog" aria-modal="true" aria-labelledby="ai-t" novalidate><h2 id="ai-t">AI moderatsiya</h2>' +
        "<p>Claude Haiku 5.5 har bir yangi va tahrirlangan e'lonni tekshiradi. Shubhali e'lonlar «Moderatsiyada» ro'yxatida qoladi.</p>" +
        '<div class="aigr">' + n("tekshirildi (30 kun)", num(s.checked)) + n("avtomatik tasdiqlandi", num(s.approved)) + n("avtomatik rad etildi", num(s.rejected)) + n("sizga qoldi", num(s.manual)) +
        n("AI adashgan (siz qaytargan)", num(s.overruled)) + n("xarajat (30 kun)", usd(+s.cost || 0)) + "</div>" +
        '<p class="mut" style="margin-top:-6px;font-size:13px">Bugun ' + num(s.today) + " ta tekshirildi · kunlik chegara " + num(c.daily) + (s.errors ? " · " + num(s.errors) + " ta xato" : "") + "</p>" +
        sw("enabled", "AI tekshiruvi", "O'chirilsa — hamma e'lon odatdagidek qo'lda moderatsiya qilinadi") +
        sw("auto_approve", "Ishonchlilarini avtomatik tasdiqlash", "AI ishonchi " + c.min_ok + "% va undan yuqori bo'lsa") +
        sw("auto_reject", "Qoidabuzarlarni avtomatik rad etish", "AI ishonchi " + c.min_bad + "% va undan yuqori bo'lsa · egasiga sabab bilan xabar boradi") +
        '<label class="field">Kunlik chegara (e\'lon)<input name="daily" type="number" min="1" max="5000" value="' + esc(c.daily) + '"' + (dev ? "" : " disabled") + "></label>" +
        '<div class="err" role="alert" hidden></div>' +
        '<div class="acts"><button class="btn soft" type="button" data-x="0">Yopish</button>' + (dev ? '<button class="btn pri" type="submit">Saqlash</button>' : "") + "</div></form>";
      document.body.appendChild(d);
      var f = $("form", d);
      function close() { d.remove(); document.removeEventListener("keydown", key) }
      function key(e) { if (e.key === "Escape") close() }
      document.addEventListener("keydown", key);
      d.addEventListener("click", function (e) {
        if (e.target === d || e.target.closest('[data-x="0"]')) { close(); return }
        var b = e.target.closest(".sw[data-k]"); if (b && !b.disabled) { var on = !b.classList.contains("on"); b.classList.toggle("on", on); b.setAttribute("aria-checked", on) }
      });
      f.addEventListener("submit", function (e) {
        e.preventDefault(); var er = $(".err", f), p = { min_ok: c.min_ok, min_bad: c.min_bad, daily: +f.daily.value || c.daily };
        Array.prototype.forEach.call(f.querySelectorAll(".sw[data-k]"), function (b) { p[b.dataset.k] = b.classList.contains("on") });
        rpc("admin_ai_settings_save", { p: p }).then(function () { close(); toast("Saqlandi.") }).catch(function (x) { er.hidden = false; er.textContent = errText(x) });
      });
    }).catch(function (e) { toast(/admin_ai_stats|PGRST202|does not exist/i.test(errText(e) + (e && e.message)) ? "Avval Supabase'da app_update_43.sql ni ishga tushiring." : errText(e)) });
  }

  /* Ochilgan e'lon: chapda ilovadagi sahifa, o'ngda (telefonda pastda) admin ma'lumotlari */
  var ROLEN = { owner: "Mulk egasi", realtor: "Rieltor", buyer: "Xaridor" };
  function openListing(id) {
    closeListing();
    var d = document.createElement("div"); d.className = "dw"; d.innerHTML = '<div class="dwb" data-dwx="1"></div><div class="dwp" role="dialog" aria-modal="true" aria-label="E\'lon № ' + id + '"><div class="loading">Yuklanmoqda…</div></div>';
    document.body.appendChild(d); DW = { el: d, id: id }; document.body.classList.add("dwon");
    requestAnimationFrame(function () { d.classList.add("open") });
    rpc("admin_listing", { p_id: +id }).then(function (r) { if (DW && DW.id == id) renderListing(r) }).catch(function (e) {
      var row = LROWS[id]; if (row && DW && DW.id == id) renderListing({ listing: row, owner: row.owner_id ? { id: row.owner_id, name: row.owner_name, role: row.owner_role, phone: row.owner_phone } : null, stats: null, purchases: row.purchases || [], log: [], _old: true });
      else if (DW) $(".dwp", DW.el).innerHTML = '<div class="card empty">' + esc(errText(e)) + "</div>";
    });
  }
  function closeListing() { if (!DW) return; var d = DW.el; DW = null; document.body.classList.remove("dwon"); d.classList.remove("open"); setTimeout(function () { d.remove() }, 220) }
  function renderListing(r) {
    var l = r.listing || {}, o = r.owner, st = r.stats, im = kImgs(l), id = l.id;
    var rows = [["Turi", l.category], l.rooms ? ["Xonalar", l.rooms] : null, l.details ? ["Maydon", l.details] : null, ["Manzil", [l.address, l.city].filter(Boolean).join(", ")], l.repair ? ["Remont", l.repair] : null].filter(Boolean);
    var am = l.amenities || [], ph = kPhone(l);
    var gal = '<div class="dgal"><div class="dtr">' + (im.length ? im.map(function (u) { return '<div class="dsl" style="background-image:url(\'' + esc(u) + '\')"></div>' }).join("") : '<div class="dsl e">' + ic("photo", 48) + "</div>") + "</div>" +
      '<button class="dbk" type="button" data-dwx="1" aria-label="Yopish">' + ic("left", 26) + "</button>" + '<span class="pbd">' + kBadges(l) + "</span>" +
      (im.length > 1 ? '<span class="dcnt">1 / ' + im.length + "</span>" : "") + "</div>";
    var app = gal + '<div class="dbody"><div class="dtop"><h2>' + esc(l.title) + '</h2><b>' + kPrice(l) + '</b></div><div class="dmeta">' + esc([l.address, l.city].filter(Boolean).join(", ")) + "</div>" +
      '<h4>Ma\'lumotlar</h4><div class="dtbl">' + rows.map(function (x) { return "<div><span>" + esc(x[0]) + "</span><b>" + esc(x[1]) + "</b></div>" }).join("") + "</div>" +
      (am.length ? '<h4>Qulayliklar</h4><div class="dchips">' + am.map(function (a) { return "<span>" + esc(a) + "</span>" }).join("") + "</div>" : "") +
      (l.note ? '<h4>Qo\'shimcha ma\'lumot</h4><p class="dnote">' + esc(l.note) + "</p>" : "") +
      (l.lat && l.lng ? '<h4>Xaritada</h4><a class="dmap" target="_blank" rel="noopener" href="https://yandex.uz/maps/?pt=' + l.lng + "," + l.lat + "&z=16&l=map\">" + ic("pin", 22) + "<span>Xaritada ochish<small>" + (+l.lat).toFixed(5) + ", " + (+l.lng).toFixed(5) + "</small></span></a>" : "") +
      '<h4>Aloqa</h4><div class="dsel">' + av("ua", o && o.id || "", o && o.name || l.contact_name) + "<span><b>" + esc(l.contact_name || o && o.name || "Sotuvchi") + "</b><small>" + esc(ROLEN[o && o.role] || "Sotuvchi") + (ph ? " · " + ph : "") + "</small></span>" +
      (ph ? '<a class="btn pri sm" href="tel:' + esc(ph.replace(/ /g, "")) + '">' + ic("phone", 16) + "Qo'ng'iroq</a>" : "") + "</div></div>";
    function kv(k, v) { return "<div><span>" + k + "</span><b>" + v + "</b></div>" }
    var side = '<div class="dside">' +
      '<div class="dshd"><span class="no">№ ' + id + "</span>" + badge(LST, l.status) + (o && o.role === "owner" ? '<span class="b mut">Egasidan</span>' : o && o.role === "realtor" ? '<span class="b mut">Rieltor</span>' : "") +
      '<span style="flex:1"></span><button class="ib" type="button" data-dwx="1" aria-label="Yopish">' + ic("x", 20) + "</button></div>" +
      '<div class="dacts">' + kActs(l, true) + (o ? '<button class="btn acc" type="button" data-promo="' + esc(o.id) + '" data-l="' + id + '">' + ic("ads", 18) + "Reklama berish</button>" : "") +
      '<button class="btn bad" type="button" data-del="' + id + '" data-paid="' + (l.paid_at ? 1 : 0) + '" data-own="' + (l.owner_id ? 1 : 0) + '">' + ic("trash", 18) + "O'chirish</button></div>" +
      (l.moderation_note ? '<div class="dbox"><h4>Moderator izohi</h4><p>' + esc(l.moderation_note) + "</p></div>" : "") +
      (o ? '<div class="dbox"><h4>E\'lon egasi</h4><a class="downer" href="#/user/' + esc(o.id) + '">' + av("ua", o.id, o.name) + "<span><b>" + esc(o.name || "—") + "</b><small>" + esc((ROLEN[o.role] || "Turi belgilanmagan") + (o.listings != null ? " · " + o.listings + " ta e'lon" : "") + (o.created_at ? " · " + dOnly(o.created_at) + " dan" : "")) + "</small></span>" + ic("right", 18) + "</a>" +
        '<div class="dkv">' + kv("Turi", esc(ROLEN[o.role] || "belgilanmagan") + ' <button type="button" class="link" data-role="' + esc(o.role || "") + '" data-ruid="' + esc(o.id) + '" style="border:0;background:none;cursor:pointer;font:inherit;font-weight:500">o\'zgartirish</button>') + kv("Telefon", esc(kPhone({ owner_phone: o.phone }) || "—")) + (o.warnings != null ? kv("Ogohlantirish", o.warnings ? num(o.warnings) : "yo'q") + kv("Unga shikoyatlar", num(o.reports)) : "") + "</div></div>" : "") +
      '<div class="dbox"><h4>Statistika</h4><div class="dkv">' + kv("Joylangan", dt(l.created_at)) + (st ? kv("Ko'rishlar", num(st.views)) + kv("Qo'ng'iroqlar", num(st.calls)) + kv("Saqlaganlar", num(st.saved)) + kv("Shikoyatlar", num(st.reports)) : "") +
        kv("Reklama", [kOn(l.vip_until) && "VIP " + dOnly(l.vip_until) + " gacha", kOn(l.top_until) && "TOP " + dOnly(l.top_until) + " gacha", l.bumps_left ? "ko'tarish: " + l.bumps_left : ""].filter(Boolean).join(" · ") || "yo'q") + "</div></div>" +
      ((r.purchases || []).length ? '<div class="dbox"><h4>Xaridlar</h4>' + r.purchases.map(function (p) { return '<div class="dli"><span>' + esc(p.title) + "<small>" + esc((PMN[p.method] || p.method) + " · " + dt(p.created_at)) + "</small></span><b>" + (p.amount ? som(p.amount) : "sovg'a") + "</b></div>" }).join("") + "</div>" : "") +
      '<div class="dbox"><h4>Tarix</h4>' + ((r.log || []).length ? r.log.map(function (g) { var why = g.details && (g.details.note || g.details.reason); return '<div class="dtl"><i></i><span><b>' + esc(ACT[g.action] || g.action) + (why ? ": " + esc(why) : "") + "</b><small>" + esc((g.actor || "—") + " · " + dt(g.created_at)) + "</small></span></div>" }).join("")
        : '<p class="mut" style="margin:0;font-size:14px">' + (r._old ? "Supabase'da app_update_25.sql ishga tushirilsa, tarix va statistika ko'rinadi" : "Hali admin harakati yo'q") + "</p>") + "</div></div>";
    var bar = '<div class="dbar"><div class="dbt"><span class="no">№ ' + id + "</span>" + badge(LST, l.status) + '<span style="flex:1"></span>' + (ph ? '<a class="kph" href="tel:' + esc(ph.replace(/ /g, "")) + '">' + ic("phone", 14) + esc(ph) + "</a>" : "") + "</div>" +
      '<div class="dbb">' + kActs(l, true) + '<button class="btn soft" type="button" data-dmore="1" aria-label="Boshqa amallar" style="flex:0 0 52px;padding:0">' + ic("more", 22) + "</button></div></div>";
    $(".dwp", DW.el).innerHTML = '<div class="dapp">' + app + "</div>" + side + bar;
    var tr = $(".dtr", DW.el), cn = $(".dcnt", DW.el);
    if (tr && cn) tr.addEventListener("scroll", function () { cn.textContent = (Math.round(tr.scrollLeft / Math.max(1, tr.clientWidth)) + 1) + " / " + im.length }, { passive: true });
    aiBox(id, l.status);
  }

  function promoBox(l) {
    var now = Date.now(), t = [], ps = l.purchases || [];
    if (l.top_until && Date.parse(l.top_until) > now) t.push('<span class="b acc">TOP · ' + dOnly(l.top_until) + " gacha</span>");
    if (l.vip_until && Date.parse(l.vip_until) > now) t.push('<span class="b warn">VIP · ' + dOnly(l.vip_until) + " gacha</span>");
    if (l.autobump_until && Date.parse(l.autobump_until) > now) t.push('<span class="b mut">Avto-ko\'tarish · ' + dOnly(l.autobump_until) + " gacha</span>");
    if (l.bumps_left) t.push('<span class="b mut">Ko\'tarish: ' + num(l.bumps_left) + "</span>");
    if (!ps.length && !t.length) return "";
    var sum = 0; ps.forEach(function (p) { sum += p.amount });
    return '<div class="box"><small>Pullik xizmatlar' + (ps.length ? " · jami " + som(sum) : "") + "</small>" + (t.length ? '<span class="row" style="gap:6px;flex-wrap:wrap">' + t.join("") + "</span>" : "") +
      ps.map(function (p) { return '<span style="font-size:13px;display:flex;justify-content:space-between;gap:8px"><span>' + esc(p.title) + " · " + esc(PMN[p.method] || p.method) + (p.test ? ' <span class="b mut" style="height:18px;font-size:11px">sinov</span>' : "") +
        '</span><span class="mut">' + som(p.amount) + " · " + dt(p.created_at) + "</span></span>" }).join("") + "</div>";
  }
  var PMN = { wallet: "Hamyon", click: "Click", payme: "Payme", admin: "Admin" };
  function listingCard(l) {
    var a = "", paid = !!l.paid_at;
    if (l.review_needed) a += '<button class="btn pri" type="button" data-rev="' + l.id + '">' + ic("check", 18) + "Ko'rib chiqildi</button>";
    if (!paid && (l.status === "active" || l.status === "pending")) a += '<button class="btn bad" type="button" data-mod="rejected" data-id="' + l.id + '">Rad etish</button>';
    if (l.status === "pending" || l.status === "rejected") a += '<button class="btn pri" type="button" data-mod="active" data-id="' + l.id + '">' + (l.status === "pending" ? "Tasdiqlash" : "Qayta faollashtirish") + "</button>";
    if (l.status === "active" && !paid) a += '<button class="btn soft" type="button" data-mod="archived" data-id="' + l.id + '">Arxivlash</button>';
    a += '<button class="btn bad" type="button" data-del="' + l.id + '" data-paid="' + (paid ? 1 : 0) + '" data-own="' + (l.owner_id ? 1 : 0) + '">' + ic("trash", 18) + "O'chirish</button>";
    return '<article class="lc"><div class="ph">' + (l.image ? '<img src="' + esc(l.image) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : ic("photo", 40)) +
      '<span class="b acc">' + esc(l.category) + "</span>" + (l.photos ? '<span class="n">' + num(l.photos) + " rasm</span>" : "") + "</div>" +
      '<div class="bd"><div class="row" style="justify-content:space-between;gap:8px"><span class="mut" style="font-size:13px">№ ' + l.id + "</span><span class=\"row\" style=\"gap:6px\">" + (l.deal === "rent" ? '<span class="b acc">Ijara</span>' : "") + (l.closed_reason ? '<span class="b ok">' + (l.closed_reason === "rented" ? "Ijaraga berildi" : "Sotildi") + "</span>" : "") + (l.edited_at && (l.status === "pending" || l.review_needed) ? '<span class="b acc">Tahrirlangan</span>' : "") + (l.review_needed && !l.edited_at ? '<span class="b warn">To\'lov bilan faollashgan</span>' : paid && !l.review_needed ? '<span class="b acc">Pullik</span>' : "") + badge(LST, l.status) + "</span></div>" +
      "<h3>" + esc(l.title) + '</h3><span class="pr">' + esc(l.price) + (l.deal === "rent" ? " / oy" : "") + "</span>" +
      '<span class="mut" style="font-size:14px;display:flex;gap:6px;align-items:center">' + ic("pin", 16) + esc(l.city + ", " + l.address) + "</span>" +
      (l.details ? '<span style="font-size:14px">' + esc(l.details) + "</span>" : "") +
      (l.dups && l.dups.length ? '<div class="box dup"><small>⚠ O\'xshash e\'lon bor</small><span>' + l.dups.map(function (x) { return '<a class="link" href="#/listings?s=all&q=' + x + '">№ ' + x + "</a>" }).join(", ") + ' — bir xil telefon yoki egasi, tur va xonalar soni</span></div>' : "") +
      (l.moderation_note ? '<div class="box"><small>Moderator izohi</small><span>' + esc(l.moderation_note) + "</span></div>" : "") + promoBox(l) +
      (l.note ? '<div class="box"><small>Tavsif</small><span style="white-space:pre-line">' + esc(l.note) + "</span></div>" : "") +
      (l.owner_phone ? '<span class="mut" style="font-size:13px">Tel: +' + esc(String(l.owner_phone).replace(/^\+/, "")) + "</span>" : "") +
      '<div class="ft">' + (l.owner_id ? '<a class="u sm" href="#/user/' + esc(l.owner_id) + '" style="color:var(--tx);font-weight:600">' + av("ua", l.owner_id, l.owner_name || l.contact_name) + "<span>" + esc(l.owner_name || l.contact_name || "Muallif") + "</span></a>"
        : "<span>" + esc(l.contact_name || "Namuna e'lon") + "</span>") + "<span>" + ago(l.created_at) + "</span></div>" +
      (a ? '<div class="ac">' + a + "</div>" : "") + "</div></article>";
  }

  /* ---------- Daromad ---------- */
  var REVP = 30;
  function revenuePage() {
    root.innerHTML = shell("revenue", header("Daromad", "Pullik xizmatlar va Kaleet hamyoni") + '<div id="rvb"><div class="card empty">Yuklanmoqda…</div></div>');
    rpc("admin_revenue", { p_days: REVP }).then(function (r) {
      if (route().name !== "revenue") return;
      var mx = 1; (r.days || []).forEach(function (x) { mx = Math.max(mx, x.amount) });
      var dev = ME && ME.role === "developer";
      var h = (r.test ? '<div class="card" style="border:1px solid var(--warn,#f5a623);margin-bottom:16px"><b>Sinov rejimi yoqilgan.</b> Click va Payme to\'lovlari haqiqiy pul yechmasdan «muvaffaqiyatli» hisoblanadi. Ular quyida «sinov» belgisi bilan ko\'rsatiladi.</div>' : "") +
        '<div class="seg" role="group" aria-label="Davr" style="margin-bottom:16px">' + [7, 30, 90, 365].map(function (p) {
          return '<button type="button" data-rper="' + p + '" class="' + (REVP === p ? "on" : "") + '" aria-pressed="' + (REVP === p) + '">' + (p === 365 ? "1 yil" : p + " kun") + "</button>" }).join("") + "</div>" +
        '<section class="stat4" style="margin-bottom:16px">' + kpi("Davr bo'yicha tushum", num(r.period) + ' <small style="font-size:15px;font-weight:600">so\'m</small>', '<span class="mut" style="font-size:13px">so\'nggi ' + REVP + " kun</span>") +
        kpi("Jami haqiqiy tushum", num(r.total) + ' <small style="font-size:15px;font-weight:600">so\'m</small>', '<span class="mut" style="font-size:13px">sinov to\'lovlari va test hisoblarsiz</span>') +
        kpi("Hamyonlar to'ldirildi", num(r.topups) + ' <small style="font-size:15px;font-weight:600">so\'m</small>', '<span class="mut" style="font-size:13px">so\'nggi ' + REVP + " kun</span>") +
        kpi("Hamyonlardagi qoldiq", num(r.wallets) + ' <small style="font-size:15px;font-weight:600">so\'m</small>', '<span class="mut" style="font-size:13px">foydalanuvchilar mablag\'i</span>') + "</section>" +
        ((r.days || []).length ? '<section class="card" style="margin-bottom:16px"><h2>Kunlar bo\'yicha</h2>' + r.days.map(function (x) {
          return '<div style="display:flex;align-items:center;gap:10px;font-size:14px;min-height:30px"><span style="width:90px" class="mut">' + dOnly(x.day) + '</span><span style="flex:1;height:10px;border-radius:5px;background:var(--bg3)"><span style="display:block;height:100%;border-radius:5px;background:var(--acc,#0878b8);width:' + Math.max(2, Math.round(100 * x.amount / mx)) + '%"></span></span><b style="width:120px;text-align:right">' + som(x.amount) + "</b></div>" }).join("") + "</section>" : "") +
        '<section class="card" style="margin-bottom:16px"><h2>Xizmatlar bo\'yicha</h2>' + ((r.products || []).length ? r.products.map(function (x) {
          return '<div class="li"><span><b>' + esc(x.title) + "</b><small>" + num(x.n) + " ta xarid</small></span><b>" + som(x.amount) + "</b></div>" }).join("") : '<div class="empty">Hali xarid yo\'q</div>') + "</section>" +
        '<section class="card"><h2>Oxirgi xaridlar</h2>' + ((r.recent || []).length ? r.recent.map(function (x) {
          return '<div class="li"><span><b>' + esc(x.title) + (x.user_test ? ' <span class="b mut" style="height:18px;font-size:11px">test hisob</span>' : x.test ? ' <span class="b mut" style="height:18px;font-size:11px">sinov</span>' : "") + "</b><small>" + esc((x.user_name || "—") + " · " + (PMN[x.method] || x.method) + " · " + dt(x.created_at)) +
            (x.listing_id ? ' · <a class="link" href="#/listings?s=all&q=' + x.listing_id + '">' + esc(x.listing_title || ("№ " + x.listing_id)) + "</a>" : "") + "</small></span><b>" + som(x.amount) + "</b></div>" }).join("") : '<div class="empty">Hali xarid yo\'q</div>') + "</section>";
      $("#rvb").innerHTML = h;
    }).catch(function (e) { $("#rvb").innerHTML = '<div class="card empty">' + esc(errText(e)) + "<br><small>Supabase'da app_update_5.sql ishga tushirilganini tekshiring.</small></div>" });
  }

  /* ---------- Reklama (Meta Ads) — faqat dasturchi ---------- */
  /* Sarf va Meta ko'rsatkichlari — supabase/functions/meta-ads; natija (yangi foydalanuvchilar, e'lonlar, tushum)
     va sozlamalar — supabase/app_update_19.sql. Natija davrdagi HAMMA yangi foydalanuvchi/e'lonni sanaydi
     (reklamadan va o'zi kelganlar birga) — "1 ta foydalanuvchi narxi" shuning uchun taxminiy. */
  var ADP = load("kaleet.admin.adper") || "30", ADR = load("kaleet.admin.adrange") || null;
  var ADSET = null, ADCACHE = {}, ADBUD = null, ADL = null;
  var ADCH = load("kaleet.admin.adch") === "tg" ? "tg" : "meta", ADRATE = 0, TGSINCE = null, TGL = 0, TGC = null, TGT = null, TGMKT = 0;
  var ADST = { ACTIVE: ["Faol", "ok"], PAUSED: ["To'xtatilgan", "mut"], CAMPAIGN_PAUSED: ["To'xtatilgan", "mut"], ADSET_PAUSED: ["To'xtatilgan", "mut"],
    PENDING_REVIEW: ["Ko'rib chiqilmoqda", "warn"], IN_PROCESS: ["Ko'rib chiqilmoqda", "warn"], WITH_ISSUES: ["Muammo bor", "bad"], DISAPPROVED: ["Rad etilgan", "bad"],
    DELETED: ["O'chirilgan", "mut"], ARCHIVED: ["Arxivda", "mut"] };
  function ymd(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) }
  function dmy(s) { return s ? s.slice(8, 10) + "." + s.slice(5, 7) + "." + s.slice(0, 4) : "—" }
  function dm(s) { return s ? s.slice(8, 10) + "." + s.slice(5, 7) : "" }
  function addD(s, n) { var d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return ymd(d) }
  function usd(n) { n = Number(n) || 0; return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }
  function usd0(n) { n = Number(n) || 0; return "$" + n.toLocaleString("en-US", { maximumFractionDigits: n < 10 ? 2 : 0 }) }
  function pcs(n, d) { return (Number(n) || 0).toLocaleString("ru-RU", { maximumFractionDigits: d == null ? 1 : d }).replace(/ /g, " ") }
  function act(r, types) {
    var a = r && r.actions || [], s = 0;
    a.forEach(function (x) { if (types.indexOf(x.action_type) >= 0) s += +x.value || 0 });
    return s;
  }
  function adsFn(body, fn) {
    return token().then(function (t) {
      return fetch(CFG.url + "/functions/v1/" + (fn || "meta-ads"), { method: "POST", headers: { apikey: CFG.key, Authorization: "Bearer " + t, "Content-Type": "application/json" }, body: JSON.stringify(body || {}) });
    }).then(function (r) {
      if (r.status === 404) return { error: "nofn" };
      return r.json().catch(function () { return { error: "HTTP " + r.status } });
    }, function (e) { if (e && e.code === "auth_required") throw e; return { error: "network" } });
  }
  function adRange() {
    var t = ymd(new Date());
    if (ADP === "custom" && ADR && ADR.s && ADR.u) return { s: ADR.s, u: ADR.u };
    if (ADP === "max") return { s: ADSET && ADSET.since || "", u: t };
    if (ADP === "today") return { s: t, u: t };
    return { s: addD(t, -(+ADP - 1)), u: t };
  }
  function adRate(d) { return ADSET && +ADSET.rate || d && d.rate && +d.rate.v || 0 }
  /* summa so'mda (hisob valyutasi USD yoki UZS bo'lishi mumkin) */
  function toS(v, cur, rt) { v = +v || 0; return cur === "UZS" ? v : rt ? v * rt : 0 }
  function toU(v, cur, rt) { v = +v || 0; return cur === "UZS" ? (rt ? v / rt : 0) : v }

  function adsPage(force) {
    if (!ME || ME.role !== "developer") { location.hash = "#/"; return }
    var seg = [["today", "Bugun"], ["7", "7 kun"], ["30", "30 kun"], ["90", "90 kun"], ["max", "Maksimum"], ["custom", "Boshqa davr"]];
    var tg = ADCH === "tg";
    root.innerHTML = shell("ads", header("Reklama", tg ? "Telegram Ads · Kaleet reklama hisobi" : "Meta Ads · Kaleet reklama hisobi",
      tg ? '<button class="btn soft" type="button" data-tgx="set">' + ic("edit", 18) + "Sozlamalar</button>" : '<button class="btn soft" type="button" data-adx="set">' + ic("edit", 18) + "Sozlamalar</button>") +
      '<div class="adch" role="tablist" aria-label="Reklama kanali">' + [["meta", "Meta Ads"], ["tg", "Telegram Ads"]].map(function (c) {
        return '<button type="button" role="tab" data-adch="' + c[0] + '" class="' + (ADCH === c[0] ? "on" : "") + '" aria-selected="' + (ADCH === c[0]) + '">' + c[1] + "</button>";
      }).join("") + "</div>" +
      '<div class="seg adseg" role="group" aria-label="Davr">' + seg.map(function (p) {
        return '<button type="button" data-adp="' + p[0] + '" class="' + (ADP === p[0] ? "on" : "") + '" aria-pressed="' + (ADP === p[0]) + '">' +
          (p[0] === "custom" && ADP === "custom" && ADR ? dm(ADR.s) + " – " + dm(ADR.u) : p[1]) + "</button>";
      }).join("") + "</div>" +
      (tg ? "" : '<div id="adbud"></div>') + '<div id="adb"><div class="loading">' + (tg ? "Yuklanmoqda…" : "Meta\'dan ma\'lumot olinmoqda…") + "</div></div>");
    var setP = ADSET && !force ? Promise.resolve(ADSET) : rpc("admin_ads_settings").catch(function (e) { ADSET = { _err: e }; return ADSET });
    setP.then(function (st) {
      ADSET = st || {};
      if (route().name !== "ads") return;
      if (ADCH === "tg") { tgLoad(); return }
      budLoad(force);
      if (ADSET._err) { $("#adb").innerHTML = adSetupCard("nosql"); return }
      var g = adRange(), key = g.s + "|" + g.u, c = ADCACHE[key];
      if (c && !force && Date.now() - c.ts < 5 * 60e3) { adDraw(c.m, c.db, g); return }
      adsFn(g.s ? { since: g.s, until: g.u } : {}).then(function (m) {
        if (route().name !== "ads") return;
        if (!m || !m.ok) { $("#adb").innerHTML = adSetupCard(m && m.error || "xato"); var bb = $("#adbud"); if (bb && m && /not_configured|nofn/.test(m.error || "")) bb.innerHTML = ""; return }
        var ds = g.s || (m.daily && m.daily[0] && m.daily[0].date_start) || addD(g.u, -89);
        return rpc("admin_ads_data", { p_since: ds, p_until: g.u }).then(function (db) {
          ADCACHE[key] = { ts: Date.now(), m: m, db: db };
          if (route().name === "ads") adDraw(m, db, { s: ds, u: g.u });
        });
      }).catch(function (e) { if (route().name === "ads") $("#adb").innerHTML = '<div class="card empty">' + esc(errText(e)) + "</div>" });
    });
  }

  function adSetupCard(err) {
    var steps = '<ol class="adsteps">' +
      "<li><b>Meta Business Suite</b> → Kaleet reklama hisobi turgan biznes → <b>Sozlamalar → Foydalanuvchilar → Tizim foydalanuvchilari</b> → «Qo'shish» (rol: Admin).</li>" +
      "<li>Shu tizim foydalanuvchisiga <b>Aktivlarni tayinlash → Reklama hisoblari → Kaleet</b> → «Natijalarni ko'rish» ruxsati.</li>" +
      "<li><b>Token yaratish</b> → ilova tanlang → ruxsat: <b>ads_read</b> → muddati: «Hech qachon». Tokenni nusxalang.</li>" +
      "<li>Reklama hisobi ID raqamini oling: Ads Manager → yuqori chapdagi hisob nomi ostidagi raqam.</li>" +
      "<li>GitHub → <b>kaleetuz/kaleet-app</b> → Settings → Secrets and variables → Actions → yangi sirlar: <b>META_TOKEN</b> (token), <b>META_ACCOUNT</b> (ID) va <b>SUPABASE_ACCESS_TOKEN</b> (Supabase → Account → Access Tokens).</li>" +
      "<li>Actions → «Kaleet DB migrate» → <b>Run workflow</b>. Bir-ikki daqiqadan keyin shu sahifani yangilang.</li></ol>";
    var t = { not_configured: ["Meta reklama hisobi hali ulanmagan", "Server tayyor, lekin Meta tokeni yoki reklama hisobi ID'si kiritilmagan."],
      nofn: ["Reklama funksiyasi hali o'rnatilmagan", "Supabase'da meta-ads funksiyasi yo'q. Quyidagi qadamlardan keyin o'rnatiladi."],
      nosql: ["Baza hali yangilanmagan", "Supabase'da app_update_19.sql bajarilmagan. GitHub Actions → «Kaleet DB migrate» → Run workflow."],
      developer_only: ["Faqat dasturchi uchun", "Reklama bo'limini faqat «Dasturchi» roli ko'radi."],
      network: ["Internet aloqasi yo'q", "Qayta urinib ko'ring."] }[err];
    if (!t) return '<div class="card"><h2>Meta javob bermadi</h2><p class="mut" style="margin:0;font-size:14px;overflow-wrap:anywhere">' + esc(err) + "</p>" +
      '<div class="note" role="note">' + ic("alert", 18) + "<span>Token muddati tugagan yoki ruxsati olib tashlangan bo'lishi mumkin. Yangi token yarating va GitHub'dagi META_TOKEN sirini almashtiring, keyin «Kaleet DB migrate»ni qayta ishga tushiring.</span></div></div>";
    return '<div class="card"><h2>' + t[0] + '</h2><p class="mut" style="margin:0;font-size:14px">' + t[1] + "</p>" + (err === "developer_only" || err === "network" || err === "nosql" ? "" : steps) + "</div>";
  }

  function adDraw(m, db, g) {
    var A = m.account || {}, cur = A.currency || "USD", rt = adRate(m), T = m.total || {}, days = db && db.days || [];
    if (rt) ADRATE = rt;
    var tgu = 0, revM = 0, hasCh = days.some(function (x) { return x.users_tgads != null });
    days.forEach(function (x) { tgu += x.users_tgads || 0; revM += +x.revenue_ads || 0 });
    var sp = +T.spend || 0, spU = toU(sp, cur, rt), spS = toS(sp, cur, rt);
    var nu = 0, nl = 0, rev = 0, nb = 0, ua = 0, la = 0, utg = 0, ufr = 0, ust = 0, unk = 0, hasSrc = false;
    days.forEach(function (x) { nu += x.users; nl += x.listings; rev += +x.revenue || 0; nb += x.buys || 0;
      if (x.users_ads != null) { hasSrc = true; ua += x.users_ads; la += x.listings_ads || 0; utg += x.users_tg || 0; ufr += x.users_friends || 0; ust += x.users_store || 0; unk += x.users_unknown || 0 } });
    var test = db && db.test;
    var clicks = +T.inline_link_clicks || 0, imp = +T.impressions || 0;
    var installs = act(T, ["mobile_app_install", "app_install", "omni_app_install"]);
    /* Faqat Meta reklamaga bog'lagan natijalar (ilovadagi Meta SDK hodisalari): ro'yxatdan o'tish va e'lon joylash.
       Meta bir natijani bir necha nomda qaytaradi (omni_…, app_custom_event.…) — eng kattasi olinadi, qo'shilmaydi */
    function actMax(r, rx) { var v = 0; (r && r.actions || []).forEach(function (x) { if (rx.test(x.action_type)) v = Math.max(v, +x.value || 0) }); return v }
    var RXU = /complete_registration/, RXL = /submit_application/;
    var metaU = actMax(T, RXU), metaL = actMax(T, RXL);
    /* Asosiy hisob: foydalanuvchining «Qayerdan bildingiz?» javobi (admin tuzatishi bilan), test hisoblarsiz.
       Meta'ning o'z raqami — qo'shimcha ma'lumot sifatida */
    var mu = hasSrc ? ua : metaU, ml = hasSrc ? la : metaL, org = Math.max(0, nu - mu - tgu);
    var per = function (n) { return n && sp ? (spS ? som(Math.round(spS / n)) : "") + ' <span class="mut">· ' + usd(spU / n) + "</span>" : "—" };
    var h = "";
    if (m.warn && m.warn.length) h += '<div class="note" role="note" style="margin-bottom:16px">' + ic("alert", 18) + "<span>Ba'zi ma'lumotlarni Meta bermadi: " + esc(m.warn.join(" · ")) + "</span></div>";

    /* foydalanuvchilar: jami → o'zi kelganlar → Meta Ads'dan */
    h += '<section class="kpis k3" aria-label="Yangi foydalanuvchilar" style="margin-bottom:16px">' +
      kpi("Yangi foydalanuvchilar", num(nu), '<span class="s">davrda ro\'yxatdan o\'tganlar' + (hasSrc ? " · test hisoblarsiz" : " (hammasi)") + '</span>') +
      kpi("O'zi kelganlar", num(org), '<span class="s">' + (hasSrc ? (hasCh ? "Telegram Ads'dan " + num(tgu) + " (alohida) · " : "") + "Telegram " + num(utg) + " · tanishlar " + num(ufr) + " · do'kon " + num(ust) + " · javobsiz " + num(unk) : "reklamasiz: qidiruv, tanishlar, Telegram") + '</span>') +
      kpi("Meta Ads'dan", '<span style="color:var(--acc)">' + num(mu) + "</span>", '<span class="s">' + (mu ? "1 ta foydalanuvchi: " + per(mu) : hasSrc ? "Hali hech kim «Instagram reklamasi» deb javob bermagan" : "Meta hali ro'yxatdan o'tishni reklamaga bog'lamagan") +
        (hasSrc ? " · Meta hisobi: " + num(metaU) : "") + "</span>") +
      "</section>";
    h += '<section class="kpis" aria-label="Asosiy ko\'rsatkichlar">' +
      kpi("Reklama sarfi", usd(spU), '<span class="s">' + (rt || cur === "UZS" ? "≈ " + som(Math.round(spS)) : "Dollar kursi olinmadi") +
        (m.budget && m.budget.daily ? " · kunlik byudjet " + usd(toU(m.budget.daily, cur, rt)) + " (" + m.budget.n + " ta faol)" : "") + "</span>") +
      kpi("Reklama orqali e'lonlar", num(ml), '<span class="s">' + (ml ? "1 ta e'lon: " + per(ml) : hasSrc ? "Reklamadan kelganlar hali e'lon joylamagan" : "Meta hali e'lonni reklamaga bog'lamagan") + (hasSrc ? " · Meta hisobi: " + num(metaL) : "") + "</span>") +
      (hasCh ? kpi("Meta'dan kelganlar to'lovi", num(revM) + ' <small style="font-size:15px;font-weight:600">so\'m</small>',
 '<span class="s ' + (revM - spS >= 0 && revM ? "up" : "") + '">' + (spS ? "ROAS " + Math.round(revM / spS * 100) + "% · " + (revM - spS >= 0 ? "foyda " : "zarar ") + som(Math.abs(Math.round(revM - spS))) + " · " : "") +
            "jami tushum " + som(rev) + (test ? " · sinov to'lovlarisiz" : "") + "</span>") :
      kpi("Pullik xizmatlar tushumi", num(rev) + ' <small style="font-size:15px;font-weight:600">so\'m</small>',
 '<span class="s ' + (rev - spS >= 0 && rev ? "up" : "") + '">' + (spS ? "ROAS " + Math.round(rev / spS * 100) + "% · " + (rev - spS >= 0 ? "foyda " : "zarar ") + som(Math.abs(Math.round(rev - spS))) : "") +
            (nb ? " · " + num(nb) + " ta xarid" : "") + (test ? " · sinov to'lovlarisiz" : "") + "</span>")) +
      "</section>";

    /* kunlik grafik: sarf, foydalanuvchilar, e'lonlar — har biri o'z shkalasida */
    var md = {}, mdu = {}, mdl = {}, hasA = (m.daily || []).some(function (x) { return x.actions });
    (m.daily || []).forEach(function (x) { md[x.date_start] = toU(+x.spend || 0, cur, rt); mdu[x.date_start] = actMax(x, RXU); mdl[x.date_start] = actMax(x, RXL) });
    days = days.map(function (x) { return { day: x.day, users: hasA ? mdu[x.day] || 0 : 0, listings: hasA ? mdl[x.day] || 0 : 0 } });
    var mx = { s: 0, u: 0, l: 0 }; days.forEach(function (x) { mx.s = Math.max(mx.s, md[x.day] || 0); mx.u = Math.max(mx.u, x.users); mx.l = Math.max(mx.l, x.listings) });
    var every = innerWidth < 700 ? Math.max(1, Math.ceil(days.length / 6)) : days.length > 45 ? 14 : days.length > 31 ? 7 : days.length > 14 ? 3 : 1;
    var chart = days.length ? '<div class="chart" role="img" aria-label="Kunlar bo\'yicha sarf va natija">' + days.map(function (x) {
      var s = md[x.day] || 0, t = dm(x.day) + ": " + usd(s) + " sarf, " + x.users + " ta foydalanuvchi, " + x.listings + " ta e'lon";
      return '<div class="d" title="' + esc(t) + '"><span style="height:' + (mx.s ? s / mx.s * 100 : 0) + '%;background:var(--acc)"></span><span style="height:' + (mx.u ? x.users / mx.u * 100 : 0) +
        '%;background:var(--tx)"></span><span style="height:' + (mx.l ? x.listings / mx.l * 100 : 0) + '%;background:var(--ok)"></span></div>';
    }).join("") + '</div><div class="xl" aria-hidden="true">' + days.map(function (x, i) { return "<span>" + ((days.length - 1 - i) % every === 0 ? esc(x.day.slice(8, 10)) : "") + "</span>" }).join("") + "</div>" : '<div class="empty">Bu davrda ma\'lumot yo\'q</div>';

    /* voronka */
    var FN = [["Reklamani ko'rdi", imp, "Meta"], ["Havolani bosdi", clicks, "Meta"]];
    if (installs) FN.push(["Ilovani o'rnatdi", installs, "Meta"]);
    FN.push(["Ro'yxatdan o'tdi", mu, hasSrc ? "Javob" : "Meta"], ["E'lon joyladi", ml, hasSrc ? "Javob" : "Meta"]);
    var f0 = FN[0][1] || 1;
    var fnl = FN.map(function (x, i) {
      var p = i ? (FN[i - 1][1] ? pcs(x[1] / FN[i - 1][1] * 100) + "%" : "—") : "";
      return '<div class="brow"><div class="t"><span style="font-weight:500">' + x[0] + ' <small class="mut">' + x[2] + '</small></span><span class="mut">' + num(x[1]) + (p ? " · " + p : "") +
        '</span></div><div class="bar"><span style="width:' + Math.max(x[1] ? 1.5 : 0, Math.min(100, x[1] / f0 * 100)) + "%;background:" + (x[2] === "Meta" ? "var(--acc)" : "var(--tx)") + '"></span></div></div>';
    }).join("");

    h += '<div class="split"><section class="card"><div class="ch"><div><h2>Sarf va natija</h2><span>' + dmy(g.s) + " – " + dmy(g.u) + "</span></div></div>" +
      '<div class="lg"><span><i style="background:var(--acc)"></i>Reklama sarfi</span>' + (hasA ? '<span><i style="background:var(--tx)"></i>Meta\'dan ro\'yxatdan o\'tganlar</span><span><i style="background:var(--ok)"></i>Reklama orqali e\'lonlar</span>' : "") + "</div>" + chart + "</section>" +
      '<section class="card"><h2>Voronka</h2>' + fnl + '<span class="mut" style="font-size:12px">Hammasi faqat reklamadan: Meta reklamani ko\'rgan yoki bosgan odamning keyingi harakatini (bosgandan 7 kun, ko\'rgandan 1 kun ichida) reklamaga bog\'laydi. iPhone\'da kuzatuvga ruxsat bermaganlar uchun Meta raqamni taxminiy hisoblaydi.</span></section></div>';

    h += '<section class="minis" aria-label="Meta ko\'rsatkichlari">' +
      mini("Ko'rsatildi", num(imp)) + mini("Qamrov (odam)", num(+T.reach || 0)) + mini("Chastota", pcs(+T.frequency || 0, 2)) +
      mini("Havolani bosish", num(clicks)) + mini("CTR (havola)", pcs(+T.inline_link_click_ctr || 0, 2) + "%") +
      mini("1 bosish (CPC)", usd(toU(+T.cost_per_inline_link_click || 0, cur, rt))) + mini("1000 ko'rsatish (CPM)", usd(toU(+T.cpm || 0, cur, rt))) +
      (installs ? mini("Ilova o'rnatish", num(installs)) : "") + "</section>";

    /* kampaniyalar */
    var cs = (m.campaigns || []).slice().sort(function (a, b) { return (+b.spend || 0) - (+a.spend || 0) });
    function st(s) { s = String(s || "").toUpperCase(); var v = ADST[s] || [s ? s.toLowerCase() : "—", "mut"]; return '<span class="b ' + v[1] + '" style="height:22px;font-size:12px">' + esc(v[0]) + "</span>" }
    function row(x, name, thumb) {
      var s = toU(+x.spend || 0, cur, rt), c = +x.inline_link_clicks || 0;
      return '<div class="adrow">' + (thumb != null ? (thumb ? '<img src="' + esc(thumb) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '<span class="adth">' + ic("photo", 18) + "</span>") : "") +
        '<span class="adn"><b>' + esc(name || "—") + "</b><small>" + st(x.status) + " " + num(+x.impressions || 0) + " ko'rsatish · " + num(c) + " bosish" +
        (x.inline_link_click_ctr ? " · CTR " + pcs(+x.inline_link_click_ctr, 2) + "%" : "") + (c ? " · 1 bosish " + usd(s / c) : "") +
        (actMax(x, RXU) ? " · <b style=\"color:var(--tx)\">" + num(actMax(x, RXU)) + " ro'yxat</b> (" + usd(s / actMax(x, RXU)) + ")" : "") + (actMax(x, RXL) ? " · " + num(actMax(x, RXL)) + " e'lon" : "") + "</small></span><b class=\"nw\">" + usd(s) + "</b></div>";
    }
    h += '<div class="grid2"><section class="card"><div class="ch"><h2>Kampaniyalar</h2><span>' + cs.length + " ta</span></div>" +
      (cs.length ? cs.map(function (c) { return row(c, c.campaign_name, null) }).join("") : '<div class="empty">Bu davrda kampaniya sarfi yo\'q</div>') + "</section></div>";

    h += '<p class="mut" style="font-size:12px;margin:0">' + esc(A.name || "Reklama hisobi") + " · " + esc(cur) +
      (rt ? " · 1 $ = " + num(rt) + " so'm (" + (ADSET && ADSET.rate ? "qo'lda kiritilgan" : esc(m.rate && m.rate.src || "")) + ")" : "") +
      " · Meta ma'lumoti " + dt(m.ts) + " holatiga</p>";
    $("#adb").innerHTML = h;
  }

  /* ---------- Telegram Ads: API yo'q — sarf qo'lda, natija «Qayerdan bildingiz?» javobidan ---------- */
  function tgLoad() {
    var g = adRange(), my = ++TGL, known = !!TGSINCE;
    if (ADP === "max" || !g.s) g.s = TGSINCE || addD(g.u, -89);
    Promise.all([rpc("admin_ads_data", { p_since: g.s, p_until: g.u }), rpc("admin_tg_camps").catch(function () { return null }),
      adsFn({ since: g.s, until: g.u }, "tg-ads"), rpc("admin_tg_topups").catch(function () { return null })]).then(function (r) {
      var db = r[0]; TGC = r[1]; TGT = r[3];
      if (r[2] && r[2].rate && +r[2].rate.usd > 0) TGMKT = +r[2].rate.usd;
      if (my !== TGL || route().name !== "ads" || ADCH !== "tg") return;
      if (db && db.tg_since !== undefined) TGSINCE = db.tg_since;
      if (ADP === "max" && !known && db && db.tg_since) { tgLoad(); return }
      tgDraw(db || {}, { s: db && db.since || g.s, u: db && db.until || g.u }, r[2] || {});
    }).catch(function (e) { if (route().name === "ads") $("#adb").innerHTML = '<div class="card empty">' + esc(errText(e)) + "</div>" });
  }
  /* ---------- Hisobni to'ldirishlar: 1 Gram haqiqatda necha pulga tushgani va komissiya ---------- */
  function tgTopStats() {
    if (!TGT || !TGT.length) return null;
    var g = 0, p = 0, mv = 0, mg = 0;
    TGT.forEach(function (x) {
      g += +x.gram; p += +x.paid_usd;
      var m = +x.market_usd || TGMKT;                     /* o'sha paytdagi bozor kursi, bo'lmasa hozirgisi */
      if (m) { mv += +x.gram * m; mg += +x.gram }
    });
    var unit = g ? p / g : 0, pm = mg ? p * (mg / g) : 0;   /* bozor qiymati ma'lum bo'lgan qism */
    return { gram: g, usd: p, unit: unit, mkt: mv, fee: mg ? pm - mv : null, pct: mg && mv ? (pm - mv) / mv * 100 : null };
  }
  function tgTopCard() {
    if (TGT === null) return '<section class="card adbud" style="margin-bottom:16px"><h2>Hisobni to\'ldirishlar</h2><p class="mut" style="margin:0;font-size:14px">Komissiyani hisoblash uchun Supabase → SQL Editor\'da <b>app_update_41.sql</b> ni ishga tushiring.</p></section>';
    var s = tgTopStats(), rt = adRate(null) || ADRATE;
    var gr = function (v) { return (+v || 0).toLocaleString("en-US", { maximumFractionDigits: 2 }) + " Gram" };
    var h = '<section class="card adbud" style="margin-bottom:16px"><div class="ch"><div><h2>Hisobni to\'ldirishlar</h2><span>Kartadan haqiqatda yechilgan summa — sarf shu narx bo\'yicha hisoblanadi</span></div>' +
      '<button class="btn pri" type="button" data-tgx="top">' + ic("plus", 18) + "To'ldirish qo'shish</button></div>";
    if (!s) return h + '<p class="mut" style="margin:0;font-size:14px">Hali yozuv yo\'q. Har safar hisobni to\'ldirganingizda olingan Gram va kartadan yechilgan summani kiriting.</p></section>';
    h += '<div class="minis" style="padding:0;background:transparent">' +
      mini("Jami olingan", gr(s.gram)) + mini("Kartadan yechilgan", usd(s.usd) + (rt ? '<small class="mut" style="display:block;font-size:13px;font-weight:500">≈ ' + som(Math.round(s.usd * rt)) + "</small>" : "")) +
      mini("1 Gram sizga", usd(s.unit) + (TGMKT ? '<small class="mut" style="display:block;font-size:13px;font-weight:500">bozorda ' + usd(TGMKT) + "</small>" : "")) +
      mini("Komissiya", s.fee == null ? "—" : s.fee <= 0 ? "$0" : '<span style="color:var(--bad);font-size:inherit;font-weight:inherit">' + usd(s.fee) + "</span>" + (s.pct != null ? '<small class="mut" style="display:block;font-size:13px;font-weight:500">' + pcs(s.pct, 1) + "% ustama</small>" : "")) + "</div>";
    h += '<div class="adtx">' + TGT.map(function (x) {
      var u = +x.paid_usd / +x.gram, m = +x.market_usd || TGMKT, fp = m ? (u - m) / m * 100 : null;
      return '<div class="li"><span style="min-width:0"><b>' + gr(x.gram) + " · " + (x.cur === "uzs" ? som(Math.round(+x.paid)) : usd(+x.paid)) + "</b>" +
        '<small class="mut" style="display:block;font-size:13px">' + dmy(x.day) + " · 1 Gram = " + usd(u) + (fp != null ? " · ustama " + pcs(fp, 1) + "%" + (x.market_usd ? "" : " (hozirgi kurs bo'yicha)") : "") +
        (x.note ? " · " + esc(x.note) : "") + "</small></span>" +
        '<button class="ib ghost" type="button" data-tgtd="' + x.id + '" aria-label="O\'chirish" title="O\'chirish">' + ic("trash", 18) + "</button></div>";
    }).join("") + "</div></section>";
    return h;
  }
  function tgTopOpen() {
    var t = ymd(new Date()), rt = adRate(null) || ADRATE, d = document.createElement("div"); d.className = "dlg";
    d.innerHTML = '<form class="in" role="dialog" aria-modal="true" aria-labelledby="tt-t" novalidate><h2 id="tt-t">Hisobni to\'ldirish</h2>' +
      '<label class="field">Sana<input name="d" type="date" value="' + t + '" max="' + t + '"></label>' +
      '<label class="field">Hisobga tushgan Gram<input data-af name="g" type="number" inputmode="decimal" min="0.0001" step="0.0001" placeholder="Masalan: 13.80"></label>' +
      '<div class="row" style="flex-wrap:nowrap;align-items:flex-end"><label class="field" style="flex:1">Kartadan yechilgan summa<input name="p" type="number" inputmode="decimal" min="0.01" step="0.01" placeholder="Masalan: 12.38"></label>' +
      '<label class="field" style="flex:none"><span class="sr">Valyuta</span><select name="c"><option value="usd">$</option><option value="uzs">so\'m</option></select></label></div>' +
      "<p style=\"margin-top:-8px\">Bank ilovasida yechilgan aniq summa — komissiyalar bilan birga." + (rt ? " So'mda yozsangiz, 1 $ = " + num(rt) + " so'm bo'yicha dollarga aylantiriladi." : "") + "</p>" +
      '<label class="field">Izoh (ixtiyoriy)<input name="n" type="text" maxlength="120" placeholder="Masalan: Wallet, karta orqali"></label>' +
      '<div class="err" role="alert" hidden></div>' +
      '<div class="acts"><button class="btn soft" type="button" data-x="0">Bekor qilish</button><button class="btn pri" type="submit">Saqlash</button></div></form>';
    tgDlg(d, function (f, er, done) {
      var g = +f.g.value.trim().replace(",", "."), p = +f.p.value.trim().replace(",", "."), c = f.c.value;
      if (!f.d.value) { er.hidden = false; er.textContent = "Sanani tanlang."; return }
      if (!(g > 0)) { er.hidden = false; er.textContent = "Gram miqdorini to'g'ri kiriting."; f.g.focus(); return }
      if (!(p > 0)) { er.hidden = false; er.textContent = "Yechilgan summani to'g'ri kiriting."; f.p.focus(); return }
      if (c === "uzs" && !rt) { er.hidden = false; er.textContent = "Dollar kursi noma'lum — summani dollarda yozing."; return }
      rpc("admin_tg_topup_add", { p_day: f.d.value, p_gram: g, p_paid: p, p_cur: c, p_uzs_rate: c === "uzs" ? rt : null, p_market_usd: TGMKT || null, p_note: f.n.value.trim() })
        .then(function () { done(); toast("Saqlandi."); tgLoad() }).catch(function (e) { done(e) });
    });
  }

  /* Telegram Ads API: holat va reklama holatlari */
  var TGST = { active: ["Faol", "ok"], on_hold: ["To'xtab turibdi", "warn"], on_review: ["Tekshiruvda", "warn"], ready_for_review: ["Tekshiruvga tayyor", "mut"],
    declined: ["Rad etilgan", "bad"], stopped: ["To'xtatilgan", "mut"] };
  function tgApiCard(api) {
    var e = api && api.error || "";
    if (!e || e === "developer_only") return "";
    var steps = '<ol style="margin:8px 0 0;padding-left:20px;font-size:14px;line-height:1.6">' +
      "<li>ads.telegram.org → <b>Account → API</b> → <b>Copy Token</b>. «IP address restrictions» maydoni bo'sh qolsin.</li>" +
      "<li>Supabase → <b>Edge Functions → Secrets</b> → <b>Add new secret</b>: nomi <b>TG_ADS_TOKEN</b>, qiymati — nusxalangan token.</li>" +
      "<li>Shu sahifani yangilang.</li></ol>";
    if (e === "nofn") return '<section class="card adbud" style="margin-bottom:16px"><h2>Telegram Ads API hali o\'rnatilmagan</h2><p class="mut" style="margin:0;font-size:14px">Supabase\'da <b>tg-ads</b> server funksiyasi yo\'q. U o\'rnatilgach, sarf va natijalar kabinetdan o\'zi olinadi. Hozircha pastdagi qo\'lda hisob ishlaydi.</p></section>';
    if (e === "not_configured") return '<section class="card adbud" style="margin-bottom:16px"><h2>Telegram Ads API ulanmagan</h2><p class="mut" style="margin:0;font-size:14px">Token qo\'yilsa, sarf, ko\'rishlar va bosishlar kabinetdan o\'zi olinadi — qo\'lda kiritish kerak bo\'lmaydi.</p>' + steps + "</section>";
    if (e === "bad_token") return '<section class="card adbud" style="margin-bottom:16px"><h2>Telegram Ads token ishlamayapti</h2><p class="mut" style="margin:0;font-size:14px">Token noto\'g\'ri, bekor qilingan yoki kabinetda IP cheklovi qo\'yilgan. Yangi tokenni qayta qo\'ying:</p>' + steps + "</section>";
    return '<section class="card adbud" style="margin-bottom:16px"><h2>Telegram Ads\'dan ma\'lumot olinmadi</h2><p class="mut" style="margin:0;font-size:14px">' + esc(api.message || e) + ". Birozdan keyin yangilab ko'ring. Hozircha qo'lda hisob ko'rsatilmoqda.</p></section>";
  }
  function tgDraw(db, g, api) {
    var el = $("#adb"); if (!el) return;
    if (api && api.ok && db.tg_since !== undefined) { tgDrawApi(db, g, api); return }
    if (db.tg_since === undefined) {
      el.innerHTML = '<div class="card"><h2>Baza hali yangilanmagan</h2><p class="mut" style="margin:0;font-size:14px">Telegram Ads hisobi uchun Supabase → SQL Editor\'da <b>app_update_38.sql</b> ni ishga tushiring.</p></div>';
      return;
    }
    var days = db.days || [], sp = db.tg_spend || [], rt = adRate(null) || ADRATE;
    var nu = 0, tu = 0, mu = 0, tl = 0, rv = 0, rvAll = 0, utg = 0, ufr = 0, ust = 0, unk = 0, spU = 0, byDay = {};
    days.forEach(function (x) { nu += x.users; tu += x.users_tgads || 0; mu += x.users_ads || 0; tl += x.listings_tgads || 0; rv += +x.revenue_tgads || 0; rvAll += +x.revenue || 0;
      utg += x.users_tg || 0; ufr += x.users_friends || 0; ust += x.users_store || 0; unk += x.users_unknown || 0 });
    sp.forEach(function (x) { spU += +x.amount; byDay[x.day] = (byDay[x.day] || 0) + +x.amount });
    var today = ymd(new Date()), cEst = 0, cs = TGC || [], cPer = {};
    days.forEach(function (x) {
      if (x.day > today) return;
      cs.forEach(function (c) { if (c.start <= x.day && (c.end || today) >= x.day) { var v = +c.daily; cEst += v; byDay[x.day] = (byDay[x.day] || 0) + v; cPer[c.id] = (cPer[c.id] || 0) + v } });
    });
    var mUsd = spU; spU += cEst;
    var spS = rt ? spU * rt : 0, org = Math.max(0, nu - mu - tu);
    var per = function (n) { return n && spU ? (rt ? som(Math.round(spS / n)) : "") + ' <span class="mut">· ' + usd(spU / n) + "</span>" : "—" };
    var h = tgApiCard(api) + tgTopCard();
    var hp = $(".hd p"); if (hp) hp.textContent = "Telegram Ads · sarf qo'lda kiritiladi";
    if (!db.tg_since) h += '<section class="card adbud"><div class="ch"><div><h2>Telegram Ads boshlangan kun</h2><span>Shu kundan keyin «Telegram» deb javob berib ro\'yxatdan o\'tganlar Telegram Ads\'dan kelgan deb hisoblanadi. Undan oldingilar — o\'zi kelganlar.</span></div>' +
      '<button class="btn pri" type="button" data-tgx="set">Kunni kiritish</button></div></section>';
    h += '<section class="kpis k3" aria-label="Yangi foydalanuvchilar" style="margin-bottom:16px">' +
      kpi("Yangi foydalanuvchilar", num(nu), '<span class="s">davrda ro\'yxatdan o\'tganlar · test hisoblarsiz</span>') +
      kpi("O'zi kelganlar", num(org), '<span class="s">Meta Ads\'dan ' + num(mu) + " (alohida) · Telegram " + num(utg) + " · tanishlar " + num(ufr) + " · do'kon " + num(ust) + " · javobsiz " + num(unk) + "</span>") +
      kpi("Telegram Ads'dan", '<span style="color:var(--kst)">' + num(tu) + "</span>", '<span class="s">' + (tu ? "1 ta foydalanuvchi: " + per(tu) : db.tg_since ? "Hali hech kim kelmagan" : "Boshlangan kun kiritilmagan") + "</span>") +
      "</section>";
    h += '<section class="kpis k3" aria-label="Asosiy ko\'rsatkichlar">' +
      kpi("Reklama sarfi", usd(spU), '<span class="s">' + (spU ? (rt ? "≈ " + som(Math.round(spS)) + " · " : "") + "byudjet bo'yicha " + usd(cEst) + (sp.length ? " · yozuvlar " + (mUsd < 0 ? "−" : "") + usd(Math.abs(mUsd)) : "") : "Bu davrda sarf yo'q") + "</span>") +
      kpi("Reklama orqali e'lonlar", num(tl), '<span class="s">' + (tl ? "1 ta e'lon: " + per(tl) : "Telegram Ads'dan kelganlar hali e'lon joylamagan") + "</span>") +
      kpi("Telegram'dan kelganlar to'lovi", num(rv) + ' <small style="font-size:15px;font-weight:600">so\'m</small>',
        '<span class="s ' + (rv && spS && rv >= spS ? "up" : "") + '">' + (spS ? "ROAS " + Math.round(rv / spS * 100) + "% · " + (rv - spS >= 0 ? "foyda " : "zarar ") + som(Math.abs(Math.round(rv - spS))) + " · " : "") +
        "jami tushum " + som(rvAll) + (db.test ? " · sinov to'lovlarisiz" : "") + "</span>") +
      "</section>";
    var mx = { s: 0, u: 0, l: 0 }; days.forEach(function (x) { mx.s = Math.max(mx.s, byDay[x.day] || 0); mx.u = Math.max(mx.u, x.users_tgads || 0); mx.l = Math.max(mx.l, x.listings_tgads || 0) });
    var every = innerWidth < 700 ? Math.max(1, Math.ceil(days.length / 6)) : days.length > 45 ? 14 : days.length > 31 ? 7 : days.length > 14 ? 3 : 1;
    var chart = days.length ? '<div class="chart" role="img" aria-label="Kunlar bo\'yicha sarf va natija">' + days.map(function (x) {
      var s = byDay[x.day] || 0, u = x.users_tgads || 0, l = x.listings_tgads || 0, t = dm(x.day) + ": " + usd(s) + " sarf, " + u + " ta foydalanuvchi, " + l + " ta e'lon";
      return '<div class="d" title="' + esc(t) + '"><span style="height:' + (mx.s ? s / mx.s * 100 : 0) + '%;background:var(--ks)"></span><span style="height:' + (mx.u ? u / mx.u * 100 : 0) +
        '%;background:var(--tx)"></span><span style="height:' + (mx.l ? l / mx.l * 100 : 0) + '%;background:var(--kg)"></span></div>';
    }).join("") + '</div><div class="xl" aria-hidden="true">' + days.map(function (x, i) { return "<span>" + ((days.length - 1 - i) % every === 0 ? esc(x.day.slice(8, 10)) : "") + "</span>" }).join("") + "</div>" : '<div class="empty">Bu davrda ma\'lumot yo\'q</div>';
    var camps = TGC === null ? '<div class="empty">Kampaniyalar uchun Supabase\'da <b>app_update_39.sql</b> ni ishga tushiring.</div>' : cs.length ? '<div class="adtx">' + cs.map(function (c) {
      var live = !c.end || c.end >= today, fut = c.start > today;
      return '<div class="li"><span style="min-width:0"><b>' + esc(c.name) + '</b> <span class="b ' + (fut ? "warn" : live ? "ok" : "mut") + '" style="height:22px;font-size:12px">' + (fut ? "Boshlanmagan" : c.end === today ? "Bugun tugaydi" : live ? "Faol" : "To'xtatilgan") + "</span>" +
        '<small class="mut" style="display:block;font-size:13px">' + usd(c.daily) + " / kun · " + dmy(c.start) + " – " + (c.end ? dmy(c.end) : "hozirgacha") + (cPer[c.id] ? " · davrda " + usd(cPer[c.id]) : "") + "</small></span>" +
        '<span style="display:flex;align-items:center;gap:2px;flex:none">' + (live && c.end !== today ? '<button class="ib ghost" type="button" data-tgc="budget" data-id="' + c.id + '" data-v="' + c.daily + '" aria-label="Kunlik byudjetni o\'zgartirish" title="Kunlik byudjetni o\'zgartirish">' + ic("edit", 18) + "</button>" +
          '<button class="btn soft" type="button" data-tgc="stop" data-id="' + c.id + '" data-n="' + esc(c.name) + '" style="min-height:36px">To\'xtatish</button>' : "") +
        '<button class="ib ghost" type="button" data-tgc="del" data-id="' + c.id + '" data-n="' + esc(c.name) + '" aria-label="O\'chirish" title="O\'chirish">' + ic("trash", 18) + "</button></span></div>";
    }).join("") + "</div>" : '<div class="empty">Hali kampaniya kiritilmagan. Telegram Ads\'da reklamani yoqqach, shu yerga kunlik byudjeti bilan qo\'shing — sarf har kuni o\'zi hisoblanadi.</div>';
    var list = sp.length ? '<div class="adtx">' + sp.map(function (x) {
      return '<div class="li"><span><b>' + dmy(x.day) + "</b>" + (x.note ? '<small class="mut" style="display:block;font-size:13px">' + esc(x.note) + "</small>" : "") + '</span><span style="display:flex;align-items:center;gap:6px"><b' + (+x.amount < 0 ? ' style="color:var(--kgt)"' : "") + ">" + (+x.amount < 0 ? "−" : "") + usd(Math.abs(+x.amount)) + "</b>" +
        '<button class="ib ghost" type="button" data-tgdel="' + x.id + '" aria-label="O\'chirish" title="O\'chirish">' + ic("trash", 18) + "</button></span></div>";
    }).join("") + "</div>" : '<div class="empty">Bu davrda qo\'lda yozuv yoki to\'g\'rilash yo\'q</div>';
    h += '<div class="split"><section class="card"><div class="ch"><div><h2>Sarf va natija</h2><span>' + dmy(g.s) + " – " + dmy(g.u) + "</span></div></div>" +
      '<div class="lg"><span><i style="background:var(--ks)"></i>Reklama sarfi</span><span><i style="background:var(--tx)"></i>Telegram Ads\'dan ro\'yxatdan o\'tganlar</span><span><i style="background:var(--kg)"></i>Ular joylagan e\'lonlar</span></div>' + chart + "</section>" +
      '<section class="card"><div class="ch"><div><h2>Kampaniyalar</h2><span>Sarf kunlik byudjet bo\'yicha o\'zi hisoblanadi</span></div><button class="btn pri" type="button" data-tgx="camp">' + ic("plus", 18) + "Kampaniya</button></div>" + camps + "</section></div>" +
      '<section class="card" style="margin-top:16px"><div class="ch"><div><h2>Haqiqiy sarf va to\'g\'rilashlar</h2><span>Oyda bir marta Telegram Ads kabinetidagi haqiqiy summani kiriting — farq o\'zi to\'g\'rilanadi</span></div>' +
      '<div class="row"><button class="btn soft" type="button" data-tgx="add">Bir martalik sarf</button><button class="btn pri" type="button" data-tgx="act">Haqiqiy sarfni kiritish</button></div></div>' + list + "</section>";
    h += '<div class="note" role="note" style="margin-top:16px">' + ic("alert", 18) + "<span>Qanday hisoblanadi: «Qayerdan bildingiz?» savoliga <b>«Telegram»</b> deb javob berib, " +
      (db.tg_since ? "<b>" + dmy(db.tg_since) + "</b> dan" : "Telegram Ads boshlangan kundan") + " keyin ro'yxatdan o'tganlar Telegram Ads'dan kelgan deb olinadi. «Instagram reklamasi» deganlar — Meta Ads. " +
      "Kimdir reklamasiz (kanal yoki guruhdan) kelganini bilsangiz, foydalanuvchi kartasida manbani «Telegram — reklamasiz» qiling. Sarf: har bir kampaniyaning kunlik byudjeti har kuni o'zi qo'shiladi (taxminiy). Oyda bir marta kabinetdagi haqiqiy summani kiritsangiz, farq to'g'rilash yozuvi bo'lib tushadi va hisob aniq bo'ladi.</span></div>";
    el.innerHTML = h;
  }
  /* API ulangan: sarf, ko'rishlar va bosishlar Telegram Ads kabinetidan; natija (ro'yxat, e'lon, to'lov) — Kaleet bazasidan */
  function tgDrawApi(db, g, api) {
    var el = $("#adb"); if (!el) return;
    var hp = $(".hd p"); if (hp) hp.textContent = "Telegram Ads · kabinetdan avtomatik (API)";
    var cur = api.currency || "TON", ur = api.rate && +api.rate.usd || 0, rt = adRate(null) || ADRATE;
    var cn = cur === "TON" || cur === "GRAM" ? "Gram" : cur === "XTR" ? "⭐" : cur;   /* Toncoin endi Gram deb ataladi */
    var nat = function (v) { v = +v || 0; return (cur === "EUR" ? "€" : "") + v.toLocaleString("en-US", { maximumFractionDigits: cur === "XTR" ? 0 : 2 }) + (cur === "EUR" ? "" : " " + cn) };
    var ts = cur === "TON" || cur === "GRAM" ? tgTopStats() : null;
    if (ts && ts.unit) ur = ts.unit;        /* to'ldirishlar kiritilgan: sarf siz haqiqatda to'lagan narx bo'yicha */
    var money = function (v) { v = +v || 0; return ur ? usd(v * ur) : nat(v) };   /* asosiy ko'rinish: dollar; kurs bo'lmasa hisob valyutasi */
    var both = function (v) { return ur ? usd(v * ur) + ' <span class="mut">· ' + nat(v) + "</span>" : nat(v) };
    var days = db.days || [], ad = api.daily || [], byDay = {}, sp = 0, vw = 0, ck = 0, ac = 0;
    ad.forEach(function (x) { byDay[x.day] = (byDay[x.day] || 0) + x.spent; sp += x.spent; vw += x.views; ck += x.clicks; ac += x.actions });
    var nu = 0, tu = 0, mu = 0, tl = 0, rv = 0, rvAll = 0, utg = 0, ufr = 0, ust = 0, unk = 0;
    days.forEach(function (x) { nu += x.users; tu += x.users_tgads || 0; mu += x.users_ads || 0; tl += x.listings_tgads || 0; rv += +x.revenue_tgads || 0; rvAll += +x.revenue || 0;
      utg += x.users_tg || 0; ufr += x.users_friends || 0; ust += x.users_store || 0; unk += x.users_unknown || 0 });
    var spU = ur ? sp * ur : 0, spS = spU && rt ? spU * rt : 0, org = Math.max(0, nu - mu - tu);
    var per = function (k) { return k && sp ? (spS ? som(Math.round(spS / k)) + ' <span class="mut">· ' + money(sp / k) + "</span>" : money(sp / k)) : "—" };
    var acc = api.account || {}, h = "";
    if (!db.tg_since) h += '<section class="card adbud"><div class="ch"><div><h2>Telegram Ads boshlangan kun</h2><span>Shu kundan keyin «Telegram» deb javob berib ro\'yxatdan o\'tganlar Telegram Ads\'dan kelgan deb hisoblanadi. Undan oldingilar — o\'zi kelganlar.</span></div>' +
      '<button class="btn pri" type="button" data-tgx="set">Kunni kiritish</button></div></section>';
    h += '<section class="card adbud" style="margin-bottom:16px"><div class="ch"><div><h2>Kabinet balansi</h2><span>' + esc(acc.title || "Telegram Ads") + " · ads.telegram.org</span></div>" +
      '<div class="row" style="gap:24px"><div><span class="mut" style="font-size:13px;display:block">Qolgan byudjet</span><b style="font-size:22px' + (acc.remaining_budget < (ur ? 5 / ur : 5) ? ";color:var(--bad)" : "") + '">' + both(acc.remaining_budget) + "</b></div>" +
      '<div><span class="mut" style="font-size:13px;display:block">Jami sarflangan</span><b style="font-size:22px">' + both(acc.spent_budget) + "</b></div></div></div></section>";
    h += tgTopCard();
    h += '<section class="kpis k3" aria-label="Yangi foydalanuvchilar" style="margin-bottom:16px">' +
      kpi("Yangi foydalanuvchilar", num(nu), '<span class="s">davrda ro\'yxatdan o\'tganlar · test hisoblarsiz</span>') +
      kpi("O'zi kelganlar", num(org), '<span class="s">Meta Ads\'dan ' + num(mu) + " (alohida) · Telegram " + num(utg) + " · tanishlar " + num(ufr) + " · do'kon " + num(ust) + " · javobsiz " + num(unk) + "</span>") +
      kpi("Telegram Ads'dan", '<span style="color:var(--kst)">' + num(tu) + "</span>", '<span class="s">' + (tu ? "1 ta foydalanuvchi: " + per(tu) : db.tg_since ? "Hali hech kim kelmagan" : "Boshlangan kun kiritilmagan") + "</span>") +
      "</section>";
    h += '<section class="kpis k3" aria-label="Asosiy ko\'rsatkichlar">' +
      kpi("Reklama sarfi", money(sp), '<span class="s">' + (sp ? (ur ? nat(sp) + (spS ? " · ≈ " + som(Math.round(spS)) : "") : "dollar kursi olinmadi") : "Bu davrda sarf yo'q") + "</span>") +
      kpi("Reklama orqali e'lonlar", num(tl), '<span class="s">' + (tl ? "1 ta e'lon: " + per(tl) : "Telegram Ads'dan kelganlar hali e'lon joylamagan") + "</span>") +
      kpi("Telegram'dan kelganlar to'lovi", num(rv) + ' <small style="font-size:15px;font-weight:600">so\'m</small>',
        '<span class="s ' + (rv && spS && rv >= spS ? "up" : "") + '">' + (spS ? "ROAS " + Math.round(rv / spS * 100) + "% · " + (rv - spS >= 0 ? "foyda " : "zarar ") + som(Math.abs(Math.round(rv - spS))) + " · " : "") +
        "jami tushum " + som(rvAll) + (db.test ? " · sinov to'lovlarisiz" : "") + "</span>") +
      "</section>";
    h += '<section class="minis" aria-label="Telegram Ads ko\'rsatkichlari" style="margin-top:16px">' +
      mini("Ko'rishlar", num(vw)) + mini("Bosishlar", num(ck)) + mini("CTR", vw ? pcs(ck / vw * 100, 2) + "%" : "—") +
      mini("CPM (1000 ko'rish)", vw ? money(sp / vw * 1000) : "—") + mini("1 bosish (CPC)", ck ? money(sp / ck) : "—") + "</section>";
    var mx = { s: 0, u: 0, l: 0 }; days.forEach(function (x) { mx.s = Math.max(mx.s, byDay[x.day] || 0); mx.u = Math.max(mx.u, x.users_tgads || 0); mx.l = Math.max(mx.l, x.listings_tgads || 0) });
    var every = innerWidth < 700 ? Math.max(1, Math.ceil(days.length / 6)) : days.length > 45 ? 14 : days.length > 31 ? 7 : days.length > 14 ? 3 : 1;
    var chart = days.length ? '<div class="chart" role="img" aria-label="Kunlar bo\'yicha sarf va natija">' + days.map(function (x) {
      var s = byDay[x.day] || 0, u = x.users_tgads || 0, l = x.listings_tgads || 0, t = dm(x.day) + ": " + money(s) + " sarf, " + u + " ta foydalanuvchi, " + l + " ta e'lon";
      return '<div class="d" title="' + esc(t) + '"><span style="height:' + (mx.s ? s / mx.s * 100 : 0) + '%;background:var(--ks)"></span><span style="height:' + (mx.u ? u / mx.u * 100 : 0) +
        '%;background:var(--tx)"></span><span style="height:' + (mx.l ? l / mx.l * 100 : 0) + '%;background:var(--kg)"></span></div>';
    }).join("") + '</div><div class="xl" aria-hidden="true">' + days.map(function (x, i) { return "<span>" + ((days.length - 1 - i) % every === 0 ? esc(x.day.slice(8, 10)) : "") + "</span>" }).join("") + "</div>" : '<div class="empty">Bu davrda ma\'lumot yo\'q</div>';
    var ads = (api.ads || []).slice().sort(function (a, b) { return (b.period.spent - a.period.spent) || (b.id - a.id) });
    var list = ads.length ? '<div class="adtx">' + ads.map(function (a) {
      var st = a.paused && a.status === "active" ? ["Pauzada", "mut"] : TGST[a.status] || [a.status || "—", "mut"], p = a.period || {};
      return '<div class="li"><span style="min-width:0"><b>' + esc(a.title || "Reklama #" + a.id) + '</b> <span class="b ' + st[1] + '" style="height:22px;font-size:12px">' + esc(st[0]) + "</span>" +
        '<small class="mut" style="display:block;font-size:13px">' + num(p.views) + " ko'rish · " + num(p.clicks) + " bosish" + (p.views ? " · CTR " + pcs(p.clicks / p.views * 100, 2) + "%" : "") +
        " · CPM " + nat(a.cpm) + (a.daily_budget_limit ? " · kunlik limit " + nat(a.daily_budget_limit) : "") + "</small>" +
        (a.status === "declined" && a.decline ? '<small style="display:block;font-size:13px;color:var(--bad)">' + esc(a.decline) + "</small>" : "") + "</span>" +
        '<b style="flex:none">' + money(p.spent) + "</b></div>";
    }).join("") + "</div>" : '<div class="empty">Kabinetda hali reklama yo\'q</div>';
    h += '<div class="split" style="margin-top:16px"><section class="card"><div class="ch"><div><h2>Sarf va natija</h2><span>' + dmy(g.s) + " – " + dmy(g.u) + "</span></div></div>" +
      '<div class="lg"><span><i style="background:var(--ks)"></i>Reklama sarfi</span><span><i style="background:var(--tx)"></i>Telegram Ads\'dan ro\'yxatdan o\'tganlar</span><span><i style="background:var(--kg)"></i>Ular joylagan e\'lonlar</span></div>' + chart + "</section>" +
      '<section class="card"><div class="ch"><div><h2>Reklamalar</h2><span>Davrdagi sarf bo\'yicha · ' + num(api.ads_total || ads.length) + " ta</span></div>" +
      '<a class="btn soft" href="https://ads.telegram.org/" target="_blank" rel="noopener">Kabinet</a></div>' + list + "</section></div>";
    h += '<p class="mut" style="font-size:13px;margin:16px 0 0">Sarf, ko\'rishlar va bosishlar Telegram Ads kabinetidan (kunlar UTC bo\'yicha, ya\'ni Toshkent vaqti 05:00 dan). ' +
      "Natija — «Qayerdan bildingiz?» savoliga <b>«Telegram»</b> deb javob berib, " + (db.tg_since ? "<b>" + dmy(db.tg_since) + "</b> dan" : "boshlangan kundan") + " keyin ro'yxatdan o'tganlar. " +
      (ts && ts.unit ? "1 " + esc(cn) + " = " + usd(ur) + " — to'ldirishlardagi haqiqiy narx (komissiya bilan)" + (TGMKT ? ", bozorda " + usd(TGMKT) : "") + (rt ? " · 1 $ = " + num(rt) + " so'm" : "") + " · "
        : ur ? "1 " + esc(cn) + " = " + usd(ur) + " (" + esc(api.rate.src || "") + ", bozor kursi — komissiyasiz)" + (rt ? " · 1 $ = " + num(rt) + " so'm" : "") + " · " : "") +
      "Ma'lumot " + dt(api.ts) + " holatiga. Qo'lda kiritilgan kampaniya va sarflar API ulangandan keyin hisobga olinmaydi." +
      ((api.warn || []).length ? '<br><span style="color:var(--warn)">Ogohlantirish: ' + esc(api.warn[0]) + "</span>" : "") + "</p>";
    el.innerHTML = h;
  }
  function tgSetOpen() {
    var t = ymd(new Date()), d = document.createElement("div"); d.className = "dlg";
    d.innerHTML = '<form class="in" role="dialog" aria-modal="true" aria-labelledby="tg-t" novalidate><h2 id="tg-t">Telegram Ads sozlamalari</h2>' +
      '<label class="field">Telegram Ads boshlangan kun<input name="s" type="date" value="' + esc(TGSINCE || t) + '" max="' + t + '"></label>' +
      "<p style=\"margin-top:-8px\">Shu kundan boshlab «Telegram» deb javob berganlar Telegram Ads'dan kelgan deb hisoblanadi. Oldin ro'yxatdan o'tganlar — o'zi kelganlar bo'lib qoladi.</p>" +
      '<div class="err" role="alert" hidden></div>' +
      '<div class="acts"><button class="btn soft" type="button" data-x="0">Bekor qilish</button><button class="btn pri" type="submit">Saqlash</button></div></form>';
    tgDlg(d, function (f, er, done) {
      if (!f.s.value) { er.hidden = false; er.textContent = "Kunni tanlang."; return }
      rpc("admin_tg_settings_save", { p_since: f.s.value }).then(function () { TGSINCE = f.s.value; done(); toast("Saqlandi."); adsPage() }).catch(function (e) { done(e) });
    });
  }
  function tgAddOpen() {
    var t = ymd(new Date()), d = document.createElement("div"); d.className = "dlg";
    d.innerHTML = '<form class="in" role="dialog" aria-modal="true" aria-labelledby="ta-t" novalidate><h2 id="ta-t">Sarf qo\'shish</h2>' +
      '<label class="field">Sarf (USD)<input name="a" type="number" inputmode="decimal" min="0.01" step="0.01" placeholder="Masalan: 25"></label>' +
      "<p style=\"margin-top:-8px\">Telegram Ads kabinetidagi sarf. TON yoki EUR'da bo'lsa, dollarga aylantirib yozing.</p>" +
      '<label class="field">Sana<input name="d" type="date" value="' + t + '" max="' + t + '"></label>' +
      '<label class="field">Izoh (ixtiyoriy)<input name="n" type="text" maxlength="120" placeholder="Masalan: Uy-joy kanallari, 1-kampaniya"></label>' +
      '<div class="err" role="alert" hidden></div>' +
      '<div class="acts"><button class="btn soft" type="button" data-x="0">Bekor qilish</button><button class="btn pri" type="submit">Qo\'shish</button></div></form>';
    tgDlg(d, function (f, er, done) {
      var a = f.a.value.trim().replace(",", ".");
      if (!(+a > 0)) { er.hidden = false; er.textContent = "Summani to'g'ri kiriting."; f.a.focus(); return }
      if (!f.d.value) { er.hidden = false; er.textContent = "Sanani tanlang."; return }
      rpc("admin_tg_spend_add", { p_day: f.d.value, p_amount: +a, p_note: f.n.value.trim() }).then(function () { done(); toast("Sarf qo'shildi."); tgLoad() }).catch(function (e) { done(e) });
    });
  }
  function tgCampOpen() {
    var t = ymd(new Date()), d = document.createElement("div"); d.className = "dlg";
    d.innerHTML = '<form class="in" role="dialog" aria-modal="true" aria-labelledby="tc-t" novalidate><h2 id="tc-t">Kampaniya qo\'shish</h2>' +
      '<label class="field">Nomi<input name="n" type="text" maxlength="80" placeholder="Masalan: Uy-joy kanallari"></label>' +
      '<label class="field">Kunlik byudjet (USD)<input name="a" type="number" inputmode="decimal" min="0.01" step="0.01" placeholder="Masalan: 10"></label>' +
      "<p style=\"margin-top:-8px\">Telegram Ads'da reklamaga qo'ygan kunlik byudjet. TON yoki EUR'da bo'lsa, dollarga aylantirib yozing.</p>" +
      '<div class="row" style="flex-wrap:nowrap"><label class="field" style="flex:1">Boshlangan kun<input name="s" type="date" value="' + t + '"></label>' +
      '<label class="field" style="flex:1">Tugash kuni (ixtiyoriy)<input name="e" type="date"></label></div>' +
      '<div class="err" role="alert" hidden></div>' +
      '<div class="acts"><button class="btn soft" type="button" data-x="0">Bekor qilish</button><button class="btn pri" type="submit">Qo\'shish</button></div></form>';
    tgDlg(d, function (f, er, done) {
      var a = f.a.value.trim().replace(",", ".");
      if (!f.n.value.trim()) { er.hidden = false; er.textContent = "Nomini yozing."; f.n.focus(); return }
      if (!(+a > 0)) { er.hidden = false; er.textContent = "Kunlik byudjetni to'g'ri kiriting."; f.a.focus(); return }
      if (!f.s.value) { er.hidden = false; er.textContent = "Boshlangan kunni tanlang."; return }
      if (f.e.value && f.e.value < f.s.value) { er.hidden = false; er.textContent = "Tugash kuni boshlanishdan oldin bo'lmasin."; return }
      rpc("admin_tg_camp_add", { p_name: f.n.value.trim(), p_daily: +a, p_start: f.s.value, p_end: f.e.value || null }).then(function () { done(); toast("Kampaniya qo'shildi."); tgLoad() }).catch(function (e) { done(e) });
    });
  }
  function tgActOpen() {
    var t = ymd(new Date()), g = adRange(), d = document.createElement("div"); d.className = "dlg";
    var s0 = t.slice(0, 8) + "01";
    d.innerHTML = '<form class="in" role="dialog" aria-modal="true" aria-labelledby="tr-t" novalidate><h2 id="tr-t">Haqiqiy sarfni kiritish</h2>' +
      "<p>Telegram Ads kabinetida shu davr uchun ko'rsatilgan jami sarfni yozing. Hisobdagi taxmin bilan farq to'g'rilash yozuvi bo'lib tushadi.</p>" +
      '<div class="row" style="flex-wrap:nowrap"><label class="field" style="flex:1">Dan<input name="s" type="date" value="' + s0 + '" max="' + t + '"></label>' +
      '<label class="field" style="flex:1">Gacha<input name="u" type="date" value="' + t + '" max="' + t + '"></label></div>' +
      '<label class="field">Kabinetdagi sarf (USD)<input data-af name="a" type="number" inputmode="decimal" min="0" step="0.01" placeholder="Masalan: 284.50"></label>' +
      '<div class="err" role="alert" hidden></div>' +
      '<div class="acts"><button class="btn soft" type="button" data-x="0">Bekor qilish</button><button class="btn pri" type="submit">Saqlash</button></div></form>';
    tgDlg(d, function (f, er, done) {
      var a = f.a.value.trim().replace(",", ".");
      if (!f.s.value || !f.u.value || f.s.value > f.u.value) { er.hidden = false; er.textContent = "Davrni to'g'ri tanlang."; return }
      if (a === "" || !(+a >= 0)) { er.hidden = false; er.textContent = "Summani to'g'ri kiriting."; f.a.focus(); return }
      rpc("admin_tg_actual", { p_since: f.s.value, p_until: f.u.value, p_actual: +a }).then(function (diff) {
        done(); diff = +diff || 0;
        toast(diff ? "To'g'rilandi: " + (diff < 0 ? "−" : "+") + usd(Math.abs(diff)) : "Hisob kabinet bilan bir xil — to'g'rilash kerak emas."); tgLoad();
      }).catch(function (e) { done(e) });
    });
  }
  function tgDlg(d, submit) {
    document.body.appendChild(d);
    var f = $("form", d), er = $(".err", f), b = $("button[type=submit]", f);
    ($("[data-af]", f) || $("input", f)).focus();
    function close() { d.remove(); document.removeEventListener("keydown", key) }
    function key(e) { if (e.key === "Escape") close() }
    document.addEventListener("keydown", key);
    d.addEventListener("click", function (e) { if (e.target === d || e.target.closest('[data-x="0"]')) close() });
    f.addEventListener("submit", function (e) {
      e.preventDefault(); er.hidden = true; b.disabled = true;
      submit(f, er, function (err) { if (err) { b.disabled = false; er.hidden = false; er.textContent = errText(err) } else close() });
      if (!er.hidden) b.disabled = false;
    });
  }

  /* To'lov chegarasi: sarf chegaraga yetganda Meta kartadan yechadi va hisob 0 dan boshlanadi */
  function budLoad(force) {
    var el = $("#adbud"); if (!el) return;
    if (!ADSET || ADSET._err) { el.innerHTML = ""; return }
    if (!ADSET.threshold || !ADSET.since) {
      el.innerHTML = '<section class="card adbud"><div class="ch"><div><h2>To\'lov chegarasi</h2><span>Reklama hisobidagi to\'lov chegarasini (порог оплаты) kiriting — kartadan keyingi yechilishgacha qancha qolgani va qachon yechilishi ko\'rinadi.</span></div>' +
        '<button class="btn pri" type="button" data-adx="set">Chegarani kiritish</button></div></section>';
      return;
    }
    var k = ADSET.since + "|" + ADSET.threshold;
    if (ADBUD && ADBUD.k === k && !force && Date.now() - ADBUD.ts < 5 * 60e3) { budDraw(); return }
    el.innerHTML = '<section class="card adbud"><h2>To\'lov chegarasi</h2><span class="mut">Sarf hisoblanmoqda…</span></section>';
    adsFn({ since: ADSET.since, until: ymd(new Date()) }).then(function (m) {
      ADBUD = { k: k, ts: Date.now(), m: m }; budDraw();
    });
  }
  function budDraw() {
    var el = $("#adbud"); if (!el || !ADBUD) return;
    var m = ADBUD.m;
    if (!m || !m.ok) { el.innerHTML = ""; return }
    var cur = m.account && m.account.currency || "USD", rt = adRate(m), A = +ADSET.threshold;
    var spU = toU(+(m.total || {}).spend || 0, cur, rt), n = Math.floor(spU / A + 1e-9), acc = spU - n * A, left = A - acc, pc = Math.min(100, acc / A * 100);
    var t = ymd(new Date()), daysN = Math.max(1, Math.round((new Date(t + "T00:00") - new Date(ADSET.since + "T00:00")) / 864e5) + 1);
    var bd = m.budget && m.budget.daily ? toU(m.budget.daily, cur, rt) : 0, pd = bd || spU / daysN, eta = "";
    if (pd > 0) {
      var w = new Date(Date.now() + left / pd * 864e5), tk = ymd(w), hh = pad(w.getHours()) + ":00";
      eta = tk === t ? "bugun ≈ " + hh + " da" : tk === addD(t, 1) ? "ertaga ≈ " + hh + " da" : "≈ " + dm(tk) + " da";
    }
    el.innerHTML = '<section class="card adbud' + (pc >= 80 ? " low" : "") + '"><div class="ch"><div><h2>To\'lov chegarasi · ' + usd0(A) + '</h2><span>' + dmy(ADSET.since) + " dan beri</span></div>" +
      '<div class="row"><button class="btn soft" type="button" data-adx="bill">Yechilishlar tarixi</button><button class="btn soft" type="button" data-adx="set">O\'zgartirish</button></div></div>' +
      '<div class="adbv"><b>' + usd(left) + "</b><span>keyingi yechilishgacha" + (rt && cur !== "UZS" ? " · ≈ " + som(Math.round(left * rt)) : "") + "</span></div>" +
      '<div class="bar" style="height:10px;border-radius:5px"><span style="width:' + pc.toFixed(1) + "%;background:" + (pc >= 80 ? "var(--warn)" : "var(--acc)") + '"></span></div>' +
      '<div class="adbm"><span>Xarajat <b>' + usd(acc) + "</b> / " + usd0(A) + "</span>" + (eta ? "<span>Kartadan " + usd0(A) + " yechiladi: <b>" + eta + "</b></span>" : "") +
      (bd ? "<span>Kunlik <b>" + usd(bd) + "</b> (" + m.budget.n + " ta faol kampaniya)</span>" : spU ? "<span>Kuniga ≈ <b>" + usd(spU / daysN) + "</b></span>" : "") +
      "<span>" + (n ? "<b>" + n + " marta</b> yechildi · " + usd(n * A) : "Hali yechilmadi") + "</span></div></section>";
  }

  /* Yechilishlar tarixi: Meta tranzaksiyalari; API bermasa — kunlik sarf va chegaradan taxminiy */
  function billOpen() {
    var d = document.createElement("div"); d.className = "dlg";
    d.innerHTML = '<div class="in adbill" role="dialog" aria-modal="true" aria-labelledby="bl-t"><h2 id="bl-t">Yechilishlar tarixi</h2><div id="blb"><p>Meta\'dan olinmoqda…</p></div>' +
      '<div class="acts"><button class="btn soft" type="button" data-x="0">Yopish</button></div></div>';
    document.body.appendChild(d);
    function close() { d.remove(); document.removeEventListener("keydown", key) }
    function key(e) { if (e.key === "Escape") close() }
    document.addEventListener("keydown", key);
    d.addEventListener("click", function (e) { if (e.target === d || e.target.closest('[data-x="0"]')) close() });
    $('[data-x="0"]', d).focus();
    adsFn({ action: "billing" }).then(function (r) {
      var b = $("#blb", d); if (!b) return;
      if (!r || !r.ok) { b.innerHTML = "<p>" + esc(r && r.error === "not_configured" ? "Meta reklama hisobi ulanmagan." : "Ma'lumot olinmadi: " + (r && r.error || "xato")) + "</p>"; return }
      var ac = r.account || {}, cur = ac.currency || "USD", rt = adRate(r), fs = ac.funding_source_details && ac.funding_source_details.display_string;
      var h = "<p>" + esc(ac.name || "Kaleet") + (fs ? " · " + esc(fs) : "") + (ac.amount_spent != null ? " · jami sarf " + usd(toU(+ac.amount_spent / (cur === "UZS" ? 1 : 100), cur, rt)) : "") + "</p>";
      if (r.tx) {
        var tx = r.tx.slice().sort(function (a, b) { return tm(b.time) - tm(a.time) });
        h += tx.length ? '<div class="adtx">' + tx.map(function (x) {
          var v = typeof x.amount === "object" && x.amount ? (x.amount.amount != null ? +x.amount.amount : (+x.amount.amount_in_hundredths || 0) / 100) : +x.amount || 0;
          var okS = /complet|paid|success/i.test(x.status || "");
          return '<div class="li"><span><b>' + dt(new Date(tm(x.time))) + "</b><small class=\"mut\" style=\"display:block;font-size:13px\">" + esc([{ threshold: "Chegaraga yetdi", monthly: "Oylik hisob", manual: "Qo'lda to'lov" }[String(x.billing_reason || "").toLowerCase()] || x.billing_reason, x.payment_option].filter(Boolean).join(" · ") || "Kartadan yechildi") +
            '</small></span><span style="text-align:right"><b>' + usd(toU(v, cur, rt)) + "</b>" + (x.status ? '<small style="display:block;font-size:12px;color:var(--' + (okS ? "ok" : "warn") + ')">' + esc(okS ? "To'landi" : x.status) + "</small>" : "") + "</span></div>";
        }).join("") + "</div>" : '<div class="empty">Hali yechilish bo\'lmagan.</div>';
      } else {
        /* taxminiy: kunlik sarf yig'indisi chegaradan o'tgan kunlar */
        h += '<div class="note" role="note">' + ic("alert", 18) + "<span>Meta tranzaksiyalar ro'yxatini bermadi" + (r.warn && r.warn[0] ? " (" + esc(r.warn[0]) + ")" : "") + ". Quyida kunlik sarf va chegara bo'yicha taxminiy hisob.</span></div>";
        if (ADBUD && ADBUD.m && ADBUD.m.ok && ADSET.threshold) {
          var A = +ADSET.threshold, sum = 0, n = 0, out = [], mc = ADBUD.m.account && ADBUD.m.account.currency || cur, mr = adRate(ADBUD.m);
          (ADBUD.m.daily || []).forEach(function (x) { sum += toU(+x.spend || 0, mc, mr); while (sum >= A * (n + 1) - 1e-9) { n++; out.push(x.date_start) } });
          h += out.length ? '<div class="adtx">' + out.reverse().map(function (s) { return '<div class="li"><span><b>' + dmy(s) + '</b><small class="mut" style="display:block;font-size:13px">Taxminan · chegaraga yetgan kun</small></span><b>' + usd0(A) + "</b></div>" }).join("") + "</div>"
            : '<div class="empty">' + dmy(ADSET.since) + " dan beri chegaraga hali yetilmagan.</div>";
        }
      }
      b.innerHTML = h;
    });
    function tm(t) { if (t == null) return 0; return typeof t === "number" || /^\d+$/.test(String(t)) ? +t * 1000 : new Date(t).getTime() || 0 }
  }

  /* Sozlamalar: to'lov chegarasi, hisob boshlangan kun, qo'lda kurs */
  function adSetOpen() {
    var s = ADSET && !ADSET._err ? ADSET : {};
    var d = document.createElement("div"); d.className = "dlg";
    d.innerHTML = '<form class="in" role="dialog" aria-modal="true" aria-labelledby="as-t" novalidate><h2 id="as-t">Reklama sozlamalari</h2>' +
      '<label class="field">To\'lov chegarasi (USD)<input name="t" type="number" inputmode="decimal" min="1" step="0.01" value="' + esc(s.threshold || "") + '" placeholder="Masalan: 25"></label>' +
      '<p style="margin-top:-8px">Ads Manager → To\'lovlar → «Порог оплаты». Sarf shu summaga yetganda Meta kartadan yechadi.</p>' +
      '<label class="field">Hisoblash boshlangan kun<input name="s" type="date" value="' + esc(s.since || ymd(new Date())) + '" max="' + ymd(new Date()) + '"></label>' +
      '<p style="margin-top:-8px">Chegara hisobi va «Maksimum» davri shu kundan boshlanadi (odatda — Kaleet reklamasi boshlangan yoki chegara oxirgi marta yechilgan kun).</p>' +
      '<label class="field">Dollar kursi (ixtiyoriy)<input name="r" type="number" inputmode="numeric" min="1000" step="1" value="' + esc(s.rate || "") + '" placeholder="Bo\'sh — bank kursi avtomatik"></label>' +
      '<div class="err" role="alert" hidden></div>' +
      '<div class="acts"><button class="btn soft" type="button" data-x="0">Bekor qilish</button><button class="btn pri" type="submit">Saqlash</button></div></form>';
    document.body.appendChild(d);
    var f = $("form", d), er = $(".err", f);
    f.t.focus();
    function close() { d.remove(); document.removeEventListener("keydown", key) }
    function key(e) { if (e.key === "Escape") close() }
    document.addEventListener("keydown", key);
    d.addEventListener("click", function (e) { if (e.target === d || e.target.closest('[data-x="0"]')) close() });
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var t = f.t.value.trim().replace(",", "."), sd = f.s.value, r = f.r.value.trim();
      if (t && !(+t > 0)) { er.hidden = false; er.textContent = "Chegarani to'g'ri kiriting."; f.t.focus(); return }
      if (r && !(+r >= 1000)) { er.hidden = false; er.textContent = "Kursni so'mda kiriting (masalan 12 800)."; f.r.focus(); return }
      var b = $('button[type=submit]', f); b.disabled = true;
      rpc("admin_ads_settings_save", { p: { threshold: t, since: sd, rate: r } }).then(function (v) {
        ADSET = v || {}; ADBUD = null; ADCACHE = {}; close(); toast("Saqlandi."); adsPage();
      }).catch(function (e2) { b.disabled = false; er.hidden = false; er.textContent = errText(e2) });
    });
  }

  /* Boshqa davr */
  function adCustomOpen() {
    var t = ymd(new Date()), r = ADR || { s: addD(t, -29), u: t };
    var d = document.createElement("div"); d.className = "dlg";
    d.innerHTML = '<form class="in" role="dialog" aria-modal="true" aria-labelledby="ac-t" novalidate><h2 id="ac-t">Boshqa davr</h2>' +
      '<div class="row" style="flex-wrap:nowrap"><label class="field" style="flex:1">Dan<input name="s" type="date" value="' + r.s + '" max="' + t + '"></label>' +
      '<label class="field" style="flex:1">Gacha<input name="u" type="date" value="' + r.u + '" max="' + t + '"></label></div>' +
      '<div class="acts"><button class="btn soft" type="button" data-x="0">Bekor qilish</button><button class="btn pri" type="submit">Ko\'rsatish</button></div></form>';
    document.body.appendChild(d);
    var f = $("form", d);
    function close() { d.remove(); document.removeEventListener("keydown", key) }
    function key(e) { if (e.key === "Escape") close() }
    document.addEventListener("keydown", key);
    d.addEventListener("click", function (e) { if (e.target === d || e.target.closest('[data-x="0"]')) close() });
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var s = f.s.value, u = f.u.value; if (!s || !u) return;
      if (s > u) { var x = s; s = u; u = x }
      ADR = { s: s, u: u }; ADP = "custom"; save("kaleet.admin.adrange", ADR); save("kaleet.admin.adper", ADP); close(); adsPage();
    });
  }
  document.addEventListener("click", function (e) {
    var p = e.target.closest("[data-adp]"), x = e.target.closest("[data-adx]");
    if (p) {
      if (p.dataset.adp === "custom") { adCustomOpen(); return }
      if (p.dataset.adp === "max" && !(ADSET && ADSET.since)) toast("«Maksimum» — Meta hisobining butun tarixi. Boshlanish kunini Sozlamalarda belgilashingiz mumkin.");
      ADP = p.dataset.adp; save("kaleet.admin.adper", ADP); adsPage(); return;
    }
    if (x) { if (x.dataset.adx === "set") adSetOpen(); else if (x.dataset.adx === "bill") billOpen() }
    var ch = e.target.closest("[data-adch]"), tx = e.target.closest("[data-tgx]"), td = e.target.closest("[data-tgdel]");
    if (ch) { if (ch.dataset.adch !== ADCH) { ADCH = ch.dataset.adch; save("kaleet.admin.adch", ADCH); adsPage() } return }
    if (tx) { var k = tx.dataset.tgx; if (k === "set") tgSetOpen(); else if (k === "camp") tgCampOpen(); else if (k === "act") tgActOpen(); else if (k === "top") tgTopOpen(); else tgAddOpen(); return }
    var tt = e.target.closest("[data-tgtd]");
    if (tt) { ask({ title: "Yozuvni o'chirish", text: "Bu to'ldirish hisobdan olib tashlanadi. Faqat xato kiritilgan bo'lsa o'chiring.", ok: "O'chirish", danger: true }).then(function (v) {
      if (v) rpc("admin_tg_topup_del", { p_id: +tt.dataset.tgtd }).then(function () { toast("O'chirildi."); tgLoad() }).catch(showErr) }); return }
    var tc = e.target.closest("[data-tgc]");
    if (tc) {
      var cd = tc.dataset, cid = +cd.id;
      if (cd.tgc === "budget") ask({ title: "Kunlik byudjetni o'zgartirish", text: "O'tgan kunlar eski byudjet bilan qoladi, bugundan yangisi hisoblanadi.", input: "Kunlik byudjet (USD)", single: true, val: cd.v, max: 10, ok: "Saqlash", required: true }).then(function (v) {
        if (!v) return; var n = +String(v).replace(",", ".");
        if (!(n > 0)) { toast("Summani to'g'ri kiriting."); return }
        rpc("admin_tg_camp_budget", { p_id: cid, p_daily: n }).then(function () { toast("Byudjet o'zgartirildi."); tgLoad() }).catch(showErr);
      });
      else if (cd.tgc === "stop") ask({ title: "Kampaniyani to'xtatish", text: cd.n + " — bugungi kun ham hisoblanadi, ertadan sarf qo'shilmaydi.", ok: "To'xtatish" }).then(function (v) {
        if (v) rpc("admin_tg_camp_stop", { p_id: cid }).then(function () { toast("To'xtatildi."); tgLoad() }).catch(showErr);
      });
      else ask({ title: "Kampaniyani o'chirish", text: cd.n + " — butun sarfi hisobdan olib tashlanadi. Faqat xato kiritilgan bo'lsa o'chiring; tugagan reklamani «To'xtatish» bilan yoping.", ok: "O'chirish", danger: true }).then(function (v) {
        if (v) rpc("admin_tg_camp_del", { p_id: cid }).then(function () { toast("O'chirildi."); tgLoad() }).catch(showErr);
      });
      return;
    }
    if (td) {
      ask({ title: "Sarfni o'chirish", text: "Bu yozuv hisobdan olib tashlanadi.", ok: "O'chirish", danger: true }).then(function (v) {
        if (v) rpc("admin_tg_spend_del", { p_id: +td.dataset.tgdel }).then(function () { toast("O'chirildi."); tgLoad() }).catch(showErr);
      });
    }
  });

  /* ---------- 5. Shikoyatlar ---------- */
  var RQ = { s: "new" };
  function reportsPage() {
    root.innerHTML = shell("reports", header("Shikoyatlar", "E'lonlar va foydalanuvchilar ustidan kelgan shikoyatlar") + '<div id="rb"><div class="loading">Yuklanmoqda…</div></div>');
    loadReports();
  }
  function loadReports() {
    return rpc("admin_reports", { p_status: RQ.s }).then(function (r) {
      if (route().name !== "reports") return;
      var c = r.counts || {}; NAVC.reports = c["new"] || 0;
      var rows = r.rows || [];
      $("#rb").innerHTML = '<section class="stat4" aria-label="Ko\'rsatkichlar" style="margin-bottom:20px">' +
        "<div><span>Yangi</span><b style=\"color:var(--warn)\">" + num(c["new"] || 0) + "</b></div><div><span>Ko'rib chiqilmoqda</span><b>" + num(c.in_progress || 0) +
        "</b></div><div><span>Hal qilingan</span><b style=\"color:var(--ok)\">" + num(c.resolved || 0) + "</b></div><div><span>O'rtacha javob vaqti</span><b>" +
        (r.avg_hours != null ? esc(String(r.avg_hours).replace(".", ",")) + " soat" : "—") + "</b></div></section>" +
        '<div class="chips" role="group" aria-label="Holat" style="margin-bottom:20px">' + [["new", "Yangi"], ["in_progress", "Ko'rib chiqilmoqda"], ["resolved", "Hal qilingan"], ["dismissed", "Asossiz"], ["all", "Hammasi"]].map(function (x) {
          return '<button type="button" class="chip' + (RQ.s === x[0] ? " on" : "") + '" data-rs="' + x[0] + '" aria-pressed="' + (RQ.s === x[0]) + '">' + x[1] + "</button>";
        }).join("") + "</div>" +
        '<section class="card flush">' + (rows.length ? '<div class="tw"><table><thead><tr><th>Sabab</th><th>Kimga / nimaga</th><th>Yuborgan</th><th>Vaqt</th><th>Holat</th><th><span class="sr">Amal</span></th></tr></thead><tbody>' +
          rows.map(function (x) {
            var tgt = x.listing_id ? '<span class="b mut" style="height:22px;font-size:12px">E\'lon № ' + x.listing_id + '</span><a class="link" href="#/listings?s=all&q=' + x.listing_id + '">' + esc(x.listing_title || "O'chirilgan") + "</a>"
              : '<span class="b mut" style="height:22px;font-size:12px">Foydalanuvchi</span><a class="link" href="#/user/' + esc(x.target_user_id) + '">' + esc(x.target_name || "—") + "</a>";
            var acts = x.status === "new" ? '<button class="btn soft" type="button" data-rep="in_progress" data-id="' + x.id + '">Ko\'rib chiqish</button>' : "";
            if (x.status === "new" || x.status === "in_progress") acts += '<button class="btn pri" type="button" data-rep="resolved" data-id="' + x.id + '">Hal qilindi</button><button class="btn soft" type="button" data-rep="dismissed" data-id="' + x.id + '">Asossiz</button>';
            var bu = x.target_user_id || x.listing_owner;
            if (bu) acts += '<button class="btn bad" type="button" data-act="block" data-uid="' + esc(bu) + '" data-v="1">' + ic("ban", 18) + (x.listing_id ? "Egasini bloklash" : "Bloklash") + "</button>";
            var shots = (x.images || []).filter(function (u) { return /^https:\/\//.test(String(u)); });
            return "<tr><td><b>" + esc(x.reason) + "</b>" + (x.note ? '<small class="mut" style="display:block;font-size:13px">' + esc(x.note) + "</small>" : "") +
              (shots.length ? '<span style="display:flex;gap:6px;margin-top:8px">' + shots.map(function (u, i) {
                return '<a href="' + esc(u) + '" target="_blank" rel="noopener" title="Skrinshot ' + (i + 1) + '"><img src="' + esc(u) + '" alt="Skrinshot ' + (i + 1) + '" loading="lazy" style="display:block;width:48px;height:48px;object-fit:cover;border-radius:10px;background:var(--page)"></a>';
              }).join("") + "</span>" : "") +
              '</td><td><span style="display:flex;flex-direction:column;gap:4px;align-items:flex-start">' + tgt + "</span></td><td>" +
              (x.reporter_id ? '<a class="u sm" href="#/user/' + esc(x.reporter_id) + '">' + av("ua", x.reporter_id, x.reporter_name) + "<span>" + esc(x.reporter_name || "—") + "</span></a>" : "—") +
              '</td><td class="nw mut">' + ago(x.created_at) + "</td><td>" + badge(RST, x.status) + '</td><td><div class="row" style="justify-content:flex-end;flex-wrap:nowrap">' + acts + "</div></td></tr>";
          }).join("") + "</tbody></table></div>"
          : '<div class="empty">' + (RQ.s === "new" ? "Yangi shikoyat yo'q" : "Shikoyat topilmadi") + "<br><small>Ilovadan yuborilgan shikoyatlar (sabab, izoh, skrinshot) shu yerda paydo bo'ladi.</small></div>") + "</section>";
    }).catch(showErr);
  }

  /* ---------- Roadmap (faqat dasturchi) ---------- */
  var RM = null, RMT = load("kaleet.admin.rmtab") || "plan", RMA = "";
  var RM_ST = { done: "Bajarildi", doing: "Jarayonda", plan: "Rejada", idea: "G'oya" };
  var RM_AR = { app: "📱 Ilova", admin: "🛠 Admin", site: "🌐 Sayt", server: "🗄 Server", biz: "💰 Biznes" };
  var RM_PH = { launch: "Ishga tushirish va do'konlar", p0: "0-bosqich · Tezlik va to'lov", p1: "1-bosqich · Reels va Instagram interfeysi",
    p2: "2-bosqich · Biznes akkaunt va Mehmonxonalar", p3: "3-bosqich · Kaleet Ads", p4: "4-bosqich · Chat va bron" };
  var RM_MON = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentyabr", "oktyabr", "noyabr", "dekabr"];
  function rmDate(d) { if (!d) return ""; var x = d.split("-"); return +x[2] + "-" + RM_MON[+x[1] - 1] }
  function roadmapPage() {
    if (!ME || ME.role !== "developer") { location.hash = "#/"; return }
    root.innerHTML = shell("roadmap", header("Roadmap", "Bajarilgan va rejalashtirilgan ishlar",
      '<button class="btn pri" type="button" data-act="rmadd">' + ic("plus", 18) + "Qo'shish</button>") + '<div id="rmb"><div class="loading">Yuklanmoqda…</div></div>');
    rpc("admin_roadmap").then(function (rows) {
      if (route().name !== "roadmap") return;
      RM = rows || []; rmDraw();
    }).catch(function (e) {
      if (/admin_roadmap/.test(errText(e) + (e.message || "")) || e.code === "PGRST202") {
        $("#rmb").innerHTML = '<div class="card"><div class="note" role="note">' + ic("alert", 18) + "<span>Roadmap hali bazaga yozilmagan. Bir necha daqiqadan keyin sahifani yangilang.</span></div></div>";
        return;
      }
      showErr(e);
    });
  }
  function rmItem(r) {
    var meta = '<span class="b mut">' + (RM_AR[r.area] || r.area) + "</span>" +
      (r.status === "doing" ? '<span class="b acc">Jarayonda</span>' : "") +
      (r.due && r.status !== "done" ? '<span class="b mut">⏱ ' + esc(r.due) + "</span>" : "") +
      (r.depends && r.status !== "done" ? '<span class="b mut">↳ ' + esc(r.depends) + "</span>" : "") +
      (r.need && r.status !== "done" ? '<span class="b warn">Sizdan: ' + esc(r.need) + "</span>" : "") +
      (r.status === "done" && r.done_on ? '<span class="b ok">' + ic("check", 14) + rmDate(r.done_on) + "</span>" : "");
    return '<button type="button" class="rmi st-' + r.status + '" data-rm-id="' + r.id + '"><span class="mk" aria-hidden="true">' + (r.status === "done" ? ic("check", 14) : "") + "</span>" +
      '<span class="tx"><b>' + esc(r.title) + "</b>" + (r.body ? "<small>" + esc(r.body) + "</small>" : "") + '<span class="mt">' + meta + "</span></span>" +
      '<span class="ed" aria-hidden="true">' + ic("edit", 18) + "</span></button>";
  }
  function rmDraw() {
    var el = $("#rmb"); if (!el || !RM) return;
    var c = { done: 0, doing: 0, plan: 0, idea: 0 };
    RM.forEach(function (r) { c[r.status]++ });
    var open = RM.filter(function (r) { return r.status === "doing" || r.status === "plan" });
    var next = RM.filter(function (r) { return r.status === "doing" })[0] || open[0];
    var needs = open.filter(function (r) { return r.need });
    var tot = c.done + c.doing + c.plan;
    var top = '<div class="rmtop"><section class="card"><div class="ch"><h2>Umumiy holat</h2><span>' + pct(c.done, tot) + "% bajarildi</span></div>" +
      '<div class="bar"><span style="width:' + pct(c.done, tot) + '%"></span></div>' +
      '<div class="rmk"><div><b>' + c.done + "</b><span>Bajarildi</span></div><div><b>" + c.doing + "</b><span>Jarayonda</span></div><div><b>" + c.plan +
      "</b><span>Rejada</span></div><div><b>" + c.idea + "</b><span>G'oyalar</span></div></div>" +
      (next ? '<div class="note" role="note">' + ic("right", 18) + "<span>Keyingi qadam: <b>" + esc(next.title) + "</b>" + (next.phase ? " · " + esc(RM_PH[next.phase] || "") : "") + "</span></div>" : "") +
      "</section>" +
      '<section class="card"><div class="ch"><h2>Sizdan kutilayotganlar</h2><span>' + needs.length + "</span></div>" +
      (needs.length ? '<ul class="rmn">' + needs.map(function (r) { return '<li><button type="button" data-rm-id="' + r.id + '"><b>' + esc(r.need) + "</b><small>" + esc(r.title) + "</small></button></li>" }).join("") + "</ul>"
        : '<div class="empty">Hozircha sizdan hech narsa kutilmayapti.</div>') + "</section></div>";
    var tabs = '<div class="tabs" role="tablist">' + [["plan", "Reja", c.plan + c.doing], ["done", "Bajarildi", c.done], ["idea", "G'oyalar", c.idea]].map(function (t) {
      return '<button class="tab' + (RMT === t[0] ? " on" : "") + '" type="button" role="tab" aria-selected="' + (RMT === t[0]) + '" data-rmt="' + t[0] + '">' + t[1] + ' <span class="b mut">' + t[2] + "</span></button>";
    }).join("") + "</div>";
    var chips = '<div class="chips">' + [["", "Hammasi"]].concat(Object.keys(RM_AR).map(function (k) { return [k, RM_AR[k]] })).map(function (a) {
      return '<button class="chip' + (RMA === a[0] ? " on" : "") + '" type="button" data-rma="' + a[0] + '">' + a[1] + "</button>";
    }).join("") + "</div>";
    var list = RM.filter(function (r) { return (RMT === "plan" ? (r.status === "plan" || r.status === "doing") : r.status === RMT) && (!RMA || r.area === RMA) });
    var groups = [], gi = {};
    function put(k, label, r) { if (!gi[k]) { gi[k] = { label: label, items: [] }; groups.push(gi[k]) } gi[k].items.push(r) }
    if (RMT === "plan") {
      ["launch", "p0", "p1", "p2", "p3", "p4", ""].forEach(function (ph) {
        list.filter(function (r) { return (r.phase || "") === ph }).forEach(function (r) { put(ph || "x", RM_PH[ph] || "Bosqichsiz", r) });
      });
    } else if (RMT === "done") {
      list.slice().sort(function (a, b) { return (b.done_on || "").localeCompare(a.done_on || "") || b.sort - a.sort }).forEach(function (r) {
        var d = (r.done_on || "").split("-"); put(d[0] + d[1], d[1] ? (RM_MON[+d[1] - 1].replace(/^./, function (x) { return x.toUpperCase() }) + " " + d[0]) : "Sanasiz", r);
      });
    } else list.forEach(function (r) { put("i", "", r) });
    var body = groups.length ? groups.map(function (g) {
      return '<section class="card flush rmg">' + (g.label ? '<div class="rmh"><h2>' + esc(g.label) + "</h2><span>" + g.items.length + "</span></div>" : "") +
        g.items.map(rmItem).join("") + "</section>";
    }).join("") : '<div class="card empty">Bu bo\'limda hozircha hech narsa yo\'q.</div>';
    el.innerHTML = top + tabs + chips + '<div class="rml">' + body + "</div>";
  }
  function rmEdit(r) {
    r = r || { status: RMT === "idea" ? "idea" : "plan", area: RMA || "app", phase: "" };
    var d = document.createElement("div"); d.className = "dlg";
    function opts(o, v, empty) { return (empty ? '<option value="">' + empty + "</option>" : "") + Object.keys(o).map(function (k) { return '<option value="' + k + '"' + (k === (v || "") ? " selected" : "") + ">" + esc(o[k]) + "</option>" }).join("") }
    d.innerHTML = '<form class="in rmf" role="dialog" aria-modal="true" aria-labelledby="rmf-t"><h2 id="rmf-t">' + (r.id ? "Tahrirlash" : "Yangi ish") + "</h2>" +
      '<label class="field">Nomi<input name="title" maxlength="200" required value="' + esc(r.title || "") + '"></label>' +
      '<label class="field">Tavsif<textarea name="body" maxlength="2000">' + esc(r.body || "") + "</textarea></label>" +
      '<div class="rm2"><label class="field">Holat<select name="status">' + opts(RM_ST, r.status) + '</select></label>' +
      '<label class="field">Yo\'nalish<select name="area">' + opts(RM_AR, r.area) + "</select></label></div>" +
      '<label class="field">Bosqich<select name="phase">' + opts(RM_PH, r.phase, "Bosqichsiz") + "</select></label>" +
      '<div class="rm2"><label class="field">Muddat<input name="due" maxlength="60" placeholder="1–2 hafta" value="' + esc(r.due || "") + '"></label>' +
      '<label class="field">Bog\'liq<input name="depends" maxlength="300" placeholder="Click va Payme" value="' + esc(r.depends || "") + '"></label></div>' +
      '<label class="field">Sizdan kerak<input name="need" maxlength="300" placeholder="Masalan: SQL ishga tushirish" value="' + esc(r.need || "") + '"></label>' +
      '<div class="acts">' + (r.id ? '<button class="btn bad" type="button" data-x="del" style="margin-right:auto">' + ic("trash", 18) + "O'chirish</button>" : "") +
      '<button class="btn soft" type="button" data-x="0">Bekor qilish</button><button class="btn pri" type="submit">Saqlash</button></div></form>';
    document.body.appendChild(d);
    var f = $("form", d); f.title.focus();
    function close() { d.remove(); document.removeEventListener("keydown", key) }
    function key(e) { if (e.key === "Escape") close() }
    document.addEventListener("keydown", key);
    d.addEventListener("click", function (e) {
      if (e.target === d) return close();
      var x = e.target.closest("[data-x]"); if (!x) return;
      if (x.dataset.x === "0") return close();
      if (x.dataset.x === "del") {
        close();
        ask({ title: "O'chirilsinmi?", text: r.title, ok: "O'chirish", danger: true }).then(function (v) {
          if (v) rpc("admin_roadmap_delete", { p_id: r.id }).then(function () { toast("O'chirildi."); roadmapPage() }).catch(showErr);
        });
      }
    });
    f.addEventListener("submit", function (e) {
      e.preventDefault(); if (!f.title.value.trim()) { f.title.focus(); return }
      var p = { title: f.title.value, body: f.body.value, status: f.status.value, area: f.area.value, phase: f.phase.value, due: f.due.value, depends: f.depends.value, need: f.need.value };
      if (r.id) { p.id = r.id; p.sort = r.sort; if (r.status === "done" && p.status === "done") p.done_on = r.done_on }
      var b = $('[type="submit"]', f); b.disabled = true;
      rpc("admin_roadmap_save", { p: p }).then(function () { close(); toast("Saqlandi."); if (p.status !== RMT && !(RMT === "plan" && p.status === "doing")) { RMT = p.status === "doing" ? "plan" : p.status; save("kaleet.admin.rmtab", RMT) } roadmapPage() })
        .catch(function (er) { b.disabled = false; showErr(er) });
    });
  }

  /* ---------- 6. Adminlar ---------- */
  var PERMS = [["Statistikani ko'rish", 1], ["E'lonlarni tasdiqlash va rad etish", 1], ["Shikoyatlarni ko'rib chiqish", 1], ["Foydalanuvchini ogohlantirish va bloklash", 1],
    ["Moderator izohi qoldirish", 1], ["Adminlar va rollarni boshqarish", 0]];
  function adminsPage() {
    if (!ME || ME.role !== "developer") { location.hash = "#/"; return }
    root.innerHTML = shell("admins", header("Adminlar va rollar", "Bu bo'lim faqat dasturchiga ko'rinadi") + '<div id="ab"><div class="loading">Yuklanmoqda…</div></div>');
    rpc("admin_admins").then(function (rows) {
      if (route().name !== "admins") return;
      $("#ab").innerHTML = '<div class="split"><section class="card flush"><div style="padding:18px 20px 8px"><h2 style="font-size:18px">Panelga kira oladiganlar</h2></div><div class="tw"><table style="min-width:620px"><thead><tr><th>Admin / login</th><th>Rol</th><th>Qo\'shilgan</th><th>Oxirgi kirish</th><th><span class="sr">Amal</span></th></tr></thead><tbody>' +
        rows.map(function (a) {
          return '<tr><td><span class="u">' + av("ua", a.user_id, a.display_name || a.login) + "<span><b>" + esc(a.display_name || a.login) + (a.me ? " (siz)" : "") + "</b><small>" + esc(a.login) +
            "</small></span>" + '<button class="ib ghost renb" type="button" title="Ismni o\'zgartirish" aria-label="Ismni o\'zgartirish" data-ren="' + esc(a.login) + '" data-rl="' + esc(a.role) + '" data-nm="' + esc(a.display_name || "") + '">' + ic("edit", 18) + "</button>" + "</span></td><td>" + (a.role === "developer" ? '<span class="b acc">Dasturchi</span>' : '<span class="b mut">Moderator</span>') + '</td><td class="nw mut">' + dOnly(a.created_at) +
            '</td><td class="nw mut">' + ago(a.last_sign_in_at) + '</td><td style="text-align:right">' + (a.me ? "" : '<button class="btn soft" type="button" style="color:var(--bad)" data-rm="' + esc(a.user_id) + '" data-n="' + esc(a.login) + '">Olib tashlash</button>') + "</td></tr>";
        }).join("") + "</tbody></table></div></section>" +
        '<section class="card"><h2>Yangi admin qo\'shish</h2><form id="af" style="display:flex;flex-direction:column;gap:14px">' +
        '<label class="field">Ism<input name="n" type="text" maxlength="60" placeholder="Masalan: Moderator 1"></label>' +
        '<label class="field">Login<input name="l" type="text" maxlength="40" autocapitalize="none" spellcheck="false" required placeholder="moderator1"></label>' +
        '<label class="field">Rol<select name="r"><option value="moderator">Moderator</option><option value="developer">Dasturchi</option></select></label>' +
        '<button class="btn pri" type="submit">' + ic("plus", 18) + "Qo'shish</button></form>" +
        '<div class="note" role="note">' + ic("shield", 18) + "<span>Avval Supabase → Authentication → Users → Add user orqali <b>login@" + CFG.loginDomain +
        "</b> email va parol bilan foydalanuvchi yarating (Auto Confirm belgilangan). So'ng shu yerda unga rol bering.</span></div></section></div>" +
        '<section class="card flush" style="margin-top:20px"><div style="padding:18px 20px 8px"><h2 style="font-size:18px">Huquqlar</h2></div><div class="tw"><table style="min-width:520px"><thead><tr><th>Huquq</th><th style="text-align:center">Dasturchi</th><th style="text-align:center">Moderator</th></tr></thead><tbody>' +
        PERMS.map(function (p) {
          return '<tr><td style="font-weight:500">' + p[0] + '</td><td style="text-align:center;color:var(--ok)">✓</td><td style="text-align:center;' + (p[1] ? "color:var(--ok)" : "color:var(--tx2)") + '">' + (p[1] ? "✓" : "—") + "</td></tr>";
        }).join("") + "</tbody></table></div></section>";
      $("#af").addEventListener("submit", function (e) {
        e.preventDefault(); var f = this, l = f.l.value.trim(); if (!l) { f.l.focus(); return }
        rpc("admin_set_role", { p_login: l, p_role: f.r.value, p_name: f.n.value.trim() }).then(function () { toast("Rol berildi."); adminsPage() }).catch(showErr);
      });
    }).catch(showErr);
  }

  /* ---------- umumiy hodisalar ---------- */
  function showErr(e) {
    if (!S) return;
    var m = errText(e); toast(m);
    var l = $(".loading"); if (l) l.textContent = m;
  }
  document.addEventListener("click", function (e) {
    var big = e.target.closest("[data-big]");
    if (big) { window.open(big.dataset.big, "_blank", "noopener"); return }
    var rmx = e.target.closest("[data-rm-id],[data-rmt],[data-rma]");
    if (rmx) {
      if (rmx.dataset.rmt) { RMT = rmx.dataset.rmt; save("kaleet.admin.rmtab", RMT); rmDraw() }
      else if (rmx.dataset.rma != null) { RMA = rmx.dataset.rma; rmDraw() }
      else { var id = +rmx.dataset.rmId; rmEdit((RM || []).filter(function (r) { return r.id === id })[0]) }
      return;
    }
    if (e.target.closest('[data-act="rmadd"]')) { rmEdit(null); return }
    var ren = e.target.closest("[data-ren]");
    if (ren) {
      var rd = ren.dataset;
      ask({ title: "Ismni o'zgartirish", text: "Login: " + rd.ren, input: "Ism", single: true, val: rd.nm, max: 60, ph: "Masalan: Abdulaziz", required: true, ok: "Saqlash" }).then(function (v) {
        if (!v) return;
        rpc("admin_set_role", { p_login: rd.ren, p_role: rd.rl, p_name: v }).then(function () {
          toast("Ism saqlandi.");
          if (ME && ME.login && ME.login.toLowerCase() === rd.ren.toLowerCase()) ME.name = v;
          adminsPage();
        }).catch(showErr);
      });
      return;
    }
    var t = e.target.closest("[data-act],[data-actp],[data-actt],[data-uf],[data-pg],[data-ls],[data-mod],[data-rs],[data-rep],[data-rm],[data-rev],[data-del],[data-rper],[data-open],[data-dwx],[data-promo],[data-dmore],[data-role],[data-rxok],[data-ai]"); if (!t) return;
    var d = t.dataset, uid = d.uid || root.dataset.user;
    if (d.act === "theme") { save(TK, theme() === "dark" ? "light" : "dark"); applyTheme(); $$('[data-act="theme"]').forEach(function (b) { b.innerHTML = ic(theme() === "dark" ? "sun" : "moon") }); return }
    if (d.act === "pw") { var i = t.previousElementSibling; i.type = i.type === "password" ? "text" : "password"; t.setAttribute("aria-label", i.type === "password" ? "Parolni ko'rsatish" : "Parolni yashirish"); return }
    if (d.act === "logout") { signOut(false); return }
    if (d.act === "reload") { reloadPage(t); return }
    if (d.actp) { ACTP = +d.actp; actLoad(); return }
    if (d.actt) { ACTT = d.actt; actDraw(); return }
    if (d.uf) { UQ.f = d.uf; UQ.page = 0; loadUsers(); return }
    if (d.rxok) { t.disabled = true; rpc("admin_rx_verify", { p_user: d.rxok, p_on: true }).then(function () { toast("✓ belgisi berildi"); rxReqLoad() }).catch(function (e) { t.disabled = false; showErr(e) }); return }
    if (d.pg) { var p = d.pg.split(":"); if (p[0] === "u") { UQ.page = Math.max(0, UQ.page + +p[1]); loadUsers() } else { LQ.page = Math.max(0, LQ.page + +p[1]); loadListings() } window.scrollTo(0, 0); return }
    if (d.ls) { LQ.s = d.ls; LQ.page = 0; loadListings(); return }
    if (d.ai === "cfg") { aiCfgOpen(); return }
    if (d.ai === "re") { t.disabled = true; rpc("admin_ai_recheck", { p_id: +d.id }).then(function () { toast("Qayta tekshiruvga yuborildi."); var bx = t.closest(".dai"); if (bx) bx.remove(); setTimeout(function () { if (DW && DW.id == d.id) aiBox(d.id, "pending") }, 8000) }).catch(function (e) { t.disabled = false; showErr(e) }); return }
    if (d.rs) { RQ.s = d.rs; loadReports(); return }
    if (d.rev) { rpc("admin_listing_reviewed", { p_id: +d.rev }).then(function () { toast("Belgilandi: ko'rib chiqildi."); closeListing(); loadListings() }).catch(showErr); return }
    if (d.del) {
      var own = d.own !== "0";
      ask({ title: "E'lonni o'chirish", text: "E'lon butunlay o'chiriladi. " + (own ? "Egasiga sabab bilan xabar boradi." : "E'lonning egasi yo'q — xabar hech kimga bormaydi.") + (d.paid === "1" ? " Bu pullik e'lon — to'langan summa qaytarilmaydi." : ""),
            input: own ? "Sabab (egasiga ko'rinadi)" : "Sabab (faqat admin tarixida)", ph: "Masalan: soxta rasmlar, noto'g'ri narx, takroriy e'lon", required: true, ok: "O'chirish", danger: true }).then(function (v) {
        if (v) rpc("admin_delete_listing", { p_id: +d.del, p_reason: v }).then(function (r) {
          /* e'lon rasmlari va kichik nusxalari Storage'dan ham o'chiriladi (supabase/app_update_17.sql) */
          var ps = r && Array.isArray(r.paths) ? r.paths : [];
          var rm = ps.length ? token().then(function (tk) { return req("/storage/v1/object/listing-photos", { method: "DELETE", token: tk, body: { prefixes: ps } }) }).catch(function () {}) : Promise.resolve();
          return rm.then(function () { toast(own ? "E'lon o'chirildi, egasiga xabar yuborildi." : "E'lon o'chirildi."); closeListing(); loadListings() });
        }).catch(showErr);
      });
      return;
    }
    if (d.rper) { REVP = +d.rper; revenuePage(); return }
    if (d.act === "pgrant") { grantDlg(uid); return }
    if (d.act === "udisc") { udiscDlg(uid, ($(".prof h1") || {}).textContent); return }
    if (d.act === "more") { moreSheet(); return }
    if (d.role != null) { roleDlg(d.ruid || uid, d.role); return }
    if (d.dwx) { closeListing(); return }
    if (d.dmore && DW) { DW.el.classList.toggle("more"); var da = $(".dside .dacts", DW.el); if (da && DW.el.classList.contains("more")) da.scrollIntoView({ behavior: "smooth", block: "center" }); return }
    if (d.open) { openListing(d.open); return }
    if (d.promo) { var lid = +d.l; rpc("admin_user_billing", { p_user: d.promo }).then(function (b) { UBILL = b; grantDlg(d.promo, lid) }).catch(function () { UBILL = { listings: [{ id: lid, title: (LROWS[lid] || {}).title || "№ " + lid, status: "active" }] }; grantDlg(d.promo, lid) }); return }
    if (d.act === "grant") {
      ask({ title: "Hamyonga qo'shish", text: "Summa foydalanuvchi hamyoniga qo'shiladi (manfiy son — yechiladi).", input: "Summa, so'm", ph: "Masalan: 50000", required: true, ok: "Qo'shish" }).then(function (v) {
        var n = Math.round(Number(String(v || "").replace(/[^0-9-]/g, ""))); if (!v) return; if (!n) { toast("Summani raqam bilan kiriting."); return }
        rpc("admin_wallet_grant", { p_user: uid, p_amount: n, p_note: "Kaleet bonusi" }).then(function (r) { toast("Hamyon: " + som(r.balance)) }).catch(showErr);
      });
      return;
    }
    if (d.mod) {
      var st = d.mod, id = +d.id;
      var o = st === "rejected" ? { title: "E'lonni rad etish", text: "E'lon ilovada boshqalarga ko'rinmay qoladi. Egasi uni o'zi qayta faollashtira olmaydi.", input: "Sabab (egasiga va adminlarga ko'rinadi)", ph: "Masalan: rasmlar boshqa obyektga tegishli", required: true, ok: "Rad etish", danger: true }
        : st === "archived" ? { title: "E'lonni arxivlash", text: "E'lon ilovada ko'rinmay qoladi. Egasi uni qayta faollashtirishi mumkin.", ok: "Arxivlash" }
        : { title: "E'lonni faollashtirish", text: "E'lon ilovada hammaga ko'rinadi.", ok: "Faollashtirish" };
      ask(o).then(function (v) {
        if (v == null) return;
        rpc("admin_set_listing_status", { p_id: id, p_status: st, p_note: typeof v === "string" ? v : "" })
          .then(function () { toast(st === "rejected" ? "E'lon rad etildi." : st === "archived" ? "E'lon arxivlandi." : "E'lon faollashtirildi."); closeListing(); loadListings() }).catch(showErr);
      });
      return;
    }
    if (d.rep) { rpc("admin_set_report_status", { p_id: +d.id, p_status: d.rep }).then(function () { toast("Shikoyat holati yangilandi."); loadReports() }).catch(showErr); return }
    if (d.rm) {
      ask({ title: "Adminni olib tashlash", text: d.n + " endi panelga kira olmaydi.", ok: "Olib tashlash", danger: true }).then(function (v) {
        if (v) rpc("admin_remove_role", { p_user: d.rm }).then(function () { toast("Olib tashlandi."); adminsPage() }).catch(showErr);
      });
      return;
    }
    if (d.act === "purge") {
      ask({ title: "Foydalanuvchini butunlay o'chirish", text: "Hisob, profil, barcha e'lonlar va rasmlar, hamyon, tariflar va bildirishnomalar butunlay o'chiriladi. Bu amalni qaytarib bo'lmaydi. U qayta kirsa, yangi foydalanuvchi sifatida noldan boshlaydi.",
            word: "TASDIQLAYMAN", ok: "Butunlay o'chirish", danger: true }).then(function (v) {
        if (!v) return;
        t.disabled = true; toast("O'chirilmoqda…");
        purgeFiles(uid).then(function () { return rpc("admin_delete_user", { p_id: uid }) }).then(function () {
          toast("Foydalanuvchi butunlay o'chirildi."); location.hash = "#/users";
        }).catch(function (e) { t.disabled = false; showErr(e) });
      });
      return;
    }
    if (d.act === "block") {
      var on = d.v === "1";
      ask(on ? { title: "Foydalanuvchini bloklash", text: "U darhol hisobidan chiqariladi va qayta kira olmaydi. E'lonlari o'chirilmaydi.", input: "Sabab", required: true, ok: "Bloklash", danger: true }
             : { title: "Blokdan chiqarish", text: "Foydalanuvchi yana ilovaga kira oladi.", ok: "Blokdan chiqarish" }).then(function (v) {
        if (v == null) return;
        rpc("admin_block_user", { p_id: uid, p_block: on, p_reason: typeof v === "string" ? v : "" }).then(function () {
          toast(on ? "Bloklandi." : "Blokdan chiqarildi.");
          var rn = route().name; if (rn === "users") loadUsers(); else if (rn === "reports") loadReports(); else userPage(uid);
        }).catch(showErr);
      });
      return;
    }
    if (d.act === "warn") {
      ask({ title: "Ogohlantirish berish", text: "Ogohlantirish profil tarixida saqlanadi.", input: "Sabab", required: true, ok: "Saqlash" }).then(function (v) {
        if (v) rpc("admin_warn_user", { p_id: uid, p_reason: v }).then(function () { toast("Ogohlantirish saqlandi."); userPage(uid) }).catch(showErr);
      });
    }
  });

  /* ---------- Yangilash tugmasi: joriy bo'limni filtr, qidiruv va sahifani saqlagan holda qayta yuklaydi ---------- */
  function reloadPage(btn) {
    if (btn.classList.contains("spin")) return;
    PHOTO = {}; PHOTO_OFF = false;                 /* yangi qo'yilgan profil rasmlari ham ko'rinsin */
    btn.classList.add("spin"); btn.setAttribute("aria-busy", "true");
    var r = route(), p;
    if (r.name === "users") p = loadUsers();
    else if (r.name === "listings") p = loadListings();
    else if (r.name === "reports") p = loadReports();
    else if (r.name === "reels") p = loadReels();
    else if (r.name === "ads") { adsPage(true); return }
    else if (r.name === "user") { userPage(r.id); return }
    else { render(); return }                       /* statistika, daromad, adminlar — sahifa to'liq qayta chiziladi */
    Promise.resolve(p).then(function () {
      btn.classList.remove("spin"); btn.removeAttribute("aria-busy");
    });
  }

  /* ---------- E'lon qo'shish (Kaleet Group nomidan) ----------
     Telegram kanalidagi e'lon matni → maydonlar; rasmlar ilovadagidek logo + kichik nusxa bilan yuklanadi;
     e'lon supabase/app_update_21.sql dagi admin_post_listing orqali darhol faol bo'ladi (30 kundan keyin arxivga). */
  var NREG = [["Toshkent shahri","г. Ташкент",["Bektemir","Chilonzor","Mirobod","Mirzo Ulug'bek","Olmazor","Sergeli","Shayxontohur","Uchtepa","Yakkasaroy","Yangihayot","Yashnobod","Yunusobod"]],["Toshkent viloyati","Ташкентская обл.",["Nurafshon shahri","Olmaliq shahri","Angren shahri","Bekobod shahri","Ohangaron shahri","Chirchiq shahri","Yangiyo'l shahri","Bekobod tumani","Bo'ka tumani","Bo'stonliq tumani","Chinoz tumani","Qibray tumani","Ohangaron tumani","Oqqo'rg'on tumani","Parkent tumani","Piskent tumani","Quyi Chirchiq tumani","O'rta Chirchiq tumani","Yangiyo'l tumani","Yuqori Chirchiq tumani","Zangiota tumani","Toshkent tumani"]],["Andijon viloyati","Андижанская обл.",["Andijon shahri","Xonobod shahri","Andijon tumani","Asaka tumani","Baliqchi tumani","Bo'ston tumani","Buloqboshi tumani","Izboskan tumani","Jalaquduq tumani","Xo'jaobod tumani","Qo'rg'ontepa tumani","Marhamat tumani","Oltinko'l tumani","Paxtaobod tumani","Shahrixon tumani","Ulug'nor tumani"]],["Buxoro viloyati","Бухарская обл.",["Buxoro shahri","Kogon shahri","Olot tumani","Buxoro tumani","G'ijduvon tumani","Jondor tumani","Kogon tumani","Qorako'l tumani","Qorovulbozor tumani","Peshku tumani","Romitan tumani","Shofirkon tumani","Vobkent tumani"]],["Farg'ona viloyati","Ферганская обл.",["Farg'ona shahri","Marg'ilon shahri","Qo'qon shahri","Quvasoy shahri","Oltiariq tumani","Bag'dod tumani","Beshariq tumani","Buvayda tumani","Dang'ara tumani","Farg'ona tumani","Furqat tumani","Qo'shtepa tumani","Quva tumani","Rishton tumani","So'x tumani","Toshloq tumani","Uchko'prik tumani","O'zbekiston tumani","Yozyovon tumani"]],["Jizzax viloyati","Джизакская обл.",["Jizzax shahri","Arnasoy tumani","Baxmal tumani","Do'stlik tumani","Forish tumani","G'allaorol tumani","Sharof Rashidov tumani","Mirzacho'l tumani","Paxtakor tumani","Yangiobod tumani","Zomin tumani","Zafarobod tumani","Zarbdor tumani"]],["Xorazm viloyati","Хорезмская обл.",["Urganch shahri","Xiva shahri","Bog'ot tumani","Gurlan tumani","Xonqa tumani","Hazorasp tumani","Xiva tumani","Qo'shko'pir tumani","Shovot tumani","Urganch tumani","Yangiariq tumani","Yangibozor tumani","Tuproqqal'a tumani"]],["Namangan viloyati","Наманганская обл.",["Namangan shahri","Chortoq tumani","Chust tumani","Kosonsoy tumani","Mingbuloq tumani","Namangan tumani","Norin tumani","Pop tumani","To'raqo'rg'on tumani","Uchqo'rg'on tumani","Uychi tumani","Yangiqo'rg'on tumani","Davlatobod tumani"]],["Navoiy viloyati","Навоийская обл.",["Navoiy shahri","Zarafshon shahri","G'ozg'on shahri","Karmana tumani","Konimex tumani","Navbahor tumani","Nurota tumani","Qiziltepa tumani","Tomdi tumani","Uchquduq tumani","Xatirchi tumani"]],["Qashqadaryo viloyati","Кашкадарьинская обл.",["Qarshi shahri","Shahrisabz shahri","Chiroqchi tumani","Dehqonobod tumani","G'uzor tumani","Qamashi tumani","Qarshi tumani","Kasbi tumani","Kitob tumani","Koson tumani","Mirishkor tumani","Muborak tumani","Nishon tumani","Shahrisabz tumani","Yakkabog' tumani","Ko'kdala tumani"]],["Qoraqalpog'iston Respublikasi","Республика Каракалпакстан",["Nukus shahri","Amudaryo tumani","Beruniy tumani","Bo'zatov tumani","Chimboy tumani","Ellikqal'a tumani","Kegeyli tumani","Mo'ynoq tumani","Nukus tumani","Qanliko'l tumani","Qo'ng'irot tumani","Qorao'zak tumani","Shumanay tumani","Taxtako'pir tumani","To'rtko'l tumani","Xo'jayli tumani","Taxiatosh tumani"]],["Samarqand viloyati","Самаркандская обл.",["Samarqand shahri","Kattaqo'rg'on shahri","Bulung'ur tumani","Ishtixon tumani","Jomboy tumani","Kattaqo'rg'on tumani","Narpay tumani","Nurobod tumani","Oqdaryo tumani","Pastdarg'om tumani","Paxtachi tumani","Payariq tumani","Qo'shrabot tumani","Samarqand tumani","Toyloq tumani","Urgut tumani"]],["Sirdaryo viloyati","Сырдарьинская обл.",["Guliston shahri","Shirin shahri","Yangiyer shahri","Boyovut tumani","Guliston tumani","Mirzaobod tumani","Oqoltin tumani","Sardoba tumani","Sayxunobod tumani","Sirdaryo tumani","Xovos tumani"]],["Surxondaryo viloyati","Сурхандарьинская обл.",["Termiz shahri","Shargun shahri","Angor tumani","Bandixon tumani","Boysun tumani","Denov tumani","Jarqo'rg'on tumani","Qiziriq tumani","Qumqo'rg'on tumani","Muzrabot tumani","Oltinsoy tumani","Sariosiyo tumani","Sherobod tumani","Sho'rchi tumani","Termiz tumani","Uzun tumani"]]];
  var NCITY = {}; NREG.forEach(function (r) { NCITY[r[0]] = r[2] });
  var NTY = ["Hovli", "Kvartira", "Ofis", "Do'kon", "Yer maydoni", "Ombor", "O'quv markazi", "Biznes markazi", "Savdo markazi", "Restoran / Kafe"];
  var NRP = ["Yangi", "Yevroremont", "Yaxshi", "O'rtacha", "Ta'mir talab", "Ta'mirsiz"];
  function nrp(t) { return t === "Hovli" || t === "Kvartira" ? ["Yangi", "Korobka"].concat(NRP.slice(1)) : NRP }
  function ntyF(t) {
    var land = t === "Yer maydoni", st = t === "Ombor", rs = t === "Restoran / Kafe";
    return { area: !land, land: land || t === "Hovli", rooms: !land, floor: !(land || st || t === "Hovli" || t === "Biznes markazi"),
      floors: !(land || st || rs), ceil: st, repair: !land };
  }
  var NAMG = {
    home: ["Mebel", "Konditsioner", "Maishiy texnika", "Internet", "Gaz", "Issiq suv", "Markaziy isitish", "Lift", "Balkon", "Avtoturargoh", "Qo'riqlash", "Oshxona mebeli", "Domofon", "Videokuzatuv", "Bolalar maydonchasi", "Yangi qurilgan uy"],
    hovli: ["Mebel", "Konditsioner", "Maishiy texnika", "Internet", "Gaz", "Issiq suv", "Markaziy isitish", "Bog'", "Avtoturargoh", "Garaj", "Yerto'la", "Hammom / sauna", "Basseyn", "Kanalizatsiya", "Ichkarida hojatxona va dush"],
    office: ["Konditsioner", "Internet", "Lift", "Avtoturargoh", "Qo'riqlash", "Mebel", "Alohida kirish", "Qabulxona", "Konferens zal", "Videokuzatuv", "Yong'in xavfsizligi tizimi", "Hojatxona", "24/7 kirish"],
    shop: ["Konditsioner", "Internet", "Avtoturargoh", "Qo'riqlash", "Ko'cha tomonda (birinchi qator)", "Vitrina", "Alohida kirish", "Ventilyatsiya", "Oshxona jihozlari", "Yozgi maydoncha", "Videokuzatuv", "Hojatxona"],
    store: ["Qo'riqlash", "Avtoturargoh", "Yuk tushirish rampasi", "Yuk mashinasi kira oladi", "Uch fazali elektr (380V)", "Isitish", "Ventilyatsiya", "Videokuzatuv", "Yong'in xavfsizligi tizimi"],
    land: ["Elektr", "Gaz", "Suv", "Kanalizatsiya", "Asfalt yo'l", "Devor bilan o'ralgan", "Mevali bog'", "Qurilishga ruxsat bor", "Hujjatlari tayyor (kadastr)"]
  };
  function nam(t, deal) {
    var g = t === "Hovli" ? "hovli" : /^(Ofis|Biznes markazi|O'quv markazi)$/.test(t) ? "office" : /^(Do'kon|Restoran \/ Kafe|Savdo markazi)$/.test(t) ? "shop" : t === "Ombor" ? "store" : t === "Yer maydoni" ? "land" : "home";
    var l = NAMG[g].slice(); if (deal === "rent" && (g === "home" || g === "hovli")) l = l.concat(["Bolalar bilan mumkin", "Uy hayvonlari bilan mumkin", "Talabalar uchun"]); return l;
  }
  function nroomL(t) { return t === "Ombor" ? "Bo'limlar" : t === "Restoran / Kafe" ? "Zallar" : /^(Ofis|O'quv markazi|Biznes markazi|Savdo markazi)$/.test(t) ? "Kabinetlar" : "Xonalar" }

  /* --- matnni tahlil qilish --- */
  var CYR = { "а": "a", "б": "b", "в": "v", "г": "g", "д": "d", "е": "e", "ё": "yo", "ж": "j", "з": "z", "и": "i", "й": "y", "к": "k", "л": "l", "м": "m", "н": "n", "о": "o", "п": "p", "р": "r", "с": "s", "т": "t", "у": "u", "ф": "f", "х": "h", "ц": "ts", "ч": "ch", "ш": "sh", "щ": "sh", "ъ": "", "ы": "i", "ь": "", "э": "e", "ю": "yu", "я": "ya", "ў": "o", "қ": "q", "ғ": "g", "ҳ": "h" };
  function lat(s) { return String(s || "").toLowerCase().replace(/[а-яёўқғҳ]/g, function (c) { return CYR[c] != null ? CYR[c] : c }).replace(/[‘’ʻʼ`´]/g, "'") }
  /* Joy nomlarini solishtirish uchun: o/a, x/h, q/k farqlari va qo'shimchalar olib tashlanadi */
  function pkey(s) { return lat(s).replace(/ (tumani|shahri)$/, "").replace(/g'/g, "g").replace(/o'/g, "o").replace(/'/g, "").replace(/[^a-z]/g, "").replace(/o/g, "a").replace(/x/g, "h").replace(/q/g, "k").replace(/yo/g, "e").replace(/ye/g, "e") }
  function pnum(s) { return parseFloat(String(s).replace(/\s/g, "").replace(",", ".")) || 0 }
  function grp(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") }
  /* Telegram reklamasi: kanal/obuna qatorlari, @havola, t.me, hashtag belgisi — e'lon mazmuni emas */
  var PROMO = /(kanal|канал|obuna|подпис|reklama|реклама|batafsil|подробн|👉|➡️|⬇️)/i;
  function tgBody(src) {
    return String(src || "").split("\n").filter(function (l) { return !(PROMO.test(l) && /(@|t\.me|https?:|канал|kanal|obuna|подпис)/i.test(l)) && !/^\s*(?:👉|➡️)?\s*@[\w.]+\s*$/u.test(l) })
      .map(function (l) { return l.replace(/https?:\/\/\S+|t\.me\/\S+|@[\w.]+/gu, " ").replace(/#([\p{L}\p{N}_\-]+)/gu, function (x, w) { return " " + w.replace(/_/g, " ") + " " }) }).join("\n");
  }
  function parseTg(raw) {
    var o = {}, src0 = String(raw || ""), src = tgBody(src0), t = lat(src), m;
    var tk = " " + pkey(src.replace(/\n/g, " ")) + " ";
    /* telefon (birinchisi) */
    var ph = /\+?\s*998[\s\-().]*(\d{2})[\s\-().]*(\d{3})[\s\-.]*(\d{2})[\s\-.]*(\d{2})(?!\d)/.exec(src) ||
             /(?:^|[^\d])\(?(\d{2})\)?[ \-.]?(\d{3})[ \-.]?(\d{2})[ \-.]?(\d{2})(?!\d)/.exec(src);
    if (ph) {
      o.phone = ph[1] + ph[2] + ph[3] + ph[4];
      var after = src.slice(ph.index + ph[0].length).split("\n")[0].replace(/^[\s,\-–—:|]+/, "");
      var nm = /^([A-ZА-ЯЁЎҚҒҲ][A-Za-zА-Яа-яЁёЎўҚқҒғҲҳ'‘’ʻ]{1,20}(?:\s+[A-ZА-ЯЁЎҚҒҲ][A-Za-zА-Яа-яЁёЎўҚқҒғҲҳ'‘’ʻ]{1,20})?)/.exec(after);
      if (!nm) {   /* "Aziz: +998…" yoki "Мурожаат: Азиз" */
        var before = src.slice(0, ph.index).split("\n").pop().replace(/[\s,\-–—:|📞☎️📱]+$/, "");
        nm = /([A-ZА-ЯЁЎҚҒҲ][A-Za-zА-Яа-яЁёЎўҚқҒғҲҳ'‘’ʻ]{1,20})$/.exec(before);
      }
      if (nm && !/^(Tel|Тел|Телефон|Aloqa|Связь|Murojaat|Мурожаат|Контакт|Kontakt|Narxi|Цена|Нархи)$/i.test(nm[1])) o.name = nm[1];
    }
    var tx = t.replace(ph ? lat(ph[0]) : "\u0000", " ");
    /* bitim */
    if (/(ijara|arend|sdaet|sdayot|sdaetsya|sdayotsya|v mesyats|oyiga|в месяц|\/\s*oy\b|\/\s*mes)/.test(tx)) o.deal = "rent";
    else if (/(sotil|sotuv|sotaman|prodaj|prodayot|prodaet|prodayu)/.test(tx)) o.deal = "sale";
    /* turi */
    if (/(biznes.?markaz|biznes.?tsentr|business.?cent)/.test(tx)) o.type = "Biznes markazi";
    else if (/(savdo.?markaz|torgov|\btts?\b)/.test(tx)) o.type = "Savdo markazi";
    else if (/(o'quv.?markaz|ucheb|o'quv)/.test(tx)) o.type = "O'quv markazi";
    else if (/kvartir/.test(tx)) o.type = "Kvartira";
    else if (/(hovli|xovli|\bdom\b|chastn|kottedj|kottej|uchastok s domom)/.test(tx)) o.type = "Hovli";
    else if (/(xonali|komnat|\d\s*-?\s*k\b|novostro|vtorich|(?:^|[^\d\/])\d\s*\/\s*\d{1,2}\s*\/\s*\d{1,2}(?![\d\/]))/.test(tx)) o.type = "Kvartira";
    else if (/(restoran|\bkafe\b|kafe\b|choyxona)/.test(tx)) o.type = "Restoran / Kafe";
    else if (/(ombor|sklad)/.test(tx)) o.type = "Ombor";
    else if (/(ofis|офис|office)/.test(tx)) o.type = "Ofis";
    else if (/(do'kon|dokon|magazin|butik)/.test(tx)) o.type = "Do'kon";
    else if (/(yer maydon|uchastok|zemel|sotix|sotok|sotka)/.test(tx)) o.type = "Yer maydoni";
    /* xonalar, maydon, qavat */
    if ((m = /(\d{1,2})\s*-?\s*(xonali|xona|komnat|k\b|kh\b)/.exec(tx))) o.rooms = +m[1] >= 9 ? "9+" : String(+m[1]);
    if ((m = /(\d{1,5}(?:[.,]\d{1,2})?)\s*(m2|m²|m\^2|kv\.?\s*m|kvm|kvadrat|kv\b|metr|m\b)/.exec(tx))) o.area = String(pnum(m[1])).replace(".", ",");
    if ((m = /(\d{1,4}(?:[.,]\d{1,2})?)\s*(sotix|sotok|sotka|sot\b)/.exec(tx))) o.land = String(pnum(m[1])).replace(".", ",");
    if ((m = /(?:^|[^\d\/])(\d)\s*\/\s*(\d{1,2})\s*\/\s*(\d{1,2})(?![\d\/])/.exec(tx)) && +m[2] <= +m[3]) { if (!o.rooms) o.rooms = m[1]; o.floor = String(+m[2]); o.floors = String(+m[3]) }
    else if ((m = /(\d{1,2})\s*\/\s*(\d{1,2})(?!\d)/.exec(tx)) && +m[1] <= +m[2] && +m[2] <= 60) { o.floor = String(+m[1]); o.floors = String(+m[2]) }
    else if ((m = /etaj\s*(\d{1,2})\s*(?:iz|\/)\s*(\d{1,2})/.exec(tx)) || (m = /(\d{1,2})\s*-?\s*(?:qavat|etaj)\w*\s*(?:dan|iz)?\s*(\d{1,2})\s*-?\s*(?:qavat|etaj)/.exec(tx))) { o.floor = String(+m[1]); o.floors = String(+m[2]) }
    else {
      if ((m = /(\d{1,2})\s*-?\s*(qavatli|etajn)/.exec(tx))) o.floors = String(+m[1]);
      if ((m = /(\d{1,2})\s*-?\s*(qavat|etaj)(?!li|n)/.exec(tx)) || (m = /etaj\s*:?\s*(\d{1,2})/.exec(tx))) o.floor = String(+m[1]);
    }
    /* narx */
    var cur = null, val = 0;
    if ((m = /\$\s*(\d[\d .,]*\d|\d)\s*(k\b|ming)?/.exec(tx)) || (m = /(\d[\d .,]*\d|\d)\s*(k\b|ming)?\s*(\$|usd|dollar|u\.?\s?e\.?|y\.?\s?e\.?|ye\b)/.exec(tx))) {
      /* so'm va $ ikkalasi yozilgan bo'lsa — $ aniqroq ("1.088 mln (89.500 $)") */
      val = pnum(String(m[1]).replace(/[.,](?=\d{3}\b)/g, "")) * (m[2] && /k|ming/.test(m[2]) ? 1000 : 1); cur = "$";
    } else if ((m = /(\d[\d .,]{0,14}?)\s*(mln|million|mlrd)\s*(so'm|som|sum|сум)?/.exec(tx))) { val = pnum(m[1]) * (/mlrd/.test(m[2]) ? 1e9 : 1e6); cur = "so'm" }
    else if ((m = /\$\s*(\d[\d .,]*\d|\d)\s*(k\b|ming)?/.exec(tx)) || (m = /(\d[\d .,]*\d|\d)\s*(k\b|ming)?\s*(\$|usd|dollar|u\.?\s?e\.?|y\.?\s?e\.?|ye\b)/.exec(tx))) {
      val = pnum(String(m[1]).replace(/[.,](?=\d{3}\b)/g, "")) * (m[2] && /k|ming/.test(m[2]) ? 1000 : 1); cur = "$";
    } else if ((m = /(\d[\d .,]*\d)\s*(so'm|som\b|sum\b)/.exec(tx))) { val = pnum(String(m[1]).replace(/[.,](?=\d{3}\b)/g, "")); cur = "so'm" }
    if (cur && val > 0) { o.price = grp(val); o.cur = cur }
    if (/ipotek|ипотек/i.test(src)) o.ipoteka = true;
    /* remont */
    if (/(evro|yevro|dizayn|dizain)/.test(tx)) o.repair = "Yevroremont";
    else if (/(korobka|chernov|bez otdelk)/.test(tx)) o.repair = "Korobka";
    else if (/(ta'mir talab|trebuet|pod remont)/.test(tx)) o.repair = "Ta'mir talab";
    else if (/(bez remont|ta'mirsiz|remontsiz)/.test(tx)) o.repair = "Ta'mirsiz";
    else if (/(sredn|o'rtacha)/.test(tx)) o.repair = "O'rtacha";
    else if (/(horosh|xoroshiy|yaxshi (remont|ta'mir)|svej|kosmetik)/.test(tx)) o.repair = "Yaxshi";
    else if (/(yangi (remont|ta'mir|bino|uy)|novyy remont|noviy remont|novostro)/.test(tx)) o.repair = "Yangi";
    /* qulayliklar */
    var AMK = [["Mebel", /(mebel)/], ["Konditsioner", /(konditsion|kondits|kondey|konder|split)/], ["Maishiy texnika", /(texnika|tehnika)/], ["Internet", /(internet|wi-?fi|vay ?fay)/],
      ["Gaz", /(\bgaz)/], ["Issiq suv", /(issiq suv|goryach|kolonka|boyler)/], ["Markaziy isitish", /(isitish|otoplen|otaplen)/], ["Lift", /(\blift)/], ["Balkon", /(balkon|lodj)/],
      ["Avtoturargoh", /(parkov|avtoturargoh|stoyank|parking)/], ["Qo'riqlash", /(qo'riql|ohran|oxran)/], ["Oshxona mebeli", /(oshxona mebel|kuhonn|garnitur)/], ["Domofon", /(domofon)/],
      ["Videokuzatuv", /(video ?kuzat|videonablyud|kamera)/], ["Bolalar maydonchasi", /(bolalar maydon|detskaya plosh|detskiy plosh)/], ["Garaj", /(garaj|garaz)/], ["Yerto'la", /(yerto'la|podval)/],
      ["Hammom / sauna", /(hammom|sauna|banya)/], ["Basseyn", /(basseyn|bassein)/], ["Bog'", /(\bbog'|\bsad\b)/], ["Bolalar bilan mumkin", /(bolali|s det)/], ["Uy hayvonlari bilan mumkin", /(hayvon|s jivot)/],
      ["Talabalar uchun", /(talaba|student)/], ["Alohida kirish", /(alohida kirish|otdelnyy vhod|otdelniy vhod)/], ["Ventilyatsiya", /(ventil)/], ["Vitrina", /(vitrin)/]];
    o.am = AMK.filter(function (a) { return a[1].test(tx) }).map(function (a) { return a[0] });
    /* hudud va tuman */
    var regHit = null;
    NREG.forEach(function (r) {
      if (r[0] === "Toshkent viloyati") { if (!regHit && /(toshkent|tashkent)\w*\s*(vil|obl)/.test(tx)) regHit = r[0]; return }
      if (!regHit && r[0] !== "Toshkent shahri" && (tk.indexOf(pkey(r[0].replace(/ viloyati$/, ""))) > -1 || tk.indexOf(pkey(r[1].replace(/ обл\.?$|^г\. /, "")).slice(0, 6)) > -1)) regHit = r[0] });
    var order = NREG.slice().sort(function (a, b) { return (b[0] === regHit) - (a[0] === regHit) || (b[0] === "Toshkent shahri") - (a[0] === "Toshkent shahri") });
    /* matnda eng birinchi tilga olingan tuman (bir nechta bo'lsa) */
    var best = null;
    order.forEach(function (r, ri) {
      r[2].forEach(function (d) {
        var k = pkey(d); if (k.length < 4 || d === "Toshkent tumani" && !/(toshkent|tashkent)\w*\s*(tuman|rayon)/.test(tx)) return;
        var at = tk.indexOf(k.slice(0, Math.max(5, k.length - 1)));
        if (at > -1 && (!best || at < best.at || at === best.at && ri < best.ri)) best = { at: at, ri: ri, c: r[0], d: d };
      });
    });
    if (best) { o.city = best.c; o.dist = best.d }
    if (!o.city && regHit) o.city = regHit;
    if (!o.city && /toshkent|tashkent/.test(tx)) o.city = "Toshkent shahri";
    /* mo'ljal */
    if ((m = /(?:mo'ljal|orientir|ориентир)\s*[:\-–]?\s*([^\n]{2,80})/i.exec(lat(src)))) {
      var line = src.split("\n").filter(function (l) { return /mo'ljal|mo‘ljal|moʻljal|ориентир|orientir/i.test(l) })[0];
      if (line) o.addr = line.replace(/^.*?(mo['‘ʻ]ljal|ориентир|orientir)\s*[:\-–]?\s*/i, "").trim();
    }
    /* mo'ljal topilmasa: tuman yozilgan qatordagi verguldan keyingi qism ("Юнусабад, 11-квартал") */
    if (!o.addr && o.dist) {
      var dk = pkey(o.dist).slice(0, 5);
      src.split("\n").some(function (l) {
        var c = l.indexOf(","); if (c < 0 || pkey(l.slice(0, c)).indexOf(dk) < 0) return false;
        var rest = l.slice(c + 1).replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "").trim();
        if (rest && rest.length <= 80 && !/\d{2}[\s\-]?\d{3}[\s\-]?\d{2}/.test(rest)) { o.addr = rest; return true }
        return false;
      });
    }
    /* izoh: telefon, havola, @kanal va emojilarsiz asl matn */
    o.note = src0.split("\n").filter(function (l) { return !/^\s*(#[\p{L}\p{N}_\-]+[\s,]*)+[\p{L}\p{N}\/\s-]{0,12}$/u.test(l) }).join("\n");
    o.note = tgBody(o.note).replace(/(?:\+?\s*998)?[\s\-().]*\d{2}[\s\-().]*\d{3}[\s\-.]*\d{2}[\s\-.]*\d{2}(?!\d)/g, "")
      .replace(/https?:\/\/\S+|t\.me\/\S+|@[\w.]+/gu, "")
      .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu, "")
      .split("\n").map(function (l) { return l.replace(/\s{2,}/g, " ").trim() })
      .filter(function (l) { return l && l !== o.name && !/^(tel|тел|телефон|murojaat|мурожаат|aloqa|связь|контакт|kontakt)[\s:.\-]*([\p{L}'‘’ʻ]+(\s+[\p{L}'‘’ʻ]+)?)?$/iu.test(l) && !/(kanal|канал|obuna|подпис|reklama|реклама|batafsil|подробн)/i.test(l) && !/^[\s:,.\-–—|]*$/.test(l) })
      .join("\n").slice(0, 500);
    return o;
  }

  /* --- rasmlar: ilovadagi bilan bir xil logo va kichik nusxa --- */
  var KPATH = ["M77.22 122.65 L28.66 721.21 A130 130 0 0 0 66.31 823.64 L281.88 1039.21 A130 130 0 0 0 395.84 1075.40 L746.88 1015.00 A75 75 0 0 1 812.63 1035.88 L1228.78 1452.03 A75 75 0 0 0 1281.82 1474.00 L1356.86 1474.00 A50 50 0 0 0 1406.86 1424.00 L1406.86 1250.32 A75 75 0 0 0 1384.89 1197.29 L1335.46 1147.86 A30 30 0 0 0 1296.36 1144.99 L1266.01 1167.53 A30 30 0 0 1 1226.91 1164.66 L1177.91 1115.66 A20 20 0 0 1 1173.18 1094.89 L1195.43 1031.48 A30 30 0 0 0 1188.34 1000.34 L1124.60 936.60 A30 30 0 0 0 1085.50 933.73 L1053.63 957.40 A30 30 0 0 1 1014.53 954.53 L882.62 822.62 A75 75 0 0 0 816.87 801.74 L527.61 851.51 A130 130 0 0 1 413.65 815.31 L262.35 664.02 A75 75 0 0 1 240.63 604.92 L265.90 293.39 A50 50 0 0 1 311.76 247.59 L627.64 222.40 A75 75 0 0 1 686.63 244.13 L754.50 312.00 A50 50 0 0 0 801.20 325.34 L963.94 287.41 A36 36 0 0 0 981.22 226.89 L821.32 66.99 A130 130 0 0 0 719.06 29.32 L123.08 76.85 A50 50 0 0 0 77.22 122.65 Z", "M581.70 392.77 L614.23 425.30 A28 28 0 0 1 614.23 464.90 L581.70 497.43 A28 28 0 0 1 542.10 497.43 L509.57 464.90 A28 28 0 0 1 509.57 425.30 L542.10 392.77 A28 28 0 0 1 581.70 392.77 Z", "M676.20 487.27 L708.73 519.80 A28 28 0 0 1 708.73 559.40 L676.20 591.93 A28 28 0 0 1 636.60 591.93 L604.07 559.40 A28 28 0 0 1 604.07 519.80 L636.60 487.27 A28 28 0 0 1 676.20 487.27 Z", "M581.70 581.77 L614.23 614.30 A28 28 0 0 1 614.23 653.90 L581.70 686.43 A28 28 0 0 1 542.10 686.43 L509.57 653.90 A28 28 0 0 1 509.57 614.30 L542.10 581.77 A28 28 0 0 1 581.70 581.77 Z", "M487.20 487.27 L519.73 519.80 A28 28 0 0 1 519.73 559.40 L487.20 591.93 A28 28 0 0 1 447.60 591.93 L415.07 559.40 A28 28 0 0 1 415.07 519.80 L447.60 487.27 A28 28 0 0 1 487.20 487.27 Z"];
  function nRead(f) {
    return new Promise(function (r) {
      var a = new FileReader(); a.onload = function () {
        var im = new Image(); im.onload = function () {
          var s = Math.min(1, 1200 / Math.max(im.width, im.height)), c = document.createElement("canvas");
          c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
          r(c.toDataURL("image/jpeg", .82));
        }; im.onerror = function () { r(null) }; im.src = a.result;
      }; a.onerror = function () { r(null) }; a.readAsDataURL(f);
    });
  }
  function wmBake(u) {
    return new Promise(function (r) {
      var im = new Image();
      im.onload = function () {
        try {
          var c = document.createElement("canvas"), w = im.width, h = im.height; c.width = w; c.height = h; var x = c.getContext("2d"); x.drawImage(im, 0, 0);
          var fs = Math.max(14, Math.round(Math.min(w, h * 1.33) * .036)), lh = fs * 1.1, lw = lh * 1392 / 1458, gap = fs * .3, ff = '400 ' + fs + 'px -apple-system,"SF Pro Text","Helvetica Neue",Arial,sans-serif';
          x.font = ff; try { x.letterSpacing = (-.04 * fs) + "px" } catch (e) {}
          var tw = x.measureText("Kaleet").width, m = Math.round(fs * .85), X = w - m - tw - gap - lw, Y = h - m - lh;
          x.save(); x.globalAlpha = .88; x.shadowColor = "rgba(0,0,0,.45)"; x.shadowBlur = fs * .22; x.shadowOffsetY = fs * .07; x.fillStyle = "#fff";
          x.save(); x.translate(X, Y); x.scale(lw / 1392, lh / 1458); x.translate(-24, -24); KPATH.forEach(function (d) { x.fill(new Path2D(d)) }); x.restore();
          x.textBaseline = "middle"; x.fillText("Kaleet", X + lw + gap, Y + lh * .55); x.restore(); r(c.toDataURL("image/jpeg", .86));
        } catch (e) { r(null) }
      };
      im.onerror = function () { r(null) }; im.src = u;
    });
  }
  function mkThumb(u) {
    return new Promise(function (r) {
      var im = new Image(); im.onload = function () {
        try {
          var s = Math.min(1, 720 / Math.max(im.width, im.height)), c = document.createElement("canvas");
          c.width = Math.max(1, Math.round(im.width * s)); c.height = Math.max(1, Math.round(im.height * s)); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
          var w = null; try { w = c.toDataURL("image/webp", .72) } catch (x) {}
          r({ webp: w && w.indexOf("data:image/webp") === 0 ? w : null, jpg: c.toDataURL("image/jpeg", .74) });
        } catch (e) { r(null) }
      }; im.onerror = function () { r(null) }; im.src = u;
    });
  }
  function upFile(path, dataUrl) {
    return token().then(function (t) {
      var m = String(dataUrl).match(/^data:([^;]+);base64,(.*)$/); if (!m) throw E("bad_image");
      var bin = atob(m[2]), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      return fetch(CFG.url + "/storage/v1/object/listing-photos/" + path, { method: "POST", headers: { apikey: CFG.key, Authorization: "Bearer " + t, "Content-Type": m[1], "x-upsert": "false", "cache-control": "max-age=31536000" }, body: new Blob([u], { type: m[1] }) })
        .then(function (r) { if (!r.ok) return r.text().then(function (x) { throw E("upload_failed", x, r.status) }); return CFG.url + "/storage/v1/object/public/listing-photos/" + path }, function () { throw E("network") });
    });
  }
  function upListingPhoto(owner, dataUrl, name) {
    return wmBake(dataUrl).then(function (w) {
      var nm = w ? name.replace(/\.jpg$/, "-k.jpg") : name;
      return upFile(owner + "/" + nm, w || dataUrl).then(function (url) {
        return mkThumb(dataUrl).then(function (t) {
          if (!t) return; var tn = owner + "/" + nm.replace(/\.jpg$/, "_t.jpg");
          return (t.webp ? upFile(tn, t.webp) : Promise.reject()).catch(function () { return upFile(tn, t.jpg) }).catch(function () {});
        }).then(function () { return url });
      });
    });
  }
  function delFiles(urls) {
    var pre = CFG.url + "/storage/v1/object/public/listing-photos/", ps = [];
    urls.forEach(function (u) { if (u.indexOf(pre) === 0) { var p = u.slice(pre.length); ps.push(p, p.replace(/\.jpg$/, "_t.jpg")) } });
    if (!ps.length) return Promise.resolve();
    return token().then(function (tk) { return req("/storage/v1/object/listing-photos", { method: "DELETE", token: tk, body: { prefixes: ps } }) }).catch(function () {});
  }

  /* --- sahifa --- */
  var NP = null, POSTER;
  function npReset(keep) {
    NP = { text: "", deal: keep ? keep.deal : "sale", type: "", city: "Toshkent shahri", dist: "", addr: "", rooms: "", area: "", land: "", floor: "", floors: "", ceil: "",
      price: "", cur: "$", repair: "", am: [], phone: "", name: "", note: "", photos: [], auto: {}, filled: 0, busy: false, err: "" };
  }
  function npMk() {
    var f = ntyF(NP.type), W = NP;
    var t = W.type === "Kvartira" && W.rooms ? W.rooms + " xonali kvartira" : (W.type === "Hovli" || W.type === "Yer maydoni") ? W.type + (W.land ? ", " + W.land + " sotix" : "") : W.type;
    var fl = f.floor ? W.floor : "", fls = f.floors ? W.floors : "";
    var m = W.type === "Yer maydoni" ? (W.land ? W.land + " sotix" : "") : W.area + " m²" + (fl && fls ? " · " + fl + "/" + fls + " qavat" : fls ? " · " + fls + " qavatli" : fl ? " · " + fl + "-qavat" : "") + (f.ceil && pnum(W.ceil) > 0 ? " · shift " + W.ceil + " m" : "");
    var al = nam(W.type, W.deal), note = (W.addr.trim() ? "Mo'ljal: " + W.addr.trim() + (W.note.trim() ? "\n" : "") : "") + W.note.trim();
    return { deal: W.deal, category: W.type, title: t, price: W.cur === "$" ? "$" + W.price : W.price + " so'm", city: W.city, address: W.dist + ", " + W.city, details: m,
      rooms: f.rooms ? parseInt(W.rooms) || 0 : 0, repair: f.repair && nrp(W.type).indexOf(W.repair) > -1 ? W.repair : "", amenities: W.am.filter(function (a) { return al.indexOf(a) > -1 }),
      note: note.slice(0, 500), contact_name: W.name.trim(), phone: W.phone, loc: null };
  }
  function npMissing() {
    var W = NP, f = ntyF(W.type), x = [];
    if (!W.photos.length) x.push("rasm");
    if (!W.type) x.push("mulk turi");
    if (!W.dist) x.push("tuman");
    if (W.type && f.area && !(pnum(W.area) > 0)) x.push("maydon");
    if (W.type === "Yer maydoni" && !(pnum(W.land) > 0)) x.push("yer maydoni (sotix)");
    if (W.type === "Kvartira" && !(W.floor && W.floors)) x.push("qavat");
    if (W.type && f.repair && !W.repair) x.push("remont");
    if (!(pnum(W.price) > 0)) x.push("narx");
    if (W.phone.length !== 9) x.push("telefon");
    if (W.name.trim().length < 2) x.push("kontakt ismi");
    return x;
  }
  function ok_(k) { return NP.auto[k] ? " ok-f" : "" }
  function npInp(k, label, ph, mode) {
    return '<label class="field">' + label + '<input data-np="' + k + '" class="' + ok_(k) + '" value="' + esc(NP[k]) + '" placeholder="' + esc(ph || "") + '"' + (mode ? ' inputmode="' + mode + '"' : "") + "></label>";
  }
  function fphone(p) { p = String(p || ""); return p.length === 9 ? "+998 " + p.slice(0, 2) + " " + p.slice(2, 5) + " " + p.slice(5, 7) + " " + p.slice(7) : p }
  function npForm() {
    var W = NP, f = ntyF(W.type), dists = NCITY[W.city] || [];
    var row4 = [];
    if (W.type && f.rooms) row4.push('<label class="field">' + nroomL(W.type) + '<select data-np="rooms" class="' + ok_("rooms") + '"><option value="">—</option>' + ["1", "2", "3", "4", "5", "6", "7", "8", "9+"].map(function (r) { return '<option' + (W.rooms === r ? " selected" : "") + ">" + r + "</option>" }).join("") + "</select></label>");
    if (W.type && f.area) row4.push(npInp("area", "Maydon, m²", "0", "decimal"));
    if (W.type && f.land) row4.push(npInp("land", W.type === "Yer maydoni" ? "Yer, sotix" : "Yer, sotix (ixt.)", "0", "decimal"));
    if (W.type && f.floor) row4.push(npInp("floor", "Qavat", "0", "numeric"));
    if (W.type && f.floors) row4.push(npInp("floors", "Qavatlar", "0", "numeric"));
    if (W.type && f.ceil) row4.push(npInp("ceil", "Shift, m (ixt.)", "0", "decimal"));
    var al = nam(W.type || "Kvartira", W.deal);
    return '<section class="card"><h2>3. Ma\'lumotlar</h2>' +
      '<div class="row"><div class="seg" role="group" aria-label="Bitim">' + [["sale", "Sotuv"], ["rent", "Ijara"]].map(function (d) { return '<button type="button" data-npdeal="' + d[0] + '" class="' + (W.deal === d[0] ? "on" : "") + '">' + d[1] + "</button>" }).join("") + "</div></div>" +
      '<div class="chips wr">' + NTY.map(function (t) { return '<button type="button" class="chip sm' + (W.type === t ? " on" : "") + (W.type === t && W.auto.type ? " auto" : "") + '" data-npty="' + esc(t) + '">' + esc(t) + "</button>" }).join("") + "</div>" +
      (W.type ? "" : '<p class="hint" style="margin:0">Mulk turini tanlang — qolgan maydonlar shunga qarab chiqadi.</p>') +
      '<div class="np2"><label class="field">Hudud<select data-np="city" class="' + ok_("city") + '">' + NREG.map(function (r) { return "<option" + (W.city === r[0] ? " selected" : "") + ">" + esc(r[0]) + "</option>" }).join("") + "</select></label>" +
      '<label class="field">Shahar / tuman<select data-np="dist" class="' + ok_("dist") + '"><option value="">Tanlang</option>' + dists.map(function (d) { return "<option" + (W.dist === d ? " selected" : "") + ">" + esc(d) + "</option>" }).join("") + "</select></label></div>" +
      npInp("addr", "Mo'ljal (ixtiyoriy)", "Masalan: 11-kvartal, Mega Planet yonida") +
      (row4.length ? '<div class="np4">' + row4.join("") + "</div>" : "") +
      '<div class="np2"><label class="field">' + (W.deal === "rent" ? "Narx (oyiga)" : "Narx") + '<div class="row" style="flex-wrap:nowrap"><input data-np="price" class="' + ok_("price") + '" value="' + esc(W.price) + '" placeholder="0" inputmode="numeric" style="flex:1;min-width:0">' +
      '<div class="seg">' + ["$", "so'm"].map(function (c) { return '<button type="button" data-npcur="' + c + '" class="' + (W.cur === c ? "on" : "") + '">' + c + "</button>" }).join("") + "</div></div></label>" +
      (W.type && f.repair ? '<label class="field">Remont<select data-np="repair" class="' + ok_("repair") + '"><option value="">Tanlang</option>' + nrp(W.type).map(function (r) { return "<option" + (W.repair === r ? " selected" : "") + ">" + esc(r) + "</option>" }).join("") + "</select></label>" : "<span></span>") + "</div>" +
      '<div class="field">Qulayliklar<div class="chips wr" style="margin-top:4px">' + al.map(function (a) { return '<button type="button" class="chip sm' + (W.am.indexOf(a) > -1 ? " on" : "") + '" data-npam="' + esc(a) + '">' + esc(a) + "</button>" }).join("") + "</div></div>" +
      '<div class="np2"><label class="field">Sotuvchi telefoni<input data-np="phone" class="' + ok_("phone") + '" value="' + esc(fphone(W.phone)) + '" placeholder="+998 90 123 45 67" inputmode="tel"></label>' + npInp("name", "Kontakt ismi", "Ism") + "</div>" +
      '<label class="field"><span>Izoh · <span id="npcn">' + NP.note.length + '/500</span></span><textarea data-np="note" maxlength="500" class="' + ok_("note") + '" placeholder="Mulk haqida qo\'shimcha ma\'lumot">' + esc(W.note) + "</textarea></label></section>";
  }
  function npPhotos() {
    var W = NP;
    return '<section class="card"><div class="ch"><h2>2. Rasmlar</h2><span>' + W.photos.length + " / 10 · birinchisi asosiy</span></div>" +
      (W.photos.length < 10 ? '<label class="npdrop" id="npdrop">' + ic("photo") + '<span>Rasmlarni shu yerga tashlang, <b>tanlang</b> yoki Ctrl+V bilan qo\'ying</span><input type="file" accept="image/*" multiple hidden id="npfile"></label>' : "") +
      (W.photos.length ? '<div class="npth">' + W.photos.map(function (p, i) {
        return '<div class="th" draggable="true" data-npi="' + i + '" style="background-image:url(' + p + ')"><button type="button" class="x" data-nprm="' + i + '" aria-label="O\'chirish">✕</button>' + (i === 0 ? '<span class="m">Asosiy</span>' : "") + "</div>";
      }).join("") + "</div>" : "") +
      '<p class="hint" style="margin:0">Kaleet logosi va kichik nusxalar ilovadagidek avtomatik qo\'shiladi. Tartibni sudrab o\'zgartirish mumkin.</p></section>';
  }
  function npPreview() {
    var W = NP, o = npMk(), miss = npMissing(), P = POSTER;
    var role = P ? (ROLE[P.role] || "Rieltor") : "";
    var acc = P ? '<div class="npacc"><span class="av2"><img src="logo.png" alt=""></span><span><b>' + esc(P.name) + "</b><small>" + esc(role) + " · " + num(P.active) + ' ta faol e\'lon</small></span><span class="badge">Cheksiz</span></div>'
      : POSTER === null ? '<div class="note" role="note" style="background:var(--warn2)">' + ic("alert", 18) + "<span>Kaleet Group hisobi bazaga hali ulanmagan. <b>supabase/app_update_21.sql</b> ishga tushirilgach, shu yerda paydo bo'ladi.</span></div>"
      : '<div class="loading" style="padding:12px">Hisob tekshirilmoqda…</div>';
    var card = '<div class="lc2"><div class="im"' + (W.photos[0] ? ' style="background-image:url(' + W.photos[0] + ')"' : "") + ">" + (W.photos[0] ? "" : ic("photo", 32)) +
      (W.photos.length > 1 ? '<div class="dots">' + W.photos.map(function (_, i) { return "<i" + (i === 0 ? ' class="on"' : "") + "></i>" }).join("") + "</div>" : "") + "</div>" +
      '<div class="tx"><div class="p">' + (pnum(W.price) > 0 ? esc(o.price) + (W.deal === "rent" ? ' <span class="pm">/ oy</span>' : "") : '<span style="color:var(--tx2)">Narx</span>') + "</div>" +
      '<div class="t">' + esc(o.title || "Mulk turi") + "</div>" +
      '<div class="a">' + esc(W.dist ? o.address : W.city) + "</div>" +
      (W.type && o.details.replace(/^ m²$/, "") ? '<div class="a">' + esc(o.details) + "</div>" : "") +
      (P && P.role === "realtor" ? '<span class="lbl">Rieltordan</span>' : "") + "</div></div>";
    return '<section class="card"><h2>Ilovada shunday ko\'rinadi</h2>' + acc + card +
      (W.err ? '<div class="err" role="alert">' + esc(W.err) + "</div>" : "") +
      '<button type="button" class="btn pri big" id="nppub"' + (W.busy || !P ? " disabled" : "") + ">" + (W.busy ? esc(W.busy) : "E'lonni joylash") + "</button>" +
      (miss.length && !W.busy ? '<p class="hint" style="margin:0;text-align:center">To\'ldirilmagan: ' + esc(miss.join(", ")) + "</p>"
        : '<p class="hint" style="margin:0;text-align:center">Darhol faol bo\'ladi · 30 kundan keyin avtomatik berkitiladi</p>') + "</section>";
  }
  function npDraw(part) {
    if (route().name !== "post") return;
    if (part === "pv") { var pv = $("#nppv"); if (pv) pv.innerHTML = npPreview(); return }
    var y = window.scrollY;
    $("#npph").innerHTML = npPhotos(); $("#npfm").innerHTML = npForm(); $("#nppv").innerHTML = npPreview();
    window.scrollTo(0, y);
  }
  function postPage() {
    if (!NP) npReset();
    root.innerHTML = shell("post", header("E'lon qo'shish", "Kaleet Group nomidan · moderatsiyasiz, darhol faol bo'ladi") +
      '<div class="npg"><div class="npl">' +
      '<section class="card"><div class="ch"><h2>1. Telegram\'dagi matn</h2><span>ixtiyoriy</span></div>' +
      '<textarea class="nptg" id="nptg" placeholder="Kanaldagi e\'lon matnini shu yerga to\'liq qo\'ying">' + esc(NP.text) + "</textarea>" +
      '<div class="row"><button type="button" class="btn pri" id="npparse" style="min-height:44px;font-size:14px">Matndan to\'ldirish</button><span class="npfill" id="npfill">' +
      (NP.filled ? ic("check", 18) + " " + NP.filled + " ta maydon to'ldirildi — tekshirib chiqing" : "") + "</span></div></section>" +
      '<div id="npph"></div><div id="npfm"></div></div><div class="npv" id="nppv"></div></div>');
    npDraw();
    if (POSTER === undefined || !POSTER) rpc("admin_poster").then(function (p) { POSTER = p || null; npDraw("pv") }, function (e) {
      POSTER = /admin_poster|PGRST202|Could not find/.test((e.code || "") + " " + (e.message || "")) ? null : POSTER; npDraw("pv");
      if (POSTER !== null) toast(errText(e));
    });
  }
  function npAddFiles(files) {
    var list = Array.prototype.filter.call(files || [], function (f) { return /^image\//.test(f.type) }).slice(0, 10 - NP.photos.length);
    if (!list.length) return;
    Promise.all(list.map(nRead)).then(function (a) { a.forEach(function (d) { if (d && NP.photos.length < 10) NP.photos.push(d) }); npDraw() });
  }
  function npParse() {
    var o = parseTg(NP.text), n = 0, keep = NP.photos;
    var text = NP.text; npReset(NP); NP.text = text; NP.photos = keep;
    ["deal", "type", "city", "dist", "addr", "rooms", "area", "land", "floor", "floors", "price", "cur", "repair", "phone", "name", "note"].forEach(function (k) {
      if (o[k]) { NP[k] = o[k]; NP.auto[k] = 1; if (k !== "cur" && k !== "deal" && k !== "city") n++ }
    });
    if (o.am && o.am.length) { var al = nam(NP.type || "Kvartira", NP.deal); NP.am = o.am.filter(function (a) { return al.indexOf(a) > -1 }); n += NP.am.length ? 1 : 0 }
    if (NP.dist && (NCITY[NP.city] || []).indexOf(NP.dist) < 0) NP.dist = "";
    NP.filled = n;
    var fl = $("#npfill"); if (fl) fl.innerHTML = n ? ic("check", 18) + " " + n + " ta maydon to'ldirildi — tekshirib chiqing" : '<span style="color:var(--tx2);font-weight:500">Matndan hech narsa topilmadi — qo\'lda to\'ldiring</span>';
    npDraw();
  }
  function npPublish() {
    var miss = npMissing();
    if (miss.length) { NP.err = "To'ldiring: " + miss.join(", ") + "."; npDraw("pv"); return }
    if (!POSTER || NP.busy) return;
    var p = npMk(), ph = NP.photos.slice(), stamp = Date.now().toString(36), done = [], owner = POSTER.id;
    NP.err = ""; NP.busy = "Rasmlar yuklanmoqda… 0/" + ph.length; npDraw("pv");
    ph.reduce(function (acc, d, i) {
      return acc.then(function () { return upListingPhoto(owner, d, stamp + "-" + i + ".jpg").then(function (u) { done.push(u); NP.busy = "Rasmlar yuklanmoqda… " + done.length + "/" + ph.length; npDraw("pv") }) });
    }, Promise.resolve()).then(function () {
      p.images = done; p.image = done[0]; NP.busy = "Joylanmoqda…"; npDraw("pv");
      return rpc("admin_post_listing", { p: p });
    }).then(function (id) {
      POSTER.active = (POSTER.active || 0) + 1;
      npReset(NP); npDraw(); var fl = $("#npfill"); if (fl) fl.innerHTML = ""; var tg = $("#nptg"); if (tg) tg.value = "";
      toast("E'lon joylandi (#" + id + "). Ilovada darhol ko'rinadi.");
      window.scrollTo(0, 0);
    }).catch(function (e) {
      delFiles(done);
      NP.busy = false;
      var c = (e && e.code) || "", m = c + " " + ((e && e.message) || "");
      NP.err = /bad_phone/.test(m) ? "Telefon raqami 9 ta raqam bo'lishi kerak (masalan 90 123 45 67)."
        : /no_poster/.test(m) ? "Kaleet Group hisobi bazaga ulanmagan (app_update_21.sql)."
        : /upload_failed/.test(m) ? "Rasm yuklanmadi. Bazada app_update_21.sql ishga tushirilganini tekshiring."
        : /bad_image_url|photos_required/.test(m) ? "Rasmlar yuklanmadi. Qayta urinib ko'ring."
        : /admin_post_listing|PGRST202|Could not find/.test(m) ? "Bazada app_update_21.sql hali ishga tushirilmagan."
        : errText(e);
      npDraw("pv");
    });
  }
  /* hodisalar: faqat #/post sahifasida */
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && DW && !document.querySelector(".dlg")) closeListing() });
  window.addEventListener("hashchange", function () { closeListing() });
  root.addEventListener("click", function (e) {
    if (route().name !== "post") return;
    var b = e.target.closest("button"); if (!b) return; var d = b.dataset;
    if (b.id === "npparse") { NP.text = $("#nptg").value; npParse(); return }
    if (b.id === "nppub") { npPublish(); return }
    if (d.npdeal) { NP.deal = d.npdeal; npDraw(); return }
    if (d.npcur) { NP.cur = d.npcur; npDraw(); return }
    if (d.npty) { NP.type = d.npty; delete NP.auto.type; var al = nam(NP.type, NP.deal); NP.am = NP.am.filter(function (a) { return al.indexOf(a) > -1 }); if (nrp(NP.type).indexOf(NP.repair) < 0) NP.repair = ""; npDraw(); return }
    if (d.npam) { var i = NP.am.indexOf(d.npam); if (i > -1) NP.am.splice(i, 1); else NP.am.push(d.npam); b.classList.toggle("on"); npDraw("pv"); return }
    if (d.nprm != null) { e.preventDefault(); NP.photos.splice(+d.nprm, 1); npDraw(); return }
  });
  root.addEventListener("input", function (e) {
    if (route().name !== "post") return;
    var el = e.target;
    if (el.id === "nptg") { NP.text = el.value; return }
    var k = el.dataset && el.dataset.np; if (!k) return;
    var v = el.value;
    if (k === "phone") { var dg = v.replace(/\D/g, ""); if (dg.length > 9 && dg.indexOf("998") === 0) dg = dg.slice(3); v = dg.slice(0, 9) }
    if (k === "price") { v = v.replace(/\D/g, "").replace(/^0+/, ""); v = v ? grp(+v) : ""; el.value = v }
    if (/^(area|land|ceil)$/.test(k)) { v = v.replace(/[^\d.,]/g, "").replace(".", ","); el.value = v }
    if (/^(floor|floors)$/.test(k)) { v = v.replace(/\D/g, "").slice(0, 2); el.value = v }
    NP[k] = v; delete NP.auto[k]; el.classList.remove("ok-f");
    if (k === "note") { var cn = $("#npcn"); if (cn) cn.textContent = v.length + "/500" }
    if (k === "city") { NP.dist = ""; npDraw(); return }
    npDraw("pv");
  });
  root.addEventListener("change", function (e) {
    if (route().name !== "post") return;
    if (e.target.id === "npfile") { npAddFiles(e.target.files); e.target.value = ""; return }
    var k = e.target.dataset && e.target.dataset.np; if (k && e.target.tagName === "SELECT") { NP[k] = e.target.value; delete NP.auto[k]; e.target.classList.remove("ok-f"); if (k === "city") NP.dist = ""; npDraw(k === "city" ? undefined : "pv") }
  });
  var npDrag = -1;
  root.addEventListener("dragstart", function (e) { var t = e.target.closest && e.target.closest("[data-npi]"); if (t) { npDrag = +t.dataset.npi; e.dataTransfer.effectAllowed = "move" } });
  root.addEventListener("dragover", function (e) {
    if (route().name !== "post") return;
    if (npDrag > -1 && e.target.closest("[data-npi]") || e.target.closest("#npdrop")) { e.preventDefault(); var dz = $("#npdrop"); if (dz && npDrag < 0) dz.classList.add("on") }
  });
  root.addEventListener("dragleave", function (e) { var dz = $("#npdrop"); if (dz && e.target === dz) dz.classList.remove("on") });
  root.addEventListener("drop", function (e) {
    if (route().name !== "post") return;
    var t = e.target.closest("[data-npi]");
    if (npDrag > -1) { e.preventDefault(); if (t) { var to = +t.dataset.npi, it = NP.photos.splice(npDrag, 1)[0]; NP.photos.splice(to, 0, it); npDraw() } npDrag = -1; return }
    if (e.target.closest("#npdrop")) { e.preventDefault(); npAddFiles(e.dataTransfer.files) }
  });
  root.addEventListener("dragend", function () { npDrag = -1 });
  document.addEventListener("paste", function (e) {
    if (route().name !== "post" || !e.clipboardData) return;
    var fs = Array.prototype.map.call(e.clipboardData.items || [], function (it) { return it.kind === "file" ? it.getAsFile() : null }).filter(Boolean);
    if (fs.length) { e.preventDefault(); npAddFiles(fs) }
  });


  /* ---------- marshrutlash ---------- */
  function route() {
    var h = location.hash.replace(/^#/, "") || "/", q = h.split("?"), path = q[0], params = {};
    (q[1] || "").split("&").forEach(function (kv) { if (!kv) return; var p = kv.split("="); params[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || "") });
    var m;
    if (path === "/login") return { name: "login", params: params };
    if (path === "/users") return { name: "users", params: params };
    if ((m = path.match(/^\/user\/([0-9a-f-]{36})$/))) return { name: "user", id: m[1], params: params };
    if (path === "/listings") return { name: "listings", params: params };
    if (path === "/reels") return { name: "reels", params: params };
    if (path === "/msgs") return { name: ME && ME.role !== "developer" ? "stats" : "msgs", params: params };
    if (path === "/reports") return { name: "reports", params: params };
    if (path === "/admins") return { name: "admins", params: params };
    if (path === "/revenue") return { name: "revenue", params: params };
    if (path === "/roadmap") return { name: "roadmap", params: params };
    if (path === "/ads") return { name: "ads", params: params };
    if (path === "/post") return { name: "post", params: params };
    if (path === "/prices") return { name: "prices", params: params };
    return { name: "stats", params: params };
  }
  function render() {
    var r = route();
    if (r.name !== "stats") clearInterval(REFRESH);
    delete root.dataset.user;
    if (!S) { if (r.name !== "login") { location.hash = "#/login"; return } root.innerHTML = loginView(); bindLogin(); return }
    if (!ME) {
      root.innerHTML = '<div class="loading">Yuklanmoqda…</div>';
      rpc("admin_me").then(function (me) {
        if (!me) { signOut(true); return }
        ME = me; rpc("admin_stats").then(setNavCounts).catch(function () {}).then(render); reelCount();
      }).catch(function (e) { if (S) root.innerHTML = '<div class="loading">' + esc(errText(e)) + '<br><br><button class="btn" type="button" data-act="logout">Chiqish</button></div>' });
      return;
    }
    if (r.name === "login") { location.hash = "#/"; return }
    window.scrollTo(0, 0);
    ({ stats: statsPage, users: usersPage, listings: listingsPage, reports: reportsPage, reels: reelsPage, admins: adminsPage, revenue: revenuePage, roadmap: roadmapPage, ads: adsPage, post: postPage, prices: pricesPage, msgs: msgsPage }[r.name] || function () { userPage(r.id) })();
  }
  window.addEventListener("hashchange", render);
  render();
})();
