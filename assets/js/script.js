// ======================
// WhatsApp helper
// ======================
const WA_NUMBER = "40732342204";

window.openWhatsApp = function (message) {
    const text = encodeURIComponent(message);
    window.open(`https://wa.me/${WA_NUMBER}?text=${text}`, "_blank");
};

// ======================
// Comandă din fereastra produsului: întâi data și localitatea, apoi WhatsApp
// ======================
(function () {
    const SITE = "https://www.flormellow.ro/";
    let sheet = null;
    let form = null;
    let current = null;

    function isoDate(d) {
        return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    }

    function tomorrow() {
        const d = new Date();
        d.setDate(d.getDate() + 1);
        return isoDate(d);
    }

    function close() {
        sheet.classList.remove("is-open");
        if (current && current.opener) current.opener.focus();
    }

    function build() {
        sheet = document.createElement("div");
        sheet.className = "order-sheet";
        sheet.innerHTML = `
            <form class="order-card" role="dialog" aria-modal="true" aria-labelledby="orderTitle" novalidate>
                <div class="order-product">
                    <img class="order-thumb" alt="">
                    <div>
                        <div class="order-name"></div>
                        <div class="order-meta"></div>
                    </div>
                </div>
                <h4 id="orderTitle">Câteva detalii pentru comandă</h4>
                <label class="order-field">
                    <span>Pentru ce dată ai nevoie de produs?</span>
                    <input type="date" name="date" required>
                </label>
                <label class="order-field">
                    <span>Localitatea de livrare</span>
                    <input type="text" name="city" placeholder="Orașul sau localitatea, oriunde în România"
                        autocomplete="address-level2" required>
                </label>
                <p class="order-hint">Comenzile se fac cu minimum 24–48 de ore înainte. Restul detaliilor le stabilim împreună pe WhatsApp.</p>
                <p class="order-error" role="alert"></p>
                <button class="order-send" type="submit">Continuă pe WhatsApp</button>
                <button class="order-back" type="button">Înapoi la produs</button>
            </form>`;
        document.body.appendChild(sheet);
        form = sheet.querySelector("form");

        sheet.addEventListener("click", (e) => {
            if (e.target === sheet) close();
        });
        sheet.querySelector(".order-back").addEventListener("click", close);
        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape" && sheet.classList.contains("is-open")) close();
        });
        form.addEventListener("input", (e) => {
            e.target.closest(".order-field")?.classList.remove("has-error");
            form.querySelector(".order-error").textContent = "";
        });
        form.addEventListener("submit", (e) => {
            e.preventDefault();
            const dateInput = form.elements.date;
            const cityInput = form.elements.city;
            const city = cityInput.value.trim().replace(/\s+/g, " ");
            let error = "";
            if (!dateInput.value) error = "Alege data pentru care ai nevoie de produs.";
            else if (dateInput.value < dateInput.min) error = "Alege o dată începând de mâine.";
            if (error) dateInput.closest(".order-field").classList.add("has-error");
            if (!city) {
                cityInput.closest(".order-field").classList.add("has-error");
                error = error || "Scrie localitatea de livrare.";
            }
            if (error) {
                form.querySelector(".order-error").textContent = error;
                return;
            }
            const when = new Date(dateInput.value + "T12:00:00").toLocaleDateString("ro-RO",
                { weekday: "long", day: "numeric", month: "long", year: "numeric" });
            const lines = [
                `Bună, aș dori să comand „${current.title}”${current.option ? " – " + current.option : ""} (${current.price} RON).`,
                `📅 Data: ${when}`,
                `📍 Livrare în: ${city}`,
            ];
            if (current.slug) lines.push(`🔗 ${SITE}p/${current.slug}.html`); // pagina cu poza produsului (tools/update-share-pages.py)
            lines.push("Putem discuta detaliile?");
            window.openWhatsApp(lines.join("\n"));
            close();
        });
    }

    // info: { title, option, price, slug, img, opener }
    window.startOrder = function (info) {
        if (!sheet) build();
        current = info;
        const thumb = sheet.querySelector(".order-thumb");
        thumb.src = info.img || "";
        thumb.style.display = info.img ? "" : "none";
        sheet.querySelector(".order-name").textContent = info.title;
        sheet.querySelector(".order-meta").textContent = (info.option ? info.option + " • " : "") + info.price + " RON";
        form.elements.date.min = tomorrow();
        form.querySelectorAll(".has-error").forEach((f) => f.classList.remove("has-error"));
        form.querySelector(".order-error").textContent = "";
        sheet.classList.add("is-open");
        setTimeout(() => form.elements.date.focus({ preventScroll: true }), 60);
    };
})();

// Rulează totul după ce DOM-ul e gata (script-ul este cu defer, dar să fim safe)
document.addEventListener("DOMContentLoaded", () => {
    // ======================
    // Scroll reveal
    // ======================
    const reveals = document.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("visible");
                        observer.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.15 }
        );
        reveals.forEach((el) => observer.observe(el));
    } else {
        reveals.forEach((el) => el.classList.add("visible"));
    }

    // ======================
    // Footer year
    // ======================
    const yearSpan = document.getElementById("year");
    if (yearSpan) {
        yearSpan.textContent = new Date().getFullYear();
    }

    // ======================
    // MODAL PRODUSE (index + catalog)
    // ======================
    const modal = document.getElementById("productModal");
    const modalImg = document.getElementById("modalImg");
    const modalTitle = document.getElementById("modalTitle");
    const modalPrice = document.getElementById("modalPrice");
    const modalDesc = document.getElementById("modalDesc");
    const modalWhatsAppBtn = document.getElementById("modalWhatsAppBtn");
    const modalDots = document.getElementById("modalDots");
    const modalMedia = document.getElementById("modalMedia");
    const modalSizes = document.getElementById("modalSizes");
    const modalSpec = document.getElementById("modalSpec");
    const modalNote = document.getElementById("modalNote");

    let modalImages = [];
    let modalImageIndex = 0;

    function renderModalImage() {
        if (!modal || !modalImg) return;
        if (!modalImages.length) return;

        modalImg.src = modalImages[modalImageIndex];
        if (!modalDots) return;

        modalDots.innerHTML = "";
        if (modalImages.length > 1) {
            modalImages.forEach((_, idx) => {
                const dot = document.createElement("span");
                dot.className = "modal-dot" + (idx === modalImageIndex ? " active" : "");
                dot.onclick = () => {
                    modalImageIndex = idx;
                    renderModalImage();
                };
                modalDots.appendChild(dot);
            });
        }
    }

    window.prevModalImage = function () {
        if (!modalImages.length) return;
        modalImageIndex = (modalImageIndex - 1 + modalImages.length) % modalImages.length;
        renderModalImage();
    };

    window.nextModalImage = function () {
        if (!modalImages.length) return;
        modalImageIndex = (modalImageIndex + 1) % modalImages.length;
        renderModalImage();
    };

    
    function formatPriceForDisplay(raw) {
        if (raw === undefined || raw === null) return "";
        const numeric = String(raw).replace(/[^0-9]/g, "");
        if (!numeric) return "";
        return numeric.replace(/^0+/, "") || "0";
    }

    function renderPriceHTML(newRaw, oldRaw) {
        const newPrice = formatPriceForDisplay(newRaw);
        const oldPrice = formatPriceForDisplay(oldRaw);

        if (!newPrice && !oldPrice) return "";

        if (oldPrice && newPrice) {
            return `
                <span class="price-old">${oldPrice} RON</span>
                <span class="price-new">de la ${newPrice} RON</span>
            `;
        }

        if (newPrice) {
            return `<span class="price-new">de la ${newPrice} RON</span>`;
        }

        return "";
    }

    function openModalFromCard(card, preferredSize) {
        if (!modal) return;

        const title = card.dataset.title || card.querySelector(".product-name")?.textContent || "Buchet Flor Mellow";
        const desc = card.dataset.desc || card.querySelector(".product-desc")?.textContent || "";
        const note = card.dataset.note || "";

        if (modalTitle) modalTitle.textContent = title;
        modal.classList.toggle("is-soldout", card.classList.contains("is-soldout"));
        modal.classList.toggle("is-offer", card.classList.contains("is-offer"));
        if (modalNote) {
            modalNote.textContent = note;
            modalNote.style.display = note ? "block" : "none";
        }

        let variants = null;
        if (card.dataset.variants) {
            try { variants = JSON.parse(card.dataset.variants); } catch (e) { variants = null; }
        }

        function applyVariant(v, key) {
            modalImages = String(v.images || v.img || "")
                .split("|")
                .map((s) => s.trim())
                .filter(Boolean);
            modalImageIndex = 0;
            if (modalPrice) modalPrice.innerHTML = renderPriceHTML(v.price, v.old);
            if (modalDesc) modalDesc.textContent = v.desc || desc;
            if (modalSpec) {
                modalSpec.textContent = v.spec || "";
                modalSpec.style.display = v.spec ? "block" : "none";
            }
            if (modalSizes) {
                modalSizes.querySelectorAll(".modal-size").forEach((b) => {
                    b.classList.toggle("active", b.dataset.size === key);
                });
            }
            if (modalWhatsAppBtn) {
                modalWhatsAppBtn.onclick = () => {
                    window.startOrder({
                        title,
                        option: `${card.dataset.variantLabel || "mărimea"} ${key}`,
                        price: formatPriceForDisplay(v.price),
                        slug: card.dataset.slug || card.id,
                        img: modalImages[0],
                        opener: modalWhatsAppBtn,
                    });
                };
            }
            renderModalImage();
        }

        if (variants && modalSizes && Object.keys(variants).length) {
            const keys = Object.keys(variants);
            modalSizes.innerHTML = "";
            modalSizes.style.display = "flex";
            keys.forEach((key) => {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "modal-size";
                btn.dataset.size = key;
                btn.textContent = key;
                btn.onclick = () => applyVariant(variants[key], key);
                modalSizes.appendChild(btn);
            });
            const defaultKey = (preferredSize && variants[preferredSize]) ? preferredSize
                : (card.dataset.size && variants[card.dataset.size]) ? card.dataset.size : keys[0];
            applyVariant(variants[defaultKey], defaultKey);
        } else {
            if (modalSizes) modalSizes.style.display = "none";
            if (modalSpec) modalSpec.style.display = "none";

            const priceRaw = card.dataset.price || card.querySelector(".product-price")?.textContent || "";
            const oldPriceRaw = card.dataset.oldPrice || card.getAttribute("data-old-price") || "";
            const imagesAttr = card.dataset.images;
            const fallbackImg = card.dataset.img || card.querySelector("img")?.src || "";

            if (imagesAttr) {
                modalImages = imagesAttr.split("|").map((s) => s.trim()).filter(Boolean);
            } else if (fallbackImg) {
                modalImages = [fallbackImg];
            } else {
                modalImages = [];
            }
            modalImageIndex = 0;

            if (modalPrice) modalPrice.innerHTML = renderPriceHTML(priceRaw, oldPriceRaw);
            if (modalDesc) modalDesc.textContent = desc;
            if (modalWhatsAppBtn) {
                modalWhatsAppBtn.onclick = () => {
                    window.startOrder({
                        title,
                        option: "",
                        price: formatPriceForDisplay(priceRaw),
                        slug: card.dataset.slug || card.id,
                        img: modalImages[0],
                        opener: modalWhatsAppBtn,
                    });
                };
            }
            renderModalImage();
        }

        requestAnimationFrame(() => requestAnimationFrame(() => modal.classList.add("is-open")));

        const slug = card.dataset.slug || card.id;
        if (slug) history.pushState(null, "", "#" + slug);
    }

    window.closeModal = function () {
        if (!modal) return;
        modal.classList.remove("is-open");
        history.pushState(null, "", location.pathname + location.search);
    };

    if (modal) {
        modal.addEventListener("click", (e) => {
            if (e.target === modal) window.closeModal();
        });
    }

    
    function applyCardPriceRendering() {
        document.querySelectorAll(".product-card").forEach((card) => {
            const priceDiv = card.querySelector(".product-price");
            if (!priceDiv) return;

            const newRaw = card.dataset.price || "";
            const oldRaw = card.dataset.oldPrice || card.getAttribute("data-old-price") || "";

            // If the HTML already contains spans, leave it.
            if (priceDiv.querySelector(".price-new") || priceDiv.querySelector(".price-old")) return;

            const html = renderPriceHTML(newRaw, oldRaw);
            if (html) priceDiv.innerHTML = html;
        });
    }

    applyCardPriceRendering();

// Atașează modalul la toate cardurile de produs (index + catalog)
    const productCards = document.querySelectorAll(".product-card");
    productCards.forEach((card) => {
        card.addEventListener("click", (e) => {
            e.stopPropagation();
            openModalFromCard(card);
        });
        const btn = card.querySelector(".product-btn");
        if (btn) {
            btn.addEventListener("click", (e) => {
                e.stopPropagation();
                openModalFromCard(card);
            });
        }
    });

    // Auto-open modal din URL hash (ex: catalog.html#blush-teddy-buchet-bezele-cluj)
    const _initHash = window.location.hash.slice(1);
    if (_initHash) {
        let _hashCard = document.querySelector('[data-slug="' + _initHash + '"]') || document.getElementById(_initHash);
        let _hashSize = null;
        // link-uri vechi ale produselor comasate: data-slug-aliases="slug-vechi:MĂRIME,..."
        if (!_hashCard) {
            document.querySelectorAll(".product-card[data-slug-aliases]").forEach((c) => {
                c.dataset.slugAliases.split(",").forEach((pair) => {
                    const [slug, size] = pair.split(":").map((s) => s.trim());
                    if (!_hashCard && slug === _initHash) {
                        _hashCard = c;
                        _hashSize = size || null;
                    }
                });
            });
        }
        if (_hashCard && _hashCard.classList.contains("product-card")) openModalFromCard(_hashCard, _hashSize);
    }

    // ======================
    // Randomizare produse (index + catalog)
    // ======================
    (function randomizeProductCards() {
        const grids = document.querySelectorAll(".product-grid");
        grids.forEach((grid) => {
            const cards = Array.from(grid.querySelectorAll(".product-card"));
            if (cards.length <= 1) return;

            // shuffle doar produsele în stoc; cele cu stoc epuizat rămân mereu la final
            const shuffle = (list) => list
                .map((card) => ({ card, sort: Math.random() }))
                .sort((a, b) => a.sort - b.sort)
                .map((x) => x.card);
            const isSoldOut = (card) => card.classList.contains("is-soldout");
            const shuffled = shuffle(cards.filter((c) => !isSoldOut(c))).concat(shuffle(cards.filter(isSoldOut)));

            // reatașăm în DOM în noua ordine
            shuffled.forEach((card) => grid.appendChild(card));
        });
    })();

    // ======================
    // Product grid stagger
    // ======================
    (function initStagger() {
        const grids = document.querySelectorAll(".product-grid");
        const staggerObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                const cards = entry.target.querySelectorAll(".product-card");
                cards.forEach((card, i) => {
                    card.style.animationDelay = Math.min(i * 55, 400) + "ms";
                });
                entry.target.classList.add("stagger-ready");
                staggerObserver.unobserve(entry.target);
            });
        }, { threshold: 0.05 });
        grids.forEach((g) => staggerObserver.observe(g));
    })();

    // ======================
    // HERO slideshow
    // ======================
    (function initHeroSlideshow() {
        const heroImg = document.querySelector(".hero-card img");
        const heroDotsWrap = document.querySelector(".hero-dots");
        const heroQuoteEl = document.querySelector(".hero-floating strong");

        if (!heroImg || !heroImg.dataset.heroImages) return;

        const heroImages = heroImg.dataset.heroImages
            .split("|")
            .map((s) => s.trim())
            .filter(Boolean);

        if (!heroImages.length) return;

        const heroQuotes = [
            "„Nu doar flori, ci un desert care arată ca un buchet.”",
            "„Bezele moi, culori pastel și un buchet care se mănâncă până la ultima floare.”",
            "„Desertul care arată ca un buchet și rămâne în poze și în amintiri.”",
            "„Buchetul de care ți-e milă să te atingi… până îl guști.”",
        ];

        let heroIndex = 0;
        let heroTimer = null;
        let heroDots = [];

        function syncHeroDots() {
            if (!heroDots.length) return;
            heroDots.forEach((d, idx) => {
                d.classList.toggle("active", idx === heroIndex);
            });
        }

        function showHeroImage(newIndex) {
            if (!heroImages.length) return;

            newIndex = (newIndex + heroImages.length) % heroImages.length;
            if (newIndex === heroIndex) return;

            heroIndex = newIndex;
            const nextSrc = heroImages[heroIndex];

            heroImg.style.opacity = 0.2;
            setTimeout(() => {
                heroImg.src = nextSrc;
                if (heroQuoteEl && heroQuotes[heroIndex]) {
                    heroQuoteEl.textContent = heroQuotes[heroIndex];
                }
                heroImg.onload = () => {
                    heroImg.style.opacity = 1;
                };
            }, 250);

            syncHeroDots();
        }

        function startHeroAuto() {
            if (heroTimer) clearInterval(heroTimer);
            heroTimer = setInterval(() => {
                showHeroImage(heroIndex + 1);
            }, 7000);
        }

        // init
        heroImg.style.opacity = 1;
        heroImg.src = heroImages[0];
        heroIndex = 0;
        if (heroQuoteEl && heroQuotes[0]) {
            heroQuoteEl.textContent = heroQuotes[0];
        }

        if (heroDotsWrap) {
            heroDotsWrap.innerHTML = "";
            heroDots = heroImages.map((_, idx) => {
                const dot = document.createElement("span");
                dot.className = "hero-dot" + (idx === heroIndex ? " active" : "");
                dot.addEventListener("click", () => {
                    showHeroImage(idx);
                    startHeroAuto();
                });
                heroDotsWrap.appendChild(dot);
                return dot;
            });
        }

        startHeroAuto();

        // swipe pe mobil
        let touchStartX = null;

        heroImg.addEventListener(
            "touchstart",
            (e) => {
                if (!e.touches || !e.touches.length) return;
                touchStartX = e.touches[0].clientX;
            },
            { passive: true }
        );

        heroImg.addEventListener("touchend", (e) => {
            if (touchStartX === null) return;
            const touchEndX = e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientX : touchStartX;
            const deltaX = touchEndX - touchStartX;
            const THRESHOLD = 40;
            if (Math.abs(deltaX) > THRESHOLD) {
                if (deltaX < 0) {
                    showHeroImage(heroIndex + 1);
                } else {
                    showHeroImage(heroIndex - 1);
                }
                startHeroAuto();
            }
            touchStartX = null;
        });
    })();

    // ======================
    // ABOUT slideshow („Povestea noastră”)
    // ======================
    (function initAboutSlideshow() {
        const aboutSection = document.querySelector("#about");
        if (!aboutSection) return;

        const aboutImg = aboutSection.querySelector(".about-photo img");
        const aboutDotsWrap = aboutSection.querySelector(".about-dots");
        const aboutQuoteEl = aboutSection.querySelector(".about-floating strong");

        if (!aboutImg || !aboutImg.dataset.aboutImages) return;

        const aboutImages = aboutImg.dataset.aboutImages
            .split("|")
            .map((s) => s.trim())
            .filter(Boolean);

        if (!aboutImages.length) return;

        const aboutQuotes = [
            "„Fiecare floare din bezea e făcută manual, petală cu petală.”",
            "„Lucrăm în loturi mici, ca fiecare buchet să primească atenția lui.”",
            "„Ne inspirăm din florării, dar gândim totul ca un desert de împărțit.”",
            "„Pastel, comestibil și gândit pentru momentul tău.”",
            "„Buchetul tău începe de la o singură floare din bezea.”",
        ];

        let aboutIndex = 0;
        let aboutDots = [];

        function syncAboutDots() {
            if (!aboutDots.length) return;
            aboutDots.forEach((d, idx) => {
                d.classList.toggle("active", idx === aboutIndex);
            });
        }

        function showAboutImage(newIndex) {
            if (!aboutImages.length) return;

            newIndex = (newIndex + aboutImages.length) % aboutImages.length;
            if (newIndex === aboutIndex) return;

            aboutIndex = newIndex;
            const nextSrc = aboutImages[aboutIndex];

            aboutImg.style.opacity = 0;
            setTimeout(() => {
                aboutImg.src = nextSrc;
                if (aboutQuoteEl && aboutQuotes[aboutIndex]) {
                    aboutQuoteEl.textContent = aboutQuotes[aboutIndex];
                }
                aboutImg.onload = () => {
                    aboutImg.style.opacity = 1;
                };
            }, 250);

            syncAboutDots();
        }

        if (aboutDotsWrap) {
            aboutDotsWrap.innerHTML = "";
            aboutDots = aboutImages.map((_, idx) => {
                const dot = document.createElement("span");
                dot.className = "about-dot" + (idx === aboutIndex ? " active" : "");
                dot.addEventListener("click", () => {
                    showAboutImage(idx);
                });
                aboutDotsWrap.appendChild(dot);
                return dot;
            });
        }

        if (aboutQuoteEl && aboutQuotes[0]) {
            aboutQuoteEl.textContent = aboutQuotes[0];
        }

        // auto-rotate
        setInterval(() => showAboutImage(aboutIndex + 1), 7000);

        // swipe pe mobil în zona pozei
        let startX = null;
        const THRESHOLD = 40;

        aboutImg.addEventListener(
            "touchstart",
            (e) => {
                if (!e.touches || !e.touches.length) return;
                startX = e.touches[0].clientX;
            },
            { passive: true }
        );

        aboutImg.addEventListener("touchend", (e) => {
            if (startX === null) return;
            const endX = e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientX : startX;
            const delta = endX - startX;
            if (Math.abs(delta) > THRESHOLD) {
                if (delta < 0) {
                    showAboutImage(aboutIndex + 1);
                } else {
                    showAboutImage(aboutIndex - 1);
                }
            }
            startX = null;
        });
    })();

    // ======================
    // SWIPE pentru MODAL
    // ======================
    (function initModalSwipe() {
        if (!modalMedia) return;

        let startX = 0;
        let endX = 0;
        const THRESHOLD = 40;

        function onTouchStart(e) {
            if (!e.touches || !e.touches.length) return;
            startX = e.touches[0].clientX;
        }

        function onTouchEnd(e) {
            endX = e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientX : startX;
            const delta = endX - startX;
            if (Math.abs(delta) > THRESHOLD) {
                if (delta < 0) {
                    window.nextModalImage();
                } else {
                    window.prevModalImage();
                }
            }
            startX = 0;
            endX = 0;
        }

        modalMedia.addEventListener("touchstart", onTouchStart, { passive: true });
        modalMedia.addEventListener("touchend", onTouchEnd, { passive: true });
    })();
});
// ======================
// momente flor mellow - carousel-track
// ======================

document.addEventListener("DOMContentLoaded", function () {
    const track = document.querySelector(".mini-carousel-track");
    const prev = document.querySelector(".mini-prev");
    const next = document.querySelector(".mini-next");
    const wrap = document.querySelector(".mini-carousel-wrap");

    if (!track || !prev || !next || !wrap) return;

    // ia doar imaginile originale
    let items = Array.from(track.querySelectorAll("img"));
    const originalCount = items.length;
    if (originalCount === 0) return;

    // DUBLĂM imaginile pentru efect de bandă rulantă infinită
    items.forEach((img) => {
        const clone = img.cloneNode(true);
        clone.setAttribute("data-clone", "true");
        track.appendChild(clone);
    });

    // actualizăm lista după clonare
    items = Array.from(track.querySelectorAll("img"));

    let rafId = null;
    let inView = false; // caruselul e pe ecran (sau aproape)
    let held = false; // mouse-ul e deasupra / degetul pe carusel
    let autoSpeed = 0.75; // pixeli per frame (~15px/sec la 60fps)

    function getLoopWidth() {
        // jumătate din scrollWidth = lățimea setului original
        return track.scrollWidth / 2;
    }

    // autoplay: mișcare constantă spre dreapta, fără să atingem capătul real
    function startAuto() {
        if (rafId !== null || !inView || held) return;

        function step() {
            const loopWidth = getLoopWidth();

            if (loopWidth > 0) {
                track.scrollLeft += autoSpeed;

                // când depășim lățimea setului original, revenim înapoi cu exact acea lățime
                if (track.scrollLeft >= loopWidth) {
                    track.scrollLeft -= loopWidth;
                }
            }

            rafId = requestAnimationFrame(step);
        }

        rafId = requestAnimationFrame(step);
    }

    function stopAuto() {
        if (rafId !== null) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
    }

    // săgeți: mută cu un "card" original, nu cu clone
    function scrollOneCard(direction) {
        const first = items[0];
        const rect = first.getBoundingClientRect();
        const style = window.getComputedStyle(track);
        const gap = parseFloat(style.gap || "0");
        const step = rect.width + gap;

        track.scrollBy({
            left: direction * step,
            behavior: "smooth",
        });
    }

    next.addEventListener("click", () => {
        stopAuto();
        scrollOneCard(1);
        setTimeout(startAuto, 3000);
    });

    prev.addEventListener("click", () => {
        stopAuto();
        scrollOneCard(-1);
        setTimeout(startAuto, 3000);
    });

    // pauză autoplay când user-ul interacționează (hover / touch)
    function hold() {
        held = true;
        stopAuto();
    }

    function release() {
        held = false;
        startAuto();
    }

    wrap.addEventListener("mouseenter", hold);
    wrap.addEventListener("mouseleave", release);
    wrap.addEventListener("touchstart", hold, { passive: true });
    wrap.addEventListener("touchend", release);

    // Pozele (data-src) se descarcă abia când caruselul se apropie de ecran,
    // iar autoplay-ul merge doar cât timp caruselul e pe ecran (sau aproape).
    function loadImages() {
        track.querySelectorAll("img[data-src]").forEach((img) => {
            img.src = img.getAttribute("data-src");
            img.removeAttribute("data-src");
        });
    }

    if (!("IntersectionObserver" in window)) {
        loadImages();
        inView = true;
        startAuto();
        return;
    }

    new IntersectionObserver((entries) => {
        inView = entries[entries.length - 1].isIntersecting;
        if (inView) {
            loadImages();
            startAuto();
        } else {
            stopAuto();
        }
    }, { rootMargin: "600px 0px" }).observe(wrap);
});

// ======================
// Custom cursor (desktop) - pe toate paginile, independent de carusel
// ======================
document.addEventListener("DOMContentLoaded", function () {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const dot = document.getElementById("cursorDot");
    const ring = document.getElementById("cursorRing");
    if (!dot || !ring) return;

    const hoverTargets = "a, button, .product-card, [role='button'], label";
    let ringX = 0, ringY = 0;
    let dotX = 0, dotY = 0;
    let started = false;

    function animateRing() {
        ringX += (dotX - ringX) * 0.15;
        ringY += (dotY - ringY) * 0.15;
        ring.style.left = ringX + "px";
        ring.style.top = ringY + "px";
        requestAnimationFrame(animateRing);
    }

    document.addEventListener("mousemove", (e) => {
        dotX = e.clientX;
        dotY = e.clientY;
        dot.style.left = dotX + "px";
        dot.style.top = dotY + "px";

        if (!started) {
            started = true;
            ringX = dotX;
            ringY = dotY;
            animateRing();
            // abia acum ascundem mouse-ul normal (vezi .has-cursor in style.css)
            document.documentElement.classList.add("has-cursor");
        }
    });

    document.addEventListener("mouseover", (e) => {
        if (e.target.closest(hoverTargets)) ring.classList.add("is-hovering");
    });
    document.addEventListener("mouseout", (e) => {
        if (e.target.closest(hoverTargets)) ring.classList.remove("is-hovering");
    });
});
