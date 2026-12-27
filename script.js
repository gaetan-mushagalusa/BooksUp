/* BooksUp 3.0 — discovery, full-text reading and source-linked formats. */
(() => {
  "use strict";
  const WIKI_API = "https://fr.wikisource.org/w/api.php";
  const WIKI_ORIGIN = "https://fr.wikisource.org";
  const GUTENBERG_API = "https://gutendex.com/books/";
  const state = { source:"wikisource", query:"roman", language:"fr", sort:"popular", wikiContinue:null, gutenbergPage:1, next:null, controller:null, busy:false };
  const $ = (id) => document.getElementById(id);
  const text = (value) => String(value ?? "");
  const escapeHTML = (value) => text(value).replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const safeExternal = (raw, hosts) => {
    try {
      const url = new URL(raw);
      if (url.protocol !== "https:" || !hosts.some((host) => url.hostname === host || url.hostname.endsWith("." + host))) return null;
      return url.href;
    } catch { return null; }
  };
  const make = (tag, className, value) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (value !== undefined) el.textContent = value;
    return el;
  };
  function initMenu() {
    const button = $("menuToggle"), nav = $("primaryNav");
    if (!button || !nav) return;
    button.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      button.setAttribute("aria-expanded", String(open));
      button.textContent = open ? "×" : "☰";
    });
  }
  function wikisourceUrl(title) {
    return WIKI_ORIGIN + "/wiki/" + encodeURIComponent(text(title).replaceAll(" ", "_"));
  }
  function getAuthors(book) {
    if (book.source === "gutenberg") return (book.authors || []).map((a) => a.name).filter(Boolean).join(", ") || "Auteur non renseigné";
    return book.author || "Œuvre de la collection Wikisource";
  }
  function coverElement(book, large) {
    const wrap = make("div", large ? "modal-cover" : "book-cover");
    if (book.cover) {
      const img = make("img");
      img.src = book.cover;
      img.alt = "Couverture de " + book.title;
      img.loading = "lazy";
      img.referrerPolicy = "no-referrer";
      img.addEventListener("error", () => { img.remove(); wrap.append(placeholder(book)); }, { once:true });
      wrap.append(img);
    } else wrap.append(placeholder(book));
    return wrap;
  }
  function placeholder(book) {
    const el = make("div", "cover-placeholder");
    el.append(make("span", "cover-mark", "✦"), make("strong", "", book.title), make("small", "", book.source === "gutenberg" ? "Project Gutenberg" : "Wikisource"));
    return el;
  }
  function makeButton(label, className, onClick) {
    const b = make("button", "button " + className, label);
    b.type = "button";
    b.addEventListener("click", onClick);
    return b;
  }
  function makeLink(label, href, className) {
    const a = make("a", "button " + className, label);
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    return a;
  }
  function renderCard(book) {
    const card = make("article", "book-card");
    const cover = coverElement(book, false);
    card.append(cover);
    const info = make("div", "book-info");
    info.append(make("span", "book-source", book.source === "wikisource" ? "Wikisource · lecture intégrée" : "Project Gutenberg · formats disponibles"));
    info.append(make("h3", "", book.title));
    info.append(make("p", "book-author", getAuthors(book)));
    if (book.description) info.append(make("p", "book-description", book.description));
    const actions = make("div", "book-actions");
    if ($("bookModal")) actions.append(makeButton("Voir les options", "button-primary", () => openBookModal(book))); else actions.append(makeLink("Découvrir ↗", "bibliotheque.html?source=" + book.source + "&q=" + encodeURIComponent(book.title), "button-primary"));
    if (book.source === "wikisource") {
      actions.append(makeButton("Lire", "button-secondary", () => openReader(book)));
    } else {
      const html = pickFormat(book.formats, ["text/html", "application/xhtml+xml"]);
      if (html) actions.append(makeButton("Lire le livre", "button-secondary", () => openReader(book)));
    }
    info.append(actions);
    card.append(info);
    return card;
  }
  function renderCards(books, append) {
    const grid = $("booksGrid");
    if (!grid) return;
    if (!append) grid.replaceChildren();
    if (!books.length && !append) {
      const empty = make("div", "status", "Aucun résultat. Essayez un autre titre ou une autre recherche.");
      grid.append(empty);
      return;
    }
    books.forEach((book) => grid.append(renderCard(book)));
  }
  function normaliseWiki(data) {
    const pages = data?.query?.pages;
    return Array.isArray(pages) ? pages : Object.values(pages || {});
  }
  async function searchWiki(query, continuation, signal) {
    const p = new URLSearchParams({ action:"query", generator:"search", gsrsearch:query || "roman", gsrnamespace:"0", gsrlimit:"24", prop:"pageimages|extracts", piprop:"thumbnail", pithumbsize:"420", exintro:"1", explaintext:"1", exsentences:"3", format:"json", formatversion:"2", origin:"*" });
    if (continuation) Object.entries(continuation).forEach(([k,v]) => p.set(k,v));
    const response = await fetch(WIKI_API + "?" + p, { signal, headers:{Accept:"application/json"} });
    if (!response.ok) throw new Error("Wikisource est momentanément indisponible (" + response.status + ").");
    const data = await response.json();
    if (data.error) throw new Error(data.error.info || "Erreur Wikisource.");
    return { books:normaliseWiki(data).map((page) => ({ source:"wikisource", title:page.title, description:page.extract || "", cover:safeExternal(page.thumbnail?.source || "", ["wikimedia.org"]) || "", pageid:page.pageid })), continuation:data.continue || null };
  }
  async function searchGutenberg(query, language, sort, page, signal) {
    const p = new URLSearchParams({ page:String(page), sort:sort, copyright:"false" });
    if (query) p.set("search", query);
    if (language && language !== "all") p.set("languages", language);
    const response = await fetch(GUTENBERG_API + "?" + p, { signal, headers:{Accept:"application/json"} });
    if (!response.ok) throw new Error("Project Gutenberg est momentanément indisponible (" + response.status + ").");
    const data = await response.json();
    return { books:(data.results || []).map((b) => ({ source:"gutenberg", id:b.id, title:b.title || "Titre non renseigné", authors:b.authors || [], description:(b.summaries || []).join(" ") || (b.subjects || []).slice(0,5).join(" · "), cover:b.formats?.["image/jpeg"] || "", languages:b.languages || [], downloads:b.download_count || 0, formats:b.formats || {}, subjects:b.subjects || [] })), next:data.next || null, count:data.count || 0 };
  }
  function pickFormat(formats, types) {
    if (!formats) return null;
    const entries = Object.entries(formats);
    for (const type of types) {
      const match = entries.find(([mime,url]) => mime.toLowerCase().startsWith(type.toLowerCase()));
      if (match) {
        const url = safeExternal(match[1], ["gutenberg.org"]);
        if (url) return { mime:match[0], url };
      }
    }
    return null;
  }
  function formatLinks(book) {
    const choices = [
      ["application/epub+zip","EPUB"],
      ["application/pdf","PDF"],
      ["text/plain","Texte TXT"],
      ["text/html","HTML"]
    ];
    return choices.map(([type,label]) => {
      const f = pickFormat(book.formats, [type]);
      return f ? { label, ...f } : null;
    }).filter(Boolean);
  }
  function openBookModal(book) {
    const modal = $("bookModal");
    if (!modal) return;
    $("modalCover").replaceChildren(coverElement(book, true).firstElementChild || placeholder(book));
    $("modalSource").textContent = book.source === "gutenberg" ? "PROJECT GUTENBERG" : "WIKISOURCE";
    $("modalTitle").textContent = book.title;
    $("modalAuthor").textContent = getAuthors(book);
    $("modalDescription").textContent = book.description || "Aucune description détaillée n'est disponible auprès de la source.";
    const meta = $("modalMeta");
    meta.replaceChildren();
    if (book.source === "gutenberg") {
      (book.languages || []).forEach((lang) => meta.append(make("span", "", lang.toUpperCase())));
      if (book.downloads) meta.append(make("span", "", book.downloads.toLocaleString("fr-FR") + " téléchargements recensés"));
      if (book.subjects?.length) meta.append(make("span", "", book.subjects.slice(0,2).join(" · ")));
    } else meta.append(make("span", "", "Texte de Wikisource"), make("span", "", "Lecture intégrée selon disponibilité"));
    const actions = $("modalActions");
    actions.replaceChildren();
    if (book.source === "wikisource") {
      actions.append(makeButton("Lire dans BooksUp →", "button-primary", () => openReader(book)));
      actions.append(makeLink("Consulter la source ↗", wikisourceUrl(book.title), "button-secondary"));
      $("modalLegal").textContent = "La lecture intégrée affiche le contenu de la page Wikisource sélectionnée. Pour un ouvrage composé de plusieurs pages ou chapitres, utilisez également le sommaire et les liens de l'œuvre sur la source originale. Vérifiez la licence affichée sur cette page.";
    } else {
      const html = pickFormat(book.formats, ["text/html", "application/xhtml+xml"]);
      if (html) actions.append(makeButton("Lire le livre complet →", "button-primary", () => openReader(book)));
      const files = formatLinks(book);
      files.filter((f) => f.label !== "HTML").forEach((f) => actions.append(makeLink("Télécharger " + f.label, f.url, "button-secondary")));
      actions.append(makeLink("Fiche officielle ↗", "https://www.gutenberg.org/ebooks/" + book.id, "button-secondary"));
      $("modalLegal").textContent = "Les formats sont fournis directement par Project Gutenberg : BooksUp ne copie ni ne réhéberge les fichiers. Le filtre du catalogue concerne le statut au regard du droit américain ; il ne confirme pas automatiquement le statut dans votre pays. Vérifiez les conditions officielles avant tout téléchargement ou réutilisation.";
    }
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    $("closeBookModal").focus();
  }
  function closeBookModal() {
    const modal = $("bookModal");
    if (modal) modal.hidden = true;
    document.body.style.overflow = "";
  }
  function openReader(book) {
    const params = new URLSearchParams({ source:book.source, title:book.title });
    if (book.source === "gutenberg") {
      params.set("id", String(book.id));
      const html = pickFormat(book.formats, ["text/html", "application/xhtml+xml"]);
      if (html) params.set("url", html.url);
      const dl = pickFormat(book.formats, ["application/epub+zip", "application/pdf", "text/plain"]);
      if (dl) params.set("download", dl.url);
      params.set("author", getAuthors(book));
    }
    window.location.href = "reader.html?" + params.toString();
  }
  function updateSourceUI() {
    document.querySelectorAll(".source-tab").forEach((b) => {
      const active = b.dataset.source === state.source;
      b.classList.toggle("active", active);
      b.setAttribute("aria-pressed", String(active));
    });
    const gutenberg = state.source === "gutenberg";
    if ($("languageFilterGroup")) $("languageFilterGroup").hidden = !gutenberg;
    if ($("sortFilterGroup")) $("sortFilterGroup").hidden = !gutenberg;
    if ($("resultsTitle")) $("resultsTitle").textContent = gutenberg ? "Livres Project Gutenberg" : "Textes Wikisource";
    if ($("sourceNote")) $("sourceNote").textContent = gutenberg ? "Les formats disponibles sont fournis par Project Gutenberg. Leur statut juridique peut varier selon le pays." : "Les textes sont consultés via Wikisource. Vérifiez les informations de licence de chaque œuvre.";
  }
  function setStatus(message, isError) {
    const el = $("catalogStatus");
    if (!el) return;
    el.hidden = !message;
    el.textContent = message || "";
    el.className = isError ? "status error" : "status";
  }
  async function runSearch(append) {
    append = Boolean(append);
    if (state.busy && append) return;
    if (state.controller) state.controller.abort();
    const controller = new AbortController();
    state.controller = controller;
    state.busy = true;
    state.query = $("searchInput") ? $("searchInput").value.trim() : state.query;
    if (!append) {
      state.wikiContinue = null;
      state.gutenbergPage = 1;
      state.next = null;
      if ($("loadMore")) $("loadMore").hidden = true;
    }
    setStatus(append ? "Chargement de la suite…" : "Recherche dans le catalogue…", false);
    try {
      if (state.source === "wikisource") {
        const result = await searchWiki(state.query || "roman", append ? state.wikiContinue : null, controller.signal);
        renderCards(result.books, append);
        state.wikiContinue = result.continuation;
        if ($("resultCount")) $("resultCount").textContent = result.books.length + " résultat(s) dans cette page de recherche.";
        if ($("loadMore")) $("loadMore").hidden = !state.wikiContinue;
      } else {
        const page = append ? state.gutenbergPage + 1 : 1;
        const result = await searchGutenberg(state.query, state.language, state.sort, page, controller.signal);
        renderCards(result.books, append);
        state.gutenbergPage = page;
        state.next = result.next;
        if ($("resultCount")) $("resultCount").textContent = result.count.toLocaleString("fr-FR") + " ouvrage(s) correspondant à la recherche.";
        if ($("loadMore")) $("loadMore").hidden = !state.next;
      }
      setStatus("", false);
    } catch (error) {
      if (error.name !== "AbortError") setStatus((error.message || "Une erreur est survenue.") + " Vérifiez votre connexion et réessayez.", true);
    } finally {
      if (state.controller === controller) {
        state.busy = false;
        if ($("loadMore")) $("loadMore").disabled = false;
      }
    }
  }
  function initLibrary() {
    if (!$("searchForm")) return;
    const params = new URLSearchParams(location.search);
    state.source = params.get("source") === "gutenberg" ? "gutenberg" : "wikisource";
    state.query = params.get("q") ?? "roman";
    state.language = params.get("lang") || "fr";
    state.sort = params.get("sort") || "popular";
    $("searchInput").value = state.query;
    $("languageFilter").value = ["fr","en","all"].includes(state.language) ? state.language : "fr";
    $("sortFilter").value = ["popular","ascending","descending"].includes(state.sort) ? state.sort : "popular";
    updateSourceUI();
    $("searchForm").addEventListener("submit", (e) => { e.preventDefault(); runSearch(false); });
    document.querySelectorAll(".source-tab").forEach((b) => b.addEventListener("click", () => {
      if (state.source === b.dataset.source) return;
      state.source = b.dataset.source;
      updateSourceUI();
      runSearch(false);
    }));
    document.querySelectorAll("[data-query]").forEach((b) => b.addEventListener("click", () => { $("searchInput").value = b.dataset.query; runSearch(false); }));
    $("languageFilter").addEventListener("change", (e) => { state.language = e.target.value; runSearch(false); });
    $("sortFilter").addEventListener("change", (e) => { state.sort = e.target.value; runSearch(false); });
    $("loadMore").addEventListener("click", () => runSearch(true));
    $("closeBookModal").addEventListener("click", closeBookModal);
    $("bookModal").addEventListener("click", (e) => { if (e.target === $("bookModal")) closeBookModal(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeBookModal(); });
    runSearch(false);
  }
  function safeWikisourceFragment(html) {
    const parsed = new DOMParser().parseFromString(html, "text/html");
    const root = parsed.querySelector(".mw-parser-output") || parsed.body;
    root.querySelectorAll("script,style,iframe,object,embed,form,input,button,video,audio,.mw-editsection,.noprint,.metadata,.reference,.toc,.navbox,.catlinks,.printfooter").forEach((n) => n.remove());
    const allowed = new Set(["P","DIV","SPAN","H1","H2","H3","H4","H5","H6","BLOCKQUOTE","EM","STRONG","B","I","U","A","UL","OL","LI","TABLE","THEAD","TBODY","TFOOT","TR","TH","TD","HR","BR","SUP","SUB","PRE","CODE","IMG","DL","DT","DD","FIGURE","FIGCAPTION"]);
    const walk = (node) => {
      Array.from(node.children || []).forEach((child) => {
        walk(child);
        if (!allowed.has(child.tagName)) {
          child.replaceWith(...child.childNodes);
          return;
        }
        Array.from(child.attributes).forEach((attr) => {
          if (!["class","href","src","alt","title","colspan","rowspan"].includes(attr.name.toLowerCase())) child.removeAttribute(attr.name);
        });
        if (child.tagName === "A") {
          const raw = child.getAttribute("href") || "";
          if (/^\s*javascript:/i.test(raw)) child.removeAttribute("href");
          else if (raw) {
            try {
              const url = new URL(raw, WIKI_ORIGIN);
              if (!["https:","http:"].includes(url.protocol)) throw new Error();
              child.href = url.href;
              child.target = "_blank";
              child.rel = "noopener noreferrer";
            } catch { child.removeAttribute("href"); }
          }
        }
        if (child.tagName === "IMG") {
          try {
            const url = new URL(child.getAttribute("src") || "", WIKI_ORIGIN);
            if (url.protocol !== "https:" || !url.hostname.endsWith("wikimedia.org")) throw new Error();
            child.src = url.href;
          } catch { child.remove(); }
          child.loading = "lazy";
          child.removeAttribute("srcset");
        }
      });
    };
    walk(root);
    const fragment = document.createDocumentFragment();
    Array.from(root.childNodes).forEach((n) => fragment.append(document.importNode(n, true)));
    return fragment;
  }
  async function loadHome() {
    const grid = $("homeBooks");
    if (!grid) return;
    try {
      const result = await searchWiki("roman", null);
      grid.replaceChildren();
      result.books.slice(0,4).forEach((book) => {
        const card = renderCard(book);
        grid.append(card);
      });
      if ($("homeStatus")) $("homeStatus").textContent = "Suggestions issues de la collection publique Wikisource.";
    } catch {
      grid.replaceChildren(make("p","loading-state","Les suggestions sont indisponibles pour le moment. Ouvrez la bibliothèque pour réessayer."));
    }
  }
  document.addEventListener("DOMContentLoaded", () => {
    initMenu();
    const page = document.body.dataset.page;
    if (page === "home") loadHome();
    if (page === "library") initLibrary();
  });
  window.BooksUp = { safeWikisourceFragment, WIKI_API, WIKI_ORIGIN, safeExternal };
})();