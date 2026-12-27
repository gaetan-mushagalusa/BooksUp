/* BooksUp 2.0 — catalogues publics, recherche et lecteur Wikisource. */
(() => {
  "use strict";

  const API = {
    wikisource: "https://fr.wikisource.org/w/api.php",
    gutenberg: "https://gutendex.com/books/"
  };
  const WIKI_ORIGIN = "https://fr.wikisource.org";
  const state = {
    source: "wikisource",
    query: "roman",
    language: "fr",
    sort: "popular",
    continuation: null,
    nextUrl: null,
    busy: false,
    controller: null
  };
  const readerCache = new Map();

  const byId = (id) => document.getElementById(id);
  const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);

  function initialiseMenu() {
    const toggle = byId("menuToggle");
    const nav = byId("primaryNav");
    if (!toggle || !nav) return;
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.textContent = open ? "×" : "☰";
    });
  }

  function makeElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function normalisePageCollection(data) {
    const raw = data?.query?.pages;
    const pages = Array.isArray(raw) ? raw : Object.values(raw || {});
    return pages.sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
  }

  function createCover(title, imageUrl, source) {
    const cover = makeElement("div", "book-cover");
    if (imageUrl) {
      const image = makeElement("img");
      image.src = imageUrl;
      image.alt = `Couverture ou illustration associée à ${title}`;
      image.loading = "lazy";
      image.referrerPolicy = "no-referrer";
      image.addEventListener("error", () => {
        image.remove();
        cover.append(createPlaceholder(title, source));
      }, { once: true });
      cover.append(image);
    } else {
      cover.append(createPlaceholder(title, source));
    }
    return cover;
  }

  function createPlaceholder(title, source) {
    const wrapper = makeElement("div", "cover-placeholder");
    const mark = makeElement("span", "cover-mark", source === "wikisource" ? "✦" : "◈");
    const titleNode = makeElement("strong", "", title);
    const label = makeElement("small", "", source === "wikisource" ? "Texte libre" : "Livre numérique");
    wrapper.append(mark, titleNode, label);
    return wrapper;
  }

  function trustedGutenbergUrl(raw) {
    try {
      const url = new URL(raw);
      if (url.protocol !== "https:" || !(url.hostname === "gutenberg.org" || url.hostname.endsWith(".gutenberg.org"))) return null;
      return url.href;
    } catch { return null; }
  }

  function gutenbergFormats(book) {
    const formats = book.formats || {};
    const entries = Object.entries(formats).map(([mime, raw]) => ({
      mime: mime.toLowerCase(),
      url: trustedGutenbergUrl(raw)
    })).filter((item) => item.url);
    const choose = (predicate, preferred = []) => {
      for (const hint of preferred) {
        const found = entries.find((item) => predicate(item) && item.url.toLowerCase().includes(hint));
        if (found) return found;
      }
      return entries.find(predicate) || null;
    };
    return {
      html: choose((f) => f.mime.startsWith("text/html") || f.mime.startsWith("application/xhtml+xml"), ["-images", ".html"]),
      epub: choose((f) => f.mime.startsWith("application/epub+zip"), [".epub.images", ".epub.noimages"]),
      pdf: choose((f) => f.mime.startsWith("application/pdf")),
      text: choose((f) => f.mime.startsWith("text/plain"), [".utf-8", ".txt"])
    };
  }

  function createBookCard(book, source, compact = false) {
    const card = makeElement("article", "book-card");
    const title = book.title || "Titre non renseigné";
    const author = source === "gutenberg"
      ? (book.authors || []).map((person) => person.name).filter(Boolean).join(", ") || "Auteur non renseigné"
      : "Œuvre de la collection Wikisource";
    const coverUrl = source === "wikisource" ? book.thumbnail?.source : null;

    card.append(createCover(title, coverUrl, source));
    const info = makeElement("div", "book-info");
    info.append(makeElement("span", "book-source", source === "wikisource" ? "Wikisource · lecture intégrée" : "Project Gutenberg · lecture et formats"));
    info.append(makeElement("h3", "", title));
    info.append(makeElement("p", "book-author", author));

    const description = source === "gutenberg"
      ? (book.summaries || []).join(" ") || (book.subjects || []).slice(0, 4).join(" · ")
      : (book.extract || "Texte référencé dans la bibliothèque libre Wikisource.");
    if (!compact && description) info.append(makeElement("p", "book-description", description));

    const actions = makeElement("div", "book-actions");
    if (source === "wikisource") {
      const readButton = makeElement("button", "button button-primary", "Lire dans BooksUp");
      readButton.type = "button";
      readButton.addEventListener("click", () => {
        if (compact) window.location.href = "bibliotheque.html?source=wikisource&q=" + encodeURIComponent(title);
        else openWikisourceReader(book);
      });
      actions.append(readButton);
      if (!compact) {
        const sourceLink = makeElement("a", "button button-outline", "Fiche source ↗");
        sourceLink.href = wikisourcePageUrl(title);
        sourceLink.target = "_blank";
        sourceLink.rel = "noopener noreferrer";
        actions.append(sourceLink);
      }
    } else {
      const readButton = makeElement("button", "button button-primary", compact ? "Voir le livre" : "Lire & télécharger");
      readButton.type = "button";
      readButton.addEventListener("click", () => {
        if (compact) window.location.href = "bibliotheque.html?source=gutenberg&q=" + encodeURIComponent(title);
        else openGutenbergReader(book);
      });
      actions.append(readButton);
      if (!compact) {
        const formats = gutenbergFormats(book);
        const preferred = formats.epub || formats.pdf || formats.text;
        if (preferred) {
          const label = formats.epub ? "EPUB" : formats.pdf ? "PDF" : "TXT";
          const download = makeElement("a", "button button-outline", "Télécharger " + label);
          download.href = preferred.url;
          download.target = "_blank";
          download.rel = "noopener noreferrer";
          download.setAttribute("download", "");
          actions.append(download);
        }
      }
    }
    info.append(actions);
    card.append(info);
    return card;
  }
  function wikisourcePageUrl(title) {
    return `${WIKI_ORIGIN}/wiki/${encodeURIComponent(String(title).replaceAll(" ", "_"))}`;
  }

  async function requestWikisource(query, limit = 24, continuation = null, signal = undefined) {
    const params = new URLSearchParams({
      action: "query",
      generator: "search",
      gsrsearch: query || "roman",
      gsrnamespace: "0",
      gsrlimit: String(limit),
      prop: "pageimages|extracts",
      piprop: "thumbnail",
      pithumbsize: "420",
      exintro: "1",
      explaintext: "1",
      exsentences: "2",
      format: "json",
      formatversion: "2",
      origin: "*"
    });
    if (continuation) {
      Object.entries(continuation).forEach(([key, value]) => params.set(key, value));
    }
    const response = await fetch(`${API.wikisource}?${params}`, { signal, headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error(`Wikisource a répondu avec le code ${response.status}.`);
    const data = await response.json();
    if (data.error) throw new Error(data.error.info || "Erreur de l'API Wikisource.");
    return { books: normalisePageCollection(data), continuation: data.continue || null };
  }

  async function requestGutenberg(query, language, sort, page = 1, signal = undefined) {
    const params = new URLSearchParams({ page: String(page), sort, copyright: "false" });
    if (query) params.set("search", query);
    if (language && language !== "all") params.set("languages", language);
    const response = await fetch(`${API.gutenberg}?${params}`, { signal, headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error(`Gutendex a répondu avec le code ${response.status}.`);
    const data = await response.json();
    return { books: data.results || [], nextUrl: data.next || null, count: data.count || 0 };
  }

  function setLoading(isLoading, message = "Recherche dans le catalogue…") {
    const status = byId("catalogStatus");
    const more = byId("loadMore");
    if (status && isLoading) {
      status.hidden = false;
      status.className = "catalog-status";
      status.replaceChildren(makeElement("span", "spinner"), document.createTextNode(message));
    }
    if (more) more.disabled = isLoading;
  }

  function displayError(error) {
    const status = byId("catalogStatus");
    if (!status) return;
    status.hidden = false;
    status.className = "catalog-status error";
    status.textContent = `${error.message || "La connexion au catalogue a échoué."} Vérifiez votre connexion Internet puis réessayez.`;
    const more = byId("loadMore");
    if (more) more.hidden = true;
  }

  function renderCards(books, source, append = false) {
    const grid = byId("booksGrid");
    if (!grid) return;
    if (!append) grid.replaceChildren();
    if (!books.length && !append) {
      const empty = makeElement("div", "empty-state");
      empty.append(makeElement("strong", "", "Aucun résultat pour cette recherche."));
      empty.append(makeElement("span", "", "Essayez un autre titre, un autre auteur ou une autre suggestion."));
      grid.append(empty);
      return;
    }
    books.forEach((book) => grid.append(createBookCard(book, source)));
  }

  function updateSourceUI() {
    document.querySelectorAll(".source-tab").forEach((button) => {
      const active = button.dataset.source === state.source;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    const gutenberg = state.source === "gutenberg";
    const languageGroup = byId("languageFilterGroup");
    const sortGroup = byId("sortFilterGroup");
    const note = byId("sourceNote");
    const title = byId("resultsTitle");
    if (languageGroup) languageGroup.hidden = !gutenberg;
    if (sortGroup) sortGroup.hidden = !gutenberg;
    if (note) note.textContent = gutenberg
      ? "Ce catalogue renvoie vers la fiche officielle de chaque livre ; BooksUp ne réhéberge pas les fichiers Gutenberg."
      : "Les textes affichés ici sont consultables dans le lecteur BooksUp. Consultez la page source pour vérifier la licence de chaque œuvre.";
    if (title) title.textContent = gutenberg ? "Catalogue Project Gutenberg" : "Textes à découvrir";
  }

  async function runSearch({ append = false } = {}) {
    if (state.busy && append) return;
    const input = byId("searchInput");
    const resultCount = byId("resultCount");
    const more = byId("loadMore");
    state.query = input ? input.value.trim() : state.query;
    state.busy = true;
    if (!append) {
      state.continuation = null;
      state.nextUrl = null;
      if (more) more.hidden = true;
    }
    if (state.controller) state.controller.abort();
    const controller = new AbortController();
    state.controller = controller;
    setLoading(true, append ? "Chargement de la suite…" : "Recherche dans la bibliothèque…");

    try {
      if (state.source === "wikisource") {
        const response = await requestWikisource(state.query || "roman", 24, append ? state.continuation : null, controller.signal);
        renderCards(response.books, "wikisource", append);
        state.continuation = response.continuation;
        if (resultCount) resultCount.textContent = `${response.books.length} résultat(s) affiché(s) dans cette page de recherche.`;
        if (more) more.hidden = !state.continuation;
      } else {
        const nextPage = append ? (state.pageNumber || 1) + 1 : 1;
        const response = await requestGutenberg(state.query, state.language, state.sort, nextPage, controller.signal);
        renderCards(response.books, "gutenberg", append);
        state.pageNumber = nextPage;
        state.nextUrl = response.nextUrl;
        if (resultCount) resultCount.textContent = `${response.count.toLocaleString("fr-FR")} ouvrage(s) dans les résultats correspondants.`;
        if (more) more.hidden = !state.nextUrl;
      }
      const status = byId("catalogStatus");
      if (status) { status.hidden = true; status.textContent = ""; }
    } catch (error) {
      if (error.name !== "AbortError") displayError(error);
    } finally {
      if (state.controller === controller) {
        state.busy = false;
        if (more) more.disabled = false;
      }
    }
  }

  function initialiseLibrary() {
    const form = byId("searchForm");
    if (!form) return;
    const params = new URLSearchParams(window.location.search);
    state.source = params.get("source") === "gutenberg" ? "gutenberg" : "wikisource";
    state.query = params.get("q") ?? "roman";
    state.language = params.get("lang") || "fr";
    state.sort = params.get("sort") || "popular";
    byId("searchInput").value = state.query;
    byId("languageFilter").value = ["fr", "en", "all"].includes(state.language) ? state.language : "fr";
    byId("sortFilter").value = ["popular", "ascending", "descending"].includes(state.sort) ? state.sort : "popular";
    updateSourceUI();

    form.addEventListener("submit", (event) => { event.preventDefault(); runSearch(); });
    document.querySelectorAll(".source-tab").forEach((button) => button.addEventListener("click", () => {
      if (state.source === button.dataset.source) return;
      state.source = button.dataset.source;
      updateSourceUI();
      runSearch();
    }));
    document.querySelectorAll("[data-query]").forEach((button) => button.addEventListener("click", () => {
      byId("searchInput").value = button.dataset.query;
      runSearch();
    }));
    byId("languageFilter").addEventListener("change", (event) => { state.language = event.target.value; runSearch(); });
    byId("sortFilter").addEventListener("change", (event) => { state.sort = event.target.value; runSearch(); });
    byId("loadMore").addEventListener("click", () => runSearch({ append: true }));
    initialiseReader();
    runSearch();
  }

  function safeWikisourceHTML(html) {
    const parsed = new DOMParser().parseFromString(html, "text/html");
    const root = parsed.querySelector(".mw-parser-output") || parsed.body;
    root.querySelectorAll(".mw-editsection, .noprint, .metadata, .mw-cite-backlink, .reference, .toc, .navbox, .catlinks, .portal, .printfooter, script, style, iframe, object, embed, form, input, button, video, audio").forEach((node) => node.remove());
    const allowed = new Set(["P", "DIV", "SPAN", "H1", "H2", "H3", "H4", "H5", "H6", "BLOCKQUOTE", "EM", "STRONG", "B", "I", "U", "A", "UL", "OL", "LI", "TABLE", "THEAD", "TBODY", "TFOOT", "TR", "TH", "TD", "HR", "BR", "SUP", "SUB", "PRE", "CODE", "IMG", "DL", "DT", "DD", "FIGURE", "FIGCAPTION"]);
    Array.from(root.querySelectorAll("*" )).forEach((node) => {
      if (!node.isConnected) return;
      if (!allowed.has(node.tagName)) {
        node.replaceWith(...node.childNodes);
        return;
      }
      Array.from(node.attributes).forEach((attribute) => {
        const name = attribute.name.toLowerCase();
        if (!["class", "href", "src", "alt", "title", "colspan", "rowspan"].includes(name)) node.removeAttribute(attribute.name);
      });
      if (node.tagName === "A") {
        const raw = node.getAttribute("href") || "";
        if (/^\s*javascript:/i.test(raw)) node.removeAttribute("href");
        else if (raw) {
          try {
            const safeUrl = new URL(raw, WIKI_ORIGIN);
            if (!["http:", "https:"].includes(safeUrl.protocol)) throw new Error("URL non autorisée");
            node.href = safeUrl.href;
            node.target = "_blank";
            node.rel = "noopener noreferrer";
          } catch { node.removeAttribute("href"); }
        }
      }
      if (node.tagName === "IMG") {
        const raw = node.getAttribute("src") || "";
        try {
          const url = new URL(raw, WIKI_ORIGIN);
          if (url.protocol !== "https:") node.remove();
          else node.src = url.href;
        } catch { node.remove(); }
        node.loading = "lazy";
        node.removeAttribute("srcset");
      }
    });
    const container = document.createElement("div");
    Array.from(root.childNodes).forEach((node) => container.append(document.importNode(node, true)));
    return container;
  }

  function prepareReaderDialog(book, sourceName, sourceUrl, credit) {
    const dialog = byId("readerDialog");
    if (!dialog) return null;
    byId("readerTitle").textContent = book.title || "Lecture";
    byId("readerMeta").textContent = sourceName;
    byId("readerCredit").textContent = credit;
    byId("readerSourceLink").href = sourceUrl;
    byId("readerContent").replaceChildren();
    const downloads = byId("readerDownloads");
    if (downloads) downloads.replaceChildren();
    const status = byId("readerStatus");
    status.hidden = false;
    status.className = "reader-status";
    status.replaceChildren(makeElement("span", "spinner"), document.createTextNode("Chargement du texte…"));
    if (!dialog.open) dialog.showModal();
    return { dialog, status, downloads };
  }

  function addDownloadLink(container, format, label) {
    if (!container || !format?.url) return;
    const link = makeElement("a", "button button-outline", "Télécharger " + label);
    link.href = format.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.setAttribute("download", "");
    link.addEventListener("click", () => {
      // The file remains served by the original library; browsers may open it
      // instead of downloading when the remote server does not set attachment headers.
    });
    container.append(link);
  }

  async function openWikisourceReader(book) {
    const title = book.title || "Lecture";
    const sourceUrl = wikisourcePageUrl(title);
    const reader = prepareReaderDialog(
      book,
      "Texte consulté via l'API publique de Wikisource",
      sourceUrl,
      "Source : Wikisource. La licence et les possibilités de téléchargement sont précisées sur la page originale."
    );
    if (!reader) return;
    const exportUrl = new URL("https://ws-export.wmcloud.org/");
    exportUrl.searchParams.set("page", title);
    exportUrl.searchParams.set("lang", "fr");
    const exportLink = makeElement("a", "button button-outline", "Exporter le livre (EPUB / PDF) ↗");
    exportLink.href = exportUrl.href;
    exportLink.target = "_blank";
    exportLink.rel = "noopener noreferrer";
    if (reader.downloads) reader.downloads.append(exportLink);
    try {
      let html = readerCache.get(title);
      if (!html) {
        const params = new URLSearchParams({ action: "parse", page: title, prop: "text", format: "json", formatversion: "2", origin: "*" });
        const response = await fetch(API.wikisource + "?" + params, { headers: { Accept: "application/json" } });
        if (!response.ok) throw new Error("Impossible de charger le texte (" + response.status + ").");
        const data = await response.json();
        if (data.error) throw new Error(data.error.info || "Ce texte n'est pas disponible pour le moment.");
        html = typeof data.parse?.text === "string" ? data.parse.text : data.parse?.text?.["*"];
        if (!html) throw new Error("La page source ne contient pas de texte lisible.");
        readerCache.set(title, html);
      }
      byId("readerContent").replaceChildren(safeWikisourceHTML(html));
      reader.status.hidden = true;
    } catch (error) {
      reader.status.className = "reader-status reader-status-error";
      reader.status.textContent = (error.message || "Erreur de lecture.") + " Consultez la page originale pour continuer.";
    }
  }

  function openGutenbergReader(book) {
    const formats = gutenbergFormats(book);
    const officialUrl = "https://www.gutenberg.org/ebooks/" + encodeURIComponent(book.id);
    const reader = prepareReaderDialog(
      book,
      "Project Gutenberg · " + ((book.authors || []).map((a) => a.name).filter(Boolean).join(", ") || "Auteur non renseigné"),
      officialUrl,
      "Source : Project Gutenberg. Les fichiers sont servis directement par la bibliothèque d'origine ; vérifiez les conditions applicables dans votre pays."
    );
    if (!reader) return;

    addDownloadLink(reader.downloads, formats.epub, "EPUB");
    addDownloadLink(reader.downloads, formats.pdf, "PDF");
    addDownloadLink(reader.downloads, formats.text, "TXT");
    if (formats.html?.url) {
      const frame = document.createElement("iframe");
      frame.className = "gutenberg-reader-frame";
      frame.title = "Lecture de " + (book.title || "ce livre") + " depuis Project Gutenberg";
      frame.src = formats.html.url;
      frame.loading = "eager";
      frame.referrerPolicy = "no-referrer";
      frame.setAttribute("sandbox", "allow-same-origin allow-popups allow-popups-to-escape-sandbox");
      frame.addEventListener("load", () => { reader.status.hidden = true; }, { once: true });
      frame.addEventListener("error", () => {
        reader.status.className = "reader-status reader-status-error";
        reader.status.textContent = "Le lecteur externe n'a pas pu s'afficher ici. Utilisez la fiche officielle pour lire le livre.";
      }, { once: true });
      byId("readerContent").append(frame);
      reader.status.textContent = "Chargement du livre depuis Project Gutenberg…";
    } else {
      reader.status.className = "reader-status";
      reader.status.textContent = "Cette œuvre ne propose pas de format HTML pour la lecture intégrée. Les formats téléchargeables disponibles sont affichés ci-dessous ; vous pouvez aussi consulter la fiche officielle.";
      const official = makeElement("a", "button button-primary", "Ouvrir la fiche officielle ↗");
      official.href = officialUrl;
      official.target = "_blank";
      official.rel = "noopener noreferrer";
      byId("readerContent").append(official);
    }
  }
  function initialiseReader() {
    const dialog = byId("readerDialog");
    if (!dialog) return;
    byId("closeReader").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
  }

  async function loadHomeHighlights() {
    const grid = byId("homeBooks");
    const status = byId("homeStatus");
    if (!grid) return;
    try {
      const response = await requestWikisource("roman", 8);
      grid.replaceChildren();
      response.books.slice(0, 8).forEach((book) => {
        const card = createBookCard(book, "wikisource", true);
        const button = card.querySelector("button");
        if (button) button.textContent = "Explorer ce texte";
        grid.append(card);
      });
      if (!response.books.length) throw new Error("Pas de suggestion pour le moment.");
      if (status) status.textContent = "Suggestions issues de la recherche publique Wikisource « roman ».";
    } catch (error) {
      grid.replaceChildren();
      const box = makeElement("div", "empty-state");
      box.append(makeElement("strong", "", "Les suggestions ne sont pas disponibles pour le moment."));
      box.append(makeElement("span", "", "Ouvrez la bibliothèque pour lancer une recherche dès que la connexion est rétablie."));
      grid.append(box);
      if (status) status.textContent = error.message || "Connexion au catalogue indisponible.";
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    initialiseMenu();
    const page = document.body.dataset.page;
    if (page === "library") initialiseLibrary();
    if (page === "home") loadHomeHighlights();
  });
})();
