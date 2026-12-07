"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { useTheme } from "@/lib/theme/ThemeContext";
import type { RentalItem, RentalCategory } from "@/lib/db/rental-items";
import type { GalleryPhoto, EventType } from "@/lib/db/gallery";
import type { PhotoboothPackage } from "@/lib/db/photobooth";
import type { HeroImage } from "@/lib/db/hero-images";
import type { PhotoboothVideo } from "@/lib/db/photobooth-videos";
import {
  captureLeadEmail,
  submitRentalOrder,
  submitFullSetupRequest,
  submitPhotoboothBooking,
  type CartLine,
} from "@/lib/actions/orders";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const RENTAL_CATEGORIES: RentalCategory[] = ["tables", "balloons", "backdrops", "decor", "rentals"];
const GALLERY_TYPES: EventType[] = ["wedding", "birthday", "sweet16", "babyshower", "baptism"];

type DsInstance = { uid: string; itemId: string; x: number; y: number; z: number; size: number };
const DS_ITEM_DEFAULT_SIZE = 70;
const DS_ITEM_MIN_SIZE = 32;
const DS_ITEM_MAX_SIZE = 220;
type CheckoutSource = "rentals" | "design-studio";

// Design Studio (simulador onde a cliente monta o mockup) está ARQUIVADO por enquanto:
// a Michelle quer refazer com calma antes de mostrar de novo (dez/2026). O código fica
// intacto; para reativar, troque para true (volta a seção e o link do menu).
const DESIGN_STUDIO_ENABLED = false;

export default function SitePage({
  rentalItems,
  galleryPhotos,
  photoboothPackages,
  heroImages,
  photoboothVideos,
}: {
  rentalItems: RentalItem[];
  galleryPhotos: GalleryPhoto[];
  photoboothPackages: PhotoboothPackage[];
  heroImages: HeroImage[];
  photoboothVideos: PhotoboothVideo[];
}) {
  const { locale, setLocale, t } = useLocale();
  const { theme, toggleTheme } = useTheme();
  const [, startTransition] = useTransition();

  const [navOpen, setNavOpen] = useState(false);
  const [year, setYear] = useState("");
  useEffect(() => setYear(String(new Date().getFullYear())), []);

  /* ---------- HERO SLIDESHOW ---------- */
  const [heroIndex, setHeroIndex] = useState(0);
  useEffect(() => {
    if (heroImages.length < 2) return;
    const id = setInterval(() => setHeroIndex((i) => (i + 1) % heroImages.length), 5000);
    return () => clearInterval(id);
  }, [heroImages.length]);

  /* ---------- PHOTOBOOTH VIDEO PLAYLIST ---------- */
  const [pbVideoIndex, setPbVideoIndex] = useState(0);
  const [pbMuted, setPbMuted] = useState(true);

  /* ---------- RENTALS ---------- */
  const [rentalFilter, setRentalFilter] = useState<"all" | RentalCategory>("all");
  const [rentalSearch, setRentalSearch] = useState("");
  const filteredRentals = useMemo(() => {
    let items = rentalItems;
    if (rentalFilter !== "all") items = items.filter((i) => i.category === rentalFilter);
    const q = rentalSearch.trim().toLowerCase();
    if (q) {
      items = items.filter(
        (i) =>
          i.name[locale].toLowerCase().includes(q) ||
          i.description[locale].toLowerCase().includes(q)
      );
    }
    return items;
  }, [rentalItems, rentalFilter, rentalSearch, locale]);

  /* ---------- QUOTE CART (rentals) ---------- */
  const [cart, setCart] = useState<Map<string, RentalItem>>(new Map());
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [leadOrderId, setLeadOrderId] = useState<string | null>(null);
  const [leadEmail, setLeadEmail] = useState("");

  function toggleCartItem(item: RentalItem) {
    setCart((prev) => {
      const next = new Map(prev);
      if (next.has(item.id)) next.delete(item.id);
      else next.set(item.id, item);
      return next;
    });
  }

  function captureEarlyEmail(type: "rental_checkout" | "design_studio_quote" | "photobooth_booking" | "full_setup_request", email: string, items?: CartLine[], total?: number) {
    if (!EMAIL_RE.test(email) || leadOrderId) return;
    startTransition(async () => {
      const id = await captureLeadEmail({ type, email, locale, items, total });
      setLeadOrderId(id);
    });
  }

  /* ---------- DESIGN STUDIO ---------- */
  const [dsScene, setDsScene] = useState<"indoor" | "outdoor">("indoor");
  const [dsInstances, setDsInstances] = useState<DsInstance[]>([]);
  const [dsSelectedUid, setDsSelectedUid] = useState<string | null>(null);
  const dsZ = useRef(1);
  const dsCanvasRef = useRef<HTMLDivElement>(null);

  function addDsInstance(itemId: string) {
    const n = dsInstances.length;
    const x = 30 + (n % 5) * 10 + (Math.floor(n / 5) % 2) * 5;
    const y = 25 + (Math.floor(n / 5) * 14) % 55;
    dsZ.current += 1;
    const uid = "i" + Math.random().toString(36).slice(2, 9);
    setDsInstances((prev) => [...prev, { uid, itemId, x, y, z: dsZ.current, size: DS_ITEM_DEFAULT_SIZE }]);
    setDsSelectedUid(uid);
  }
  function removeDsInstance(uid: string) {
    setDsInstances((prev) => prev.filter((i) => i.uid !== uid));
    setDsSelectedUid((cur) => (cur === uid ? null : cur));
  }
  function resizeDsInstance(uid: string, delta: number) {
    setDsInstances((prev) =>
      prev.map((i) =>
        i.uid === uid
          ? { ...i, size: Math.max(DS_ITEM_MIN_SIZE, Math.min(DS_ITEM_MAX_SIZE, i.size + delta)) }
          : i
      )
    );
  }
  function dragDsInstance(uid: string, e: React.PointerEvent<HTMLDivElement>) {
    e.stopPropagation();
    setDsSelectedUid(uid);
    const canvas = dsCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const inst = dsInstances.find((i) => i.uid === uid);
    if (!inst) return;
    const startLeft = inst.x;
    const startTop = inst.y;
    dsZ.current += 1;
    const z = dsZ.current;
    function onMove(ev: PointerEvent) {
      const dx = ((ev.clientX - startX) / rect.width) * 100;
      const dy = ((ev.clientY - startY) / rect.height) * 100;
      const x = Math.max(3, Math.min(97, startLeft + dx));
      const y = Math.max(3, Math.min(97, startTop + dy));
      setDsInstances((prev) => prev.map((i) => (i.uid === uid ? { ...i, x, y, z } : i)));
    }
    function onUp() {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  function dsCartGroups(): { item: RentalItem; qty: number }[] {
    const counts = new Map<string, number>();
    dsInstances.forEach((i) => counts.set(i.itemId, (counts.get(i.itemId) ?? 0) + 1));
    return Array.from(counts.entries())
      .map(([id, qty]) => ({ item: rentalItems.find((i) => i.id === id), qty }))
      .filter((g): g is { item: RentalItem; qty: number } => !!g.item);
  }
  const [dsModalOpen, setDsModalOpen] = useState(false);

  /* ---------- SHARED CHECKOUT (rentals + design studio) ---------- */
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutSource, setCheckoutSource] = useState<CheckoutSource>("rentals");
  const [checkoutSuccess, setCheckoutSuccess] = useState(false);
  const [checkoutError, setCheckoutError] = useState(false);
  const [checkoutSubmitting, setCheckoutSubmitting] = useState(false);
  const checkoutRefs = {
    name: useRef<HTMLInputElement>(null),
    address: useRef<HTMLInputElement>(null),
    date: useRef<HTMLInputElement>(null),
    location: useRef<HTMLInputElement>(null),
    phone: useRef<HTMLInputElement>(null),
    email: useRef<HTMLInputElement>(null),
  };

  function checkoutGroupsFor(source: CheckoutSource) {
    if (source === "design-studio") return dsCartGroups();
    return Array.from(cart.values()).map((item) => ({ item, qty: 1 }));
  }
  function openCheckout(source: CheckoutSource) {
    setCheckoutSource(source);
    setCheckoutSuccess(false);
    setCheckoutError(false);
    setCheckoutOpen(true);
  }

  async function handleCheckoutSubmit() {
    const name = checkoutRefs.name.current?.value.trim() ?? "";
    const address = checkoutRefs.address.current?.value.trim() ?? "";
    const date = checkoutRefs.date.current?.value ?? "";
    const location = checkoutRefs.location.current?.value.trim() ?? "";
    const phone = checkoutRefs.phone.current?.value.trim() ?? "";
    const email = checkoutRefs.email.current?.value.trim() ?? "";
    const valid = name && address && date && location && phone && EMAIL_RE.test(email);
    if (!valid) {
      setCheckoutError(true);
      return;
    }
    setCheckoutError(false);
    setCheckoutSubmitting(true);
    const groups = checkoutGroupsFor(checkoutSource);
    const items: CartLine[] = groups.map(({ item, qty }) => ({
      item_id: item.id,
      name: item.name[locale],
      qty,
      price: item.price,
    }));
    const type = checkoutSource === "design-studio" ? "design_studio_quote" : "rental_checkout";
    await submitRentalOrder({ leadOrderId, type, name, address, date, location, phone, email, items, locale });
    setCheckoutSubmitting(false);
    setCheckoutSuccess(true);
    setLeadOrderId(null);
    if (checkoutSource === "design-studio") setDsModalOpen(false);
  }

  /* ---------- FULL SETUP REQUEST ---------- */
  const [teamOpen, setTeamOpen] = useState(false);
  const [teamSuccess, setTeamSuccess] = useState(false);
  const [teamError, setTeamError] = useState(false);
  const [teamSubmitting, setTeamSubmitting] = useState(false);
  const teamRefs = {
    name: useRef<HTMLInputElement>(null),
    date: useRef<HTMLInputElement>(null),
    location: useRef<HTMLInputElement>(null),
    phone: useRef<HTMLInputElement>(null),
    email: useRef<HTMLInputElement>(null),
    eventTime: useRef<HTMLInputElement>(null),
    setupTime: useRef<HTMLInputElement>(null),
  };
  function openTeamModal() {
    setTeamSuccess(false);
    setTeamError(false);
    setTeamOpen(true);
  }
  async function handleTeamSubmit() {
    const name = teamRefs.name.current?.value.trim() ?? "";
    const date = teamRefs.date.current?.value ?? "";
    const location = teamRefs.location.current?.value.trim() ?? "";
    const phone = teamRefs.phone.current?.value.trim() ?? "";
    const email = teamRefs.email.current?.value.trim() ?? "";
    const eventTime = teamRefs.eventTime.current?.value ?? "";
    const setupTime = teamRefs.setupTime.current?.value ?? "";
    const valid = name && date && location && phone && EMAIL_RE.test(email) && eventTime && setupTime;
    if (!valid) {
      setTeamError(true);
      return;
    }
    setTeamError(false);
    setTeamSubmitting(true);
    await submitFullSetupRequest({ leadOrderId, name, date, location, phone, email, eventTime, setupTime, locale });
    setTeamSubmitting(false);
    setTeamSuccess(true);
    setLeadOrderId(null);
  }

  /* ---------- PHOTOBOOTH BOOKING ---------- */
  const [pbOpen, setPbOpen] = useState(false);
  const [pbSuccess, setPbSuccess] = useState(false);
  const [pbError, setPbError] = useState(false);
  const [pbSubmitting, setPbSubmitting] = useState(false);
  const [pbSelectedPkg, setPbSelectedPkg] = useState<string | null>(photoboothPackages[0]?.id ?? null);
  const pbRefs = {
    name: useRef<HTMLInputElement>(null),
    date: useRef<HTMLInputElement>(null),
    location: useRef<HTMLInputElement>(null),
    phone: useRef<HTMLInputElement>(null),
    email: useRef<HTMLInputElement>(null),
    eventTime: useRef<HTMLInputElement>(null),
    setupTime: useRef<HTMLInputElement>(null),
  };
  function openPbModal() {
    setPbSelectedPkg(photoboothPackages[0]?.id ?? null);
    setPbSuccess(false);
    setPbError(false);
    setPbOpen(true);
  }
  async function handlePbSubmit() {
    const pkg = photoboothPackages.find((p) => p.id === pbSelectedPkg);
    const name = pbRefs.name.current?.value.trim() ?? "";
    const date = pbRefs.date.current?.value ?? "";
    const location = pbRefs.location.current?.value.trim() ?? "";
    const phone = pbRefs.phone.current?.value.trim() ?? "";
    const email = pbRefs.email.current?.value.trim() ?? "";
    const eventTime = pbRefs.eventTime.current?.value ?? "";
    const setupTime = pbRefs.setupTime.current?.value ?? "";
    const valid = pkg && name && date && location && phone && EMAIL_RE.test(email) && eventTime && setupTime;
    if (!valid) {
      setPbError(true);
      return;
    }
    setPbError(false);
    setPbSubmitting(true);
    await submitPhotoboothBooking({
      leadOrderId,
      name,
      date,
      location,
      phone,
      email,
      eventTime,
      setupTime,
      packageId: pkg.id,
      packageName: pkg.name,
      total: pkg.price,
      locale,
    });
    setPbSubmitting(false);
    setPbSuccess(true);
    setLeadOrderId(null);
  }

  /* ---------- GALLERY + LIGHTBOX ---------- */
  const [galleryFilter, setGalleryFilter] = useState<"all" | EventType>("all");
  const filteredGallery =
    galleryFilter === "all" ? galleryPhotos : galleryPhotos.filter((g) => g.event_type === galleryFilter);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const lightbox =
    lightboxIndex !== null && filteredGallery[lightboxIndex] ? filteredGallery[lightboxIndex] : null;

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setLightboxIndex(null);
        setDrawerOpen(false);
      }
      if (lightboxIndex === null || filteredGallery.length === 0) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        setLightboxIndex((i) => (i === null ? null : (i + 1) % filteredGallery.length));
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setLightboxIndex((i) => (i === null ? null : (i - 1 + filteredGallery.length) % filteredGallery.length));
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxIndex, filteredGallery]);

  const mailtoContact = `mailto:partywithmii@gmail.com?subject=${encodeURIComponent("Party inquiry")}`;
  const mapSrc =
    "https://maps.google.com/maps?q=" + encodeURIComponent("1 Ace St, Fall River, MA 02720") + "&output=embed";

  return (
    <>
      <header className="site">
        <div className="wrap nav">
          <Link href="#top" className="logo">
            <Image src="/images/logo-light.png" alt="" width={38} height={38} className="logo-mark logo-mark-light" />
            <Image src="/images/logo-dark.png" alt="" width={38} height={38} className="logo-mark logo-mark-dark" />
            Party with <span className="script">Mi</span>
          </Link>
          <nav>
            <ul className={`nav-links${navOpen ? " open" : ""}`}>
              <li><a href="#rentals" onClick={() => setNavOpen(false)}>{t("nav.rentals")}</a></li>
              {DESIGN_STUDIO_ENABLED && (
                <li><a href="#design-studio" onClick={() => setNavOpen(false)}>{t("nav.designstudio")}</a></li>
              )}
              <li><a href="#gallery" onClick={() => setNavOpen(false)}>{t("nav.gallery")}</a></li>
              <li><a href="#photobooth" onClick={() => setNavOpen(false)}>{t("nav.photobooth")}</a></li>
              <li><a href="#full-setup" onClick={() => setNavOpen(false)}>{t("nav.fullsetup")}</a></li>
              <li><a href="#visit" onClick={() => setNavOpen(false)}>{t("nav.visitus")}</a></li>
              <li><a href="#contact" className="btn btn-primary btn-sm" onClick={() => setNavOpen(false)}>{t("nav.cta")}</a></li>
            </ul>
          </nav>
          <div className="nav-actions">
            <div className="lang-switch">
              {(["en", "pt", "es"] as const).map((l) => (
                <button key={l} className={`lang-btn${locale === l ? " active" : ""}`} onClick={() => setLocale(l)} aria-label={l}>
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
            <button className="theme-toggle" aria-label="Toggle theme" onClick={toggleTheme}>
              {theme === "dark" ? "☀️" : "🌙"}
            </button>
            <button className="burger" aria-label="Open menu" onClick={() => setNavOpen((o) => !o)}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* ================= HERO ================= */}
        <section className="hero">
          <div className="wrap hero-grid">
            <div>
              <p className="eyebrow">Massachusetts · Rhode Island · Connecticut · New Hampshire</p>
              <h1 dangerouslySetInnerHTML={{ __html: t("hero.h1") }} />
              <p className="lede">{t("hero.lede")}</p>
              <div className="hero-ctas">
                <a href="#rentals" className="btn btn-primary">{t("hero.cta1")}</a>
                <a href="#full-setup" className="btn btn-ghost">{t("hero.cta2")}</a>
              </div>
              <div className="hero-meta">
                <div dangerouslySetInnerHTML={{ __html: t("hero.stat1") }} />
                <div dangerouslySetInnerHTML={{ __html: t("hero.stat2") }} />
                <div dangerouslySetInnerHTML={{ __html: t("hero.stat3") }} />
              </div>
            </div>
            <div className="hero-art" aria-hidden="true">
              {heroImages.length > 0 ? (
                heroImages.map((img, i) => (
                  <div
                    key={img.id}
                    className="hero-slide"
                    style={{
                      backgroundImage: `url(${img.image_url})`,
                      opacity: i === heroIndex ? 1 : 0,
                    }}
                  />
                ))
              ) : (
                <>
                  <div className="ring r1" />
                  <div className="ring r2" />
                </>
              )}
            </div>
          </div>
        </section>

        {/* ================= RENTALS ================= */}
        <section id="rentals" className="section-alt">
          <div className="wrap">
            <div className="section-head">
              <p className="eyebrow">{t("rentals.eyebrow")}</p>
              <h2>{t("rentals.h2")}</h2>
              <p>{t("rentals.p")}</p>
            </div>

            <div className="search-box">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" /><path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
              <input
                type="text"
                value={rentalSearch}
                onChange={(e) => setRentalSearch(e.target.value)}
                placeholder={t("rentals.searchPlaceholder")}
              />
            </div>

            <div className="filters">
              <button className={`filter-pill${rentalFilter === "all" ? " active" : ""}`} onClick={() => setRentalFilter("all")}>
                {t("filters.all")}
              </button>
              {RENTAL_CATEGORIES.map((c) => (
                <button key={c} className={`filter-pill${rentalFilter === c ? " active" : ""}`} onClick={() => setRentalFilter(c)}>
                  {t("filters." + c)}
                </button>
              ))}
            </div>

            {filteredRentals.length === 0 ? (
              <p className="search-empty">{t("rentals.searchEmpty")}</p>
            ) : (
              <div className="rental-grid">
                {filteredRentals.map((item) => {
                  const inCart = cart.has(item.id);
                  return (
                    <article className="rental-card" key={item.id}>
                      <div
                        className="rental-thumb"
                        style={
                          item.photo_url
                            ? { backgroundImage: `url(${item.photo_url})`, backgroundSize: "cover", backgroundPosition: "center" }
                            : { background: "linear-gradient(150deg, var(--blue-haze), var(--lunar-glow) 70%)" }
                        }
                      >
                        <span className="tag">{t("filters." + item.category)}</span>
                        {!item.photo_url && <span>{item.icon}</span>}
                      </div>
                      <div className="rental-body">
                        <h3>{item.name[locale]}</h3>
                        <p className="rental-price">${item.price}</p>
                        <p className="rental-desc">{item.description[locale]}</p>
                        <button className={`add-btn${inCart ? " added" : ""}`} onClick={() => toggleCartItem(item)}>
                          {inCart ? t("quote.addedBtn") : t("quote.addBtn")}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
            <p className="placeholder-note">{t("rentals.note")}</p>
          </div>
        </section>

        {/* ================= DESIGN STUDIO (arquivado: ver DESIGN_STUDIO_ENABLED) ================= */}
        {DESIGN_STUDIO_ENABLED && (
        <section id="design-studio" className="section-alt">
          <div className="wrap">
            <div className="section-head">
              <p className="eyebrow">{t("ds.eyebrow")}</p>
              <h2>{t("ds.h2")}</h2>
              <p>{t("ds.p")}</p>
              <p className="ds-hint">{t("ds.hint")}</p>
            </div>

            <div className="filters ds-scene-toggle">
              <button className={`filter-pill${dsScene === "indoor" ? " active" : ""}`} onClick={() => setDsScene("indoor")}>{t("ds.sceneIndoor")}</button>
              <button className={`filter-pill${dsScene === "outdoor" ? " active" : ""}`} onClick={() => setDsScene("outdoor")}>{t("ds.sceneOutdoor")}</button>
            </div>

            <div className="ds-layout">
              <div
                className={`ds-canvas scene-${dsScene}`}
                ref={dsCanvasRef}
                onPointerDown={() => setDsSelectedUid(null)}
              >
                {dsInstances.length === 0 && (
                  <div className="ds-empty"><span>{t("ds.empty")}</span></div>
                )}
                <div className="ds-watermark" aria-hidden="true">
                  {Array.from({ length: 7 }).map((_, i) => (
                    <div className="ds-wm-row" style={{ top: `${i * 16 - 8}%` }} key={i}>
                      {(t("ds.watermarkText") + "   ").repeat(6)}
                    </div>
                  ))}
                </div>
                {dsInstances.map((inst) => {
                  const item = rentalItems.find((i) => i.id === inst.itemId);
                  if (!item) return null;
                  const photo = item.photo_url_transparent ?? item.photo_url;
                  const selected = inst.uid === dsSelectedUid;
                  return (
                    <div
                      key={inst.uid}
                      className={`ds-item${photo ? " ds-item-photo" : ""}${selected ? " selected" : ""}`}
                      style={{
                        left: inst.x + "%",
                        top: inst.y + "%",
                        zIndex: inst.z,
                        width: inst.size,
                        height: inst.size,
                        marginLeft: -inst.size / 2,
                        marginTop: -inst.size / 2,
                        fontSize: photo ? undefined : Math.round(inst.size * 0.42),
                      }}
                      onPointerDown={(e) => dragDsInstance(inst.uid, e)}
                    >
                      {photo ? (
                        <img src={photo} alt="" draggable={false} />
                      ) : (
                        item.icon
                      )}
                      <span className="ds-item-label">{item.name[locale]}</span>
                      {selected && (
                        <div className="ds-item-controls" onPointerDown={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            className="ds-resize"
                            aria-label="Smaller"
                            onClick={() => resizeDsInstance(inst.uid, -12)}
                          >
                            −
                          </button>
                          <button
                            type="button"
                            className="ds-resize"
                            aria-label="Bigger"
                            onClick={() => resizeDsInstance(inst.uid, 12)}
                          >
                            +
                          </button>
                          <button
                            type="button"
                            className="ds-remove"
                            aria-label="Remove"
                            onClick={() => removeDsInstance(inst.uid)}
                          >
                            ×
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="ds-palette">
                {rentalItems.map((item) => {
                  const photo = item.photo_url_transparent ?? item.photo_url;
                  return (
                    <button key={item.id} className="ds-palette-item" type="button" onClick={() => addDsInstance(item.id)}>
                      {photo ? (
                        <img className="ds-palette-photo" src={photo} alt="" />
                      ) : (
                        <span className="ds-palette-icon">{item.icon}</span>
                      )}
                      <span className="ds-palette-name">{item.name[locale]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="ds-controls">
              <p className="ds-count"><strong>{dsInstances.length}</strong> {t("ds.count")}</p>
              <div className="ds-buttons">
                <button className="btn btn-ghost btn-sm" onClick={() => { setDsInstances([]); setDsSelectedUid(null); }}>{t("ds.clearBtn")}</button>
                <button className="btn btn-primary btn-sm" disabled={dsInstances.length === 0} onClick={() => setDsModalOpen(true)}>
                  {t("ds.sendBtn")}
                </button>
              </div>
            </div>
          </div>
        </section>
        )}

        {/* ================= GALLERY ================= */}
        <section id="gallery">
          <div className="wrap">
            <div className="section-head">
              <p className="eyebrow">{t("gallery.eyebrow")}</p>
              <h2>{t("gallery.h2")}</h2>
              <p>{t("gallery.p")}</p>
            </div>
            <div className="filters">
              <button className={`filter-pill${galleryFilter === "all" ? " active" : ""}`} onClick={() => setGalleryFilter("all")}>{t("filters.all")}</button>
              {GALLERY_TYPES.map((g) => (
                <button key={g} className={`filter-pill${galleryFilter === g ? " active" : ""}`} onClick={() => setGalleryFilter(g)}>{t("filters." + g)}</button>
              ))}
            </div>
            {filteredGallery.length === 0 ? (
              <p className="search-empty">{t("gallery.empty")}</p>
            ) : (
              <div className="gallery-grid">
                {filteredGallery.map((photo, i) => (
                  <div className="gallery-item" key={photo.id} onClick={() => setLightboxIndex(i)}>
                    <div className="ph" style={{ height: 220, backgroundImage: `url(${photo.image_url})`, backgroundSize: "cover", backgroundPosition: "center" }}>
                      {photo.caption && <span className="cap">{photo.caption}</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ================= PHOTOBOOTH ================= */}
        <section id="photobooth" className="section-alt">
          <div className="wrap">
            <div className="pb-wrap">
              <div className="pb-visual">
                {photoboothVideos.length > 0 ? (
                  <>
                    <video
                      key={photoboothVideos[pbVideoIndex].id}
                      className="pb-video"
                      src={photoboothVideos[pbVideoIndex].video_url}
                      autoPlay
                      muted={pbMuted}
                      playsInline
                      onEnded={() =>
                        setPbVideoIndex((i) => (i + 1) % photoboothVideos.length)
                      }
                    />
                    <button
                      className="pb-mute-btn"
                      type="button"
                      aria-label={pbMuted ? t("pb.unmute") : t("pb.mute")}
                      onClick={() => setPbMuted((m) => !m)}
                    >
                      {pbMuted ? "🔇" : "🔊"}
                    </button>
                  </>
                ) : (
                  <div className="pb-ring" aria-hidden="true">
                    <div className="dot" style={{ top: "6%", left: "48%" }} />
                    <div className="dot" style={{ top: "50%", left: "92%" }} />
                    <div className="dot" style={{ top: "88%", left: "48%" }} />
                    <div className="dot" style={{ top: "50%", left: "4%" }} />
                  </div>
                )}
              </div>
              <div>
                <p className="eyebrow">{t("pb.eyebrow")}</p>
                <h2>{t("pb.h2")}</h2>
                <p>{t("pb.p")}</p>
                <ul className="pb-feats">
                  <li dangerouslySetInnerHTML={{ __html: t("pb.feat1") }} />
                  <li dangerouslySetInnerHTML={{ __html: t("pb.feat2") }} />
                  <li>{t("pb.feat3")}</li>
                  <li>{t("pb.feat4")}</li>
                </ul>
              </div>
            </div>

            <div className="pkg-grid">
              {photoboothPackages.map((pkg, idx) => (
                <div className={`pkg-card${idx === 0 ? " featured" : ""}`} key={pkg.id}>
                  <p className="pkg-name">{pkg.name}</p>
                  <p className="pkg-price">${pkg.price}</p>
                  <ul>
                    {pkg.features.map((f, i) => (
                      <li key={i}>{f[locale]}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div className="pb-book-cta">
              <button className="btn btn-primary" onClick={openPbModal}>{t("pb.bookBtn")}</button>
            </div>
            <p className="placeholder-note">{t("pb.note")}</p>
          </div>
        </section>

        {/* ================= FULL SETUP ================= */}
        <section id="full-setup">
          <div className="wrap">
            <div className="section-head">
              <p className="eyebrow">{t("fs.eyebrow")}</p>
              <h2>{t("fs.h2")}</h2>
              <p>{t("fs.p")}</p>
            </div>
            <div className="pillars">
              <div className="pillar">
                <span className="num">i.</span>
                <h3>{t("fs.pillar1title")}</h3>
                <p>{t("fs.pillar1desc")}</p>
              </div>
              <div className="pillar">
                <span className="num">ii.</span>
                <h3>{t("fs.pillar2title")}</h3>
                <p>{t("fs.pillar2desc")}</p>
              </div>
              <div className="pillar">
                <span className="num">iii.</span>
                <h3>{t("fs.pillar3title")}</h3>
                <p>{t("fs.pillar3desc")}</p>
              </div>
            </div>
            <div className="fs-quote-cta">
              <p>{t("fs.quoteP")}</p>
              <button className="btn btn-primary" onClick={openTeamModal}>{t("nav.cta")}</button>
            </div>
          </div>
        </section>

        {/* ================= VISIT US ================= */}
        <section id="visit" className="section-alt">
          <div className="wrap">
            <div className="section-head">
              <p className="eyebrow">{t("visit.eyebrow")}</p>
              <h2>{t("visit.h2")}</h2>
              <p>{t("visit.p")}</p>
            </div>
            <div className="visit-wrap">
              <div className="visit-map">
                <iframe src={mapSrc} loading="lazy" title="Party with Mi — warehouse location" />
              </div>
              <div className="visit-info">
                <p className="visit-address">1 Ace St, Fall River, MA 02720</p>
                <div className="visit-ctas">
                  <a className="btn btn-ghost" href="https://g.page/r/CcUVEkBP0QyqEBM/review" target="_blank" rel="noopener">
                    {t("visit.reviewBtn")}
                  </a>
                  <a className="btn btn-primary" href="https://maps.google.com/?q=1+Ace+St,+Fall+River,+MA+02720" target="_blank" rel="noopener">
                    {t("visit.directionsBtn")}
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= CONTACT ================= */}
        <section id="contact">
          <div className="contact">
            <p className="eyebrow" style={{ color: "var(--blue-haze)" }}>{t("contact.eyebrow")}</p>
            <h2>{t("contact.h2")}</h2>
            <p>{t("contact.p")}</p>
            <div className="hero-ctas">
              <a href={mailtoContact} className="btn btn-primary">{t("contact.emailBtn")}</a>
              <a href="https://instagram.com/partywithmii" target="_blank" rel="noopener" className="btn btn-ghost" style={{ borderColor: "#4b4234", color: "var(--lunar-glow)" }}>
                {t("contact.igBtn")}
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="site">
        <div>© {year} Party with Mi. {t("footer.rights")}</div>
        <div className="foot-cols">
          <a href="mailto:partywithmii@gmail.com">partywithmii@gmail.com</a>
          <a href="https://instagram.com/partywithmii" target="_blank" rel="noopener">Instagram</a>
          <span>MA · RI · CT · NH</span>
        </div>
      </footer>

      {/* ================= QUOTE DRAWER (FAB) ================= */}
      <button className="quote-fab" aria-label="Open quote list" onClick={() => setDrawerOpen((o) => !o)}>
        🧾 <span>{t("quote.fabLabel")}</span> <span className="count">{cart.size}</span>
      </button>
      <div className={`quote-drawer${drawerOpen ? " open" : ""}`}>
        <div className="quote-drawer-head">
          <h4>{t("quote.title")}</h4>
          <button aria-label="Close" onClick={() => setDrawerOpen(false)}>×</button>
        </div>
        <ul className="quote-list">
          {cart.size === 0 ? (
            <div className="quote-empty">{t("quote.empty")}</div>
          ) : (
            Array.from(cart.values()).map((item) => (
              <li key={item.id}>
                <span>
                  {item.icon} {item.name[locale]}
                  <br />
                  <small style={{ color: "var(--ink-soft)" }}>${item.price}</small>
                </span>
                <button onClick={() => toggleCartItem(item)} aria-label="Remove">×</button>
              </li>
            ))
          )}
        </ul>
        {cart.size > 0 && (
          <div style={{ padding: "0 1.2rem .8rem" }}>
            <input
              type="email"
              className="ds-email-input"
              placeholder={t("checkout.earlyEmailPlaceholder")}
              value={leadEmail}
              onChange={(e) => setLeadEmail(e.target.value)}
              onBlur={() => captureEarlyEmail("rental_checkout", leadEmail, Array.from(cart.values()).map((i) => ({ item_id: i.id, name: i.name[locale], qty: 1, price: i.price })))}
            />
            <p className="ds-cart-note">{t("checkout.earlyEmailNote")}</p>
          </div>
        )}
        <div className="quote-drawer-foot">
          <button className="btn btn-primary" disabled={cart.size === 0} onClick={() => { setDrawerOpen(false); openCheckout("rentals"); }}>
            {t("quote.sendBtn")}
          </button>
        </div>
      </div>

      {/* ================= LIGHTBOX ================= */}
      <div className={`lightbox${lightbox ? " open" : ""}`} onClick={(e) => { if (e.target === e.currentTarget) setLightboxIndex(null); }}>
        <div className="lightbox-box">
          <div className="lightbox-ph" style={{ backgroundImage: lightbox ? `url(${lightbox.image_url})` : undefined }}>
            {filteredGallery.length > 1 && (
              <>
                <button
                  className="lightbox-nav lightbox-prev"
                  aria-label="Previous photo"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIndex((i) => (i === null ? null : (i - 1 + filteredGallery.length) % filteredGallery.length));
                  }}
                >
                  ‹
                </button>
                <button
                  className="lightbox-nav lightbox-next"
                  aria-label="Next photo"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIndex((i) => (i === null ? null : (i + 1) % filteredGallery.length));
                  }}
                >
                  ›
                </button>
              </>
            )}
          </div>
          <div className="lightbox-cap">
            <span>{lightbox?.caption}</span>
            <button aria-label="Close" onClick={() => setLightboxIndex(null)}>×</button>
          </div>
        </div>
      </div>

      {/* ================= DESIGN STUDIO QUOTE MODAL ================= */}
      <div className={`lightbox${dsModalOpen ? " open" : ""}`} onClick={(e) => { if (e.target === e.currentTarget) setDsModalOpen(false); }}>
        <div className="lightbox-box ds-modal-box ds-cart-box">
          <button className="ds-cart-close" aria-label="Close" onClick={() => setDsModalOpen(false)}>×</button>
          <div className="ds-modal-content">
            <h4>{t("ds.modalTitle")}</h4>
            <p className="ds-cart-intro">{t("ds.cartIntro")}</p>
            <ul className="ds-cart-list">
              {dsCartGroups().map(({ item, qty }) => (
                <li key={item.id}>
                  <span className="ds-cart-item-name">{item.icon} {item.name[locale]}{qty > 1 && <span className="ds-cart-item-qty"> ×{qty}</span>}</span>
                  <span className="ds-cart-item-price">${(item.price * qty).toFixed(2).replace(/\.00$/, "")}</span>
                </li>
              ))}
            </ul>
            <div className="ds-cart-total">
              <span>{t("ds.cartTotalLabel")}</span>
              <strong>${dsCartGroups().reduce((s, g) => s + g.item.price * g.qty, 0).toFixed(2).replace(/\.00$/, "")}</strong>
            </div>
            <div className="ds-cart-path">
              <p className="ds-cart-path-label">{t("ds.pathRentLabel")}</p>
              <p className="ds-cart-note">{t("ds.rentNote")}</p>
              <button className="btn btn-primary btn-sm" onClick={() => { setDsModalOpen(false); openCheckout("design-studio"); }}>
                {t("ds.modalConfirm")}
              </button>
            </div>
            <div className="ds-cart-or">{t("ds.orLabel")}</div>
            <div className="ds-cart-path ds-cart-path-team">
              <button className="btn btn-ghost btn-sm" onClick={() => { setDsModalOpen(false); openTeamModal(); }}>
                {t("ds.teamCta")}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ================= SHARED RENTAL CHECKOUT MODAL ================= */}
      <div className={`lightbox${checkoutOpen ? " open" : ""}`} onClick={(e) => { if (e.target === e.currentTarget) setCheckoutOpen(false); }}>
        <div className="lightbox-box ds-modal-box checkout-box">
          <button className="ds-cart-close" aria-label="Close" onClick={() => setCheckoutOpen(false)}>×</button>
          <div className="ds-modal-content">
            <h4>{t("checkout.title")}</h4>
            <p className="ds-cart-intro">{t("checkout.intro")}</p>
            <ul className="ds-cart-list">
              {checkoutGroupsFor(checkoutSource).map(({ item, qty }) => (
                <li key={item.id}>
                  <span className="ds-cart-item-name">{item.icon} {item.name[locale]}{qty > 1 && <span className="ds-cart-item-qty"> ×{qty}</span>}</span>
                  <span className="ds-cart-item-price">${(item.price * qty).toFixed(2).replace(/\.00$/, "")}</span>
                </li>
              ))}
            </ul>
            <div className="ds-cart-total">
              <span>{t("ds.cartTotalLabel")}</span>
              <strong>${checkoutGroupsFor(checkoutSource).reduce((s, g) => s + g.item.price * g.qty, 0).toFixed(2).replace(/\.00$/, "")}</strong>
            </div>

            {!checkoutSuccess ? (
              <>
                <div className="checkout-form">
                  <label className="checkout-field">
                    <span>{t("checkout.name")}</span>
                    <input ref={checkoutRefs.name} type="text" placeholder={t("checkout.namePlaceholder")} />
                  </label>
                  <label className="checkout-field">
                    <span>{t("checkout.email")}</span>
                    <input
                      ref={checkoutRefs.email}
                      type="email"
                      placeholder={t("checkout.emailPlaceholder")}
                      onBlur={(e) => captureEarlyEmail(checkoutSource === "design-studio" ? "design_studio_quote" : "rental_checkout", e.target.value, checkoutGroupsFor(checkoutSource).map(({ item, qty }) => ({ item_id: item.id, name: item.name[locale], qty, price: item.price })))}
                    />
                  </label>
                  <label className="checkout-field">
                    <span>{t("checkout.address")}</span>
                    <input ref={checkoutRefs.address} type="text" placeholder={t("checkout.addressPlaceholder")} />
                  </label>
                  <div className="checkout-field-row">
                    <label className="checkout-field">
                      <span>{t("checkout.date")}</span>
                      <input ref={checkoutRefs.date} type="date" />
                    </label>
                    <label className="checkout-field">
                      <span>{t("checkout.location")}</span>
                      <input ref={checkoutRefs.location} type="text" placeholder={t("checkout.locationPlaceholder")} />
                    </label>
                  </div>
                  <label className="checkout-field">
                    <span>{t("team.phone")}</span>
                    <input ref={checkoutRefs.phone} type="tel" placeholder="(774) 000-0000" />
                  </label>
                  {checkoutError && <p className="ds-modal-error show">{t("checkout.error")}</p>}
                </div>
                <div className="checkout-notice">
                  <span className="checkout-notice-icon">📦</span>
                  <p>{t("checkout.notice1")}</p>
                </div>
                <div className="checkout-notice">
                  <span className="checkout-notice-icon">🚪</span>
                  <p>{t("checkout.notice2")}</p>
                </div>
                <button className="btn btn-primary btn-sm checkout-submit" disabled={checkoutSubmitting} onClick={handleCheckoutSubmit}>
                  {t("checkout.submit")}
                </button>
              </>
            ) : (
              <div className="checkout-success">
                <div className="checkout-success-icon">✓</div>
                <h5>{t("checkout.successTitle")}</h5>
                <p>{t("checkout.successBody")}</p>
                <button className="btn btn-ghost btn-sm" onClick={() => { setCheckoutOpen(false); setCart(new Map()); setDsInstances([]); setDsSelectedUid(null); }}>
                  {t("checkout.successClose")}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ================= FULL SETUP REQUEST MODAL ================= */}
      <div className={`lightbox${teamOpen ? " open" : ""}`} onClick={(e) => { if (e.target === e.currentTarget) setTeamOpen(false); }}>
        <div className="lightbox-box ds-modal-box checkout-box">
          <button className="ds-cart-close" aria-label="Close" onClick={() => setTeamOpen(false)}>×</button>
          <div className="ds-modal-content">
            <h4>{t("team.title")}</h4>
            <p className="ds-cart-intro">{t("team.intro")}</p>
            {!teamSuccess ? (
              <>
                <div className="checkout-form">
                  <label className="checkout-field">
                    <span>{t("checkout.name")}</span>
                    <input ref={teamRefs.name} type="text" placeholder={t("checkout.namePlaceholder")} />
                  </label>
                  <label className="checkout-field">
                    <span>{t("checkout.email")}</span>
                    <input
                      ref={teamRefs.email}
                      type="email"
                      placeholder={t("checkout.emailPlaceholder")}
                      onBlur={(e) => captureEarlyEmail("full_setup_request", e.target.value)}
                    />
                  </label>
                  <div className="checkout-field-row">
                    <label className="checkout-field">
                      <span>{t("team.eventDate")}</span>
                      <input ref={teamRefs.date} type="date" />
                    </label>
                    <label className="checkout-field">
                      <span>{t("team.eventLocation")}</span>
                      <input ref={teamRefs.location} type="text" placeholder={t("checkout.locationPlaceholder")} />
                    </label>
                  </div>
                  <label className="checkout-field">
                    <span>{t("team.phone")}</span>
                    <input ref={teamRefs.phone} type="tel" placeholder="(774) 000-0000" />
                  </label>
                  <div className="checkout-field-row">
                    <label className="checkout-field">
                      <span>{t("team.eventTime")}</span>
                      <input ref={teamRefs.eventTime} type="time" />
                    </label>
                    <label className="checkout-field">
                      <span>{t("team.setupTime")}</span>
                      <input ref={teamRefs.setupTime} type="time" />
                    </label>
                  </div>
                  {teamError && <p className="ds-modal-error show">{t("checkout.error")}</p>}
                </div>
                <button className="btn btn-primary btn-sm checkout-submit" disabled={teamSubmitting} onClick={handleTeamSubmit}>
                  {t("team.submit")}
                </button>
              </>
            ) : (
              <div className="checkout-success">
                <div className="checkout-success-icon">✓</div>
                <h5>{t("team.successTitle")}</h5>
                <p>{t("team.successBody")}</p>
                <a className="btn whatsapp-btn" href="https://wa.me/17745400848" target="_blank" rel="noopener">
                  <span aria-hidden="true">💬</span> <span>{t("team.whatsapp")}</span>
                </a>
                <button className="btn btn-ghost btn-sm" onClick={() => setTeamOpen(false)}>{t("checkout.successClose")}</button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ================= PHOTOBOOTH BOOKING MODAL ================= */}
      <div className={`lightbox${pbOpen ? " open" : ""}`} onClick={(e) => { if (e.target === e.currentTarget) setPbOpen(false); }}>
        <div className="lightbox-box ds-modal-box checkout-box">
          <button className="ds-cart-close" aria-label="Close" onClick={() => setPbOpen(false)}>×</button>
          <div className="ds-modal-content">
            <h4>{t("pb.bookTitle")}</h4>
            <p className="ds-cart-intro">{t("pb.bookIntro")}</p>
            {!pbSuccess ? (
              <>
                <div className="pkg-select">
                  {photoboothPackages.map((pkg) => (
                    <button
                      key={pkg.id}
                      type="button"
                      className={`filter-pill${pbSelectedPkg === pkg.id ? " active" : ""}`}
                      onClick={() => setPbSelectedPkg(pkg.id)}
                    >
                      {pkg.name} — ${pkg.price}
                    </button>
                  ))}
                </div>
                <div className="checkout-form">
                  <label className="checkout-field">
                    <span>{t("checkout.name")}</span>
                    <input ref={pbRefs.name} type="text" placeholder={t("checkout.namePlaceholder")} />
                  </label>
                  <label className="checkout-field">
                    <span>{t("checkout.email")}</span>
                    <input
                      ref={pbRefs.email}
                      type="email"
                      placeholder={t("checkout.emailPlaceholder")}
                      onBlur={(e) => captureEarlyEmail("photobooth_booking", e.target.value)}
                    />
                  </label>
                  <div className="checkout-field-row">
                    <label className="checkout-field">
                      <span>{t("team.eventDate")}</span>
                      <input ref={pbRefs.date} type="date" />
                    </label>
                    <label className="checkout-field">
                      <span>{t("team.eventLocation")}</span>
                      <input ref={pbRefs.location} type="text" placeholder={t("checkout.locationPlaceholder")} />
                    </label>
                  </div>
                  <label className="checkout-field">
                    <span>{t("team.phone")}</span>
                    <input ref={pbRefs.phone} type="tel" placeholder="(774) 000-0000" />
                  </label>
                  <div className="checkout-field-row">
                    <label className="checkout-field">
                      <span>{t("team.eventTime")}</span>
                      <input ref={pbRefs.eventTime} type="time" />
                    </label>
                    <label className="checkout-field">
                      <span>{t("team.setupTime")}</span>
                      <input ref={pbRefs.setupTime} type="time" />
                    </label>
                  </div>
                  {pbError && <p className="ds-modal-error show">{t("checkout.error")}</p>}
                </div>
                <button className="btn btn-primary btn-sm checkout-submit" disabled={pbSubmitting} onClick={handlePbSubmit}>
                  {t("pb.bookBtn")}
                </button>
              </>
            ) : (
              <div className="checkout-success">
                <div className="checkout-success-icon">✓</div>
                <h5>{t("checkout.successTitle")}</h5>
                <p>{t("pb.bookSuccessBody")}</p>
                <button className="btn btn-ghost btn-sm" onClick={() => setPbOpen(false)}>{t("checkout.successClose")}</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
