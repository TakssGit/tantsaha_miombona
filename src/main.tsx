import { LegalPage, WorkspaceSettings } from './workspace';
import { WorkspaceProvider, useWorkspace, workspaceLogo } from './workspace-context';
import { V03Login, V03Register, V03Account, getV03SessionToken } from './compte08';
import { OperationsDashboard } from './operations';
import { businessRequest, CommercePage, ContactInbox, makeRequestKey } from './business';
import type { FormEvent } from 'react';
import './style.css';
import responsiveStyles from './responsive-v08.css?raw';
import designStyles from './design-v09.css?raw';
import { CatalogueSqlitePublicV03, ParametresAdminV03 } from './site08k';
import { ProduitsSqliteAdminV03 } from './produits08j';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, HashRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Factory,
  Globe,
  Home,
  Info,
  Leaf,
  LayoutDashboard,
  Mail,
  MapPin,
  Menu,
  PackageCheck,
  Phone,
  Search,
  ShieldCheck,
  ShoppingBasket,
  Sprout,
  Truck,
  Users,
  X,
} from 'lucide-react';
const BASE = import.meta.env.BASE_URL;
const PAGES_PREVIEW = import.meta.env.MODE === 'pages';
const ROUTER_BASE = BASE !== '/' && BASE.endsWith('/') ? BASE.slice(0, -1) : BASE;
const asset = (name: string) => `${BASE}assets/images/${name}`;
const catalogueAsset = (name: string) => `${BASE}assets/images/catalogue_v03/${name.replace(/\.png$/, '.webp')}`;

type ProductCategory = 'Sauces' | 'Conserves' | 'Épicerie';

type Product = {
  code: string;
  name: string;
  category: ProductCategory;
  unit: string;
  price: string;
  image: string;
  short: string;
  description: string;
  highlight?: string;
};

type ProcessStep = {
  title: string;
  text: string;
  image: string;
  icon: LucideIcon;
};

const processSteps: ProcessStep[] = [
  {
    title: 'Production',
    text: 'Prévisions agricoles, récoltes et accompagnement des producteurs membres.',
    image: asset('v06/production.webp'),
    icon: Sprout,
  },
  {
    title: 'Coordination',
    text: 'Organisation des points focaux, centralisation des besoins et planification des volumes.',
    image: asset('v06/coordination.webp'),
    icon: Users,
  },
  {
    title: 'Collecte',
    text: 'Regroupement des lots et préparation logistique avant l’arrivée à l’unité.',
    image: asset('v06/collecte.webp'),
    icon: Truck,
  },
  {
    title: 'Transformation',
    text: 'Transformation locale, contrôle qualité et conditionnement des produits finis.',
    image: asset('v06/transformation.webp'),
    icon: Factory,
  },
  {
    title: 'Distribution',
    text: 'Présentation des gammes, commandes, distribution et relation avec les clients.',
    image: asset('v06/distribution.webp'),
    icon: ShoppingBasket,
  },
];

const products: Product[] = [
  {
    code: 'PRD-001',
    name: 'Sauce tomate artisanale',
    category: 'Sauces',
    unit: 'Bouteille 50 cl',
    price: '6 500 Ar',
    image: 'sauce-tomate-artisanale.png',
    short: 'Sauce prête à l’usage',
    description: 'Sauce tomate douce et onctueuse pour les pâtes, le riz, les plats mijotés et la restauration.',
    highlight: 'Best-seller',
  },
  {
    code: 'PRD-002',
    name: 'Purée de tomates',
    category: 'Sauces',
    unit: 'Bocal 350 g',
    price: '7 000 Ar',
    image: 'puree-tomates-artisanale.png',
    short: 'Texture lisse et naturelle',
    description: 'Purée épaisse à base de tomates mûres, idéale pour les sauces maison et la cuisine familiale.',
  },
  {
    code: 'PRD-003',
    name: 'Coulis de tomates au basilic',
    category: 'Sauces',
    unit: 'Bouteille 50 cl',
    price: '8 200 Ar',
    image: 'coulis-basilic.png',
    short: 'Saveur parfumée',
    description: 'Coulis cuisiné avec des herbes aromatiques pour relever les recettes simples et raffinées.',
  },
  {
    code: 'PRD-004',
    name: 'Double concentré de tomates',
    category: 'Conserves',
    unit: 'Boîte 210 g',
    price: '5 500 Ar',
    image: 'concentre-double.png',
    short: 'Goût intense',
    description: 'Concentré riche en goût pour renforcer les sauces, marinades et plats traditionnels.',
  },
  {
    code: 'PRD-005',
    name: 'Ketchup épicé aux tomates',
    category: 'Sauces',
    unit: 'Bouteille 45 cl',
    price: '7 800 Ar',
    image: 'ketchup-epice.png',
    short: 'Relevé mais équilibré',
    description: 'Recette gourmande au piment doux, adaptée aux snacks, grillades et sandwichs.',
  },
  {
    code: 'PRD-006',
    name: 'Tomates séchées',
    category: 'Épicerie',
    unit: 'Sachet 200 g',
    price: '9 500 Ar',
    image: 'tomates-sechees.png',
    short: 'Épicerie fine',
    description: 'Tomates séchées idéales pour les salades, apéritifs, sandwichs et recettes créatives.',
  },
  {
    code: 'PRD-007',
    name: 'Confiture de tomates',
    category: 'Épicerie',
    unit: 'Bocal 250 g',
    price: '8 500 Ar',
    image: 'confiture-tomates.png',
    short: 'Douceur originale',
    description: 'Confiture artisanale à déguster au petit-déjeuner, avec du pain, du fromage ou des desserts.',
  },
  {
    code: 'PRD-008',
    name: 'Chutney de tomates',
    category: 'Épicerie',
    unit: 'Bocal 250 g',
    price: '8 900 Ar',
    image: 'chutney-tomates.png',
    short: 'Saveur sucrée-salée',
    description: 'Chutney de caractère pour accompagner les grillades, plats de fête et plateaux gourmands.',
  },
];

const contactInfo = {
  email: 'contact@tantsaha-miombona.mg',
  phone: '+261 34 00 000 00',
  address: 'Lot FTM 01 – Andranomainty, Antananarivo, Madagascar',

};

const socialBrands = [
  ['facebook','Facebook'],['whatsapp','WhatsApp'],['youtube','YouTube'],['linkedin','LinkedIn'],
  ['instagram','Instagram'],['tiktok','TikTok'],['web','Site web'],
];
function validExternalLink(value:string|undefined) {
  try {
    const url=new URL(value || '');
    return ['https:','http:'].includes(url.protocol) && !url.username && !url.password ? url.href : '';
  } catch { return ''; }
}

const patchStyles = `
.process-card .card-media, .steps.five .card img {height: 205px; object-fit: cover; width: 100%;}
.catalogue-highlight img {width: 108px; height: 108px; object-fit: cover; border-radius: 20px; background: #fff;}
.catalogue-highlight {display:flex; gap:16px; align-items:center; padding:18px; border-radius:24px; background:#fff; box-shadow:0 10px 30px rgba(16,71,54,.08);}
.catalogue-hero-stack {display:grid; gap:16px; align-content:center;}
.about-kpis {display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:16px; margin-top:28px;}
.about-kpis article {background:#fff; border:1px solid rgba(26,88,64,.08); border-radius:22px; padding:18px; box-shadow:0 10px 30px rgba(16,71,54,.06);}
.about-kpis strong {display:block; font-size:1.8rem; color:#0f4d3a; margin-bottom:8px;}
.about-kpis span {display:block; color:#5b6f64; font-size:.95rem;}
.about-pillars {display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:22px;}
.about-pillars article {background:#fff; border:1px solid rgba(26,88,64,.08); border-radius:26px; overflow:hidden; box-shadow:0 10px 30px rgba(16,71,54,.06);}
.about-pillars img {width:100%; height:215px; object-fit:cover; display:block;}
.about-pillars .content {padding:20px 22px 24px;}
.about-pillars h3 {margin:0 0 10px; color:#0f4d3a; font-size:1.25rem;}
.about-dual-grid {display:grid; grid-template-columns:1.08fr .92fr; gap:24px;}
.about-surface {background:#fff; border:1px solid rgba(26,88,64,.08); border-radius:26px; padding:24px; box-shadow:0 10px 30px rgba(16,71,54,.06);}
.about-surface h3 {margin-top:0; color:#0f4d3a;}
.about-list, .numbered {padding-left:18px; margin:12px 0 0; display:grid; gap:10px; color:#51685c;}
.about-journey {display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:18px;}
.about-journey article {background:linear-gradient(180deg,#ffffff 0%,#f7fbf8 100%); border:1px solid rgba(26,88,64,.08); border-radius:24px; padding:22px; box-shadow:0 10px 24px rgba(16,71,54,.05);}
.about-journey strong {display:inline-flex; width:52px; height:52px; align-items:center; justify-content:center; border-radius:16px; background:#eaf4ed; color:#0f6b4c; font-size:1.15rem; margin-bottom:12px;}
.about-gallery {display:grid; grid-template-columns:1.15fr .85fr; gap:22px; align-items:stretch;}
.about-gallery .main-visual, .about-gallery .side-visual {background:#fff; border-radius:28px; overflow:hidden; border:1px solid rgba(26,88,64,.08); box-shadow:0 10px 30px rgba(16,71,54,.06);}
.about-gallery .main-visual img {width:100%; height:100%; min-height:360px; object-fit:cover; display:block;}
.about-gallery .side-visual {display:grid;}
.about-gallery .side-visual img {width:100%; height:180px; object-fit:cover; display:block;}
.about-gallery .side-visual .copy {padding:20px;}
.compact-contact-cta {padding-top:18px;}
.compact-contact-card {display:flex; justify-content:space-between; gap:24px; align-items:center; background:linear-gradient(135deg,#0f6b4c 0%,#19593f 100%); color:#fff; border-radius:28px; padding:26px 28px; box-shadow:0 16px 42px rgba(15,79,58,.22);}
.compact-contact-card h3 {margin:10px 0 10px; font-size:1.7rem;}
.compact-contact-card p {margin:0; color:rgba(255,255,255,.88); max-width:720px;}
.compact-contact-card .eyebrow {display:inline-flex; align-items:center; gap:8px; color:#d3f1e0; font-weight:700; text-transform:uppercase; letter-spacing:.08em; font-size:.78rem;}
.compact-contact-card .cta-actions {display:flex; gap:12px; flex-wrap:wrap;}
.compact-contact-card .btn.outline {border-color:rgba(255,255,255,.46); color:#fff;}
.compact-contact-card .btn.outline:hover {background:rgba(255,255,255,.12);}
.catalog-note.public-note {display:flex; gap:12px; align-items:flex-start; padding:18px 20px; border-radius:22px; background:#fff; border:1px solid rgba(26,88,64,.08);}
.catalog-note.public-note svg {flex:0 0 auto; color:#0f6b4c; margin-top:2px;}
.products-grid.expanded .product-card img {height:280px; object-fit:cover; width:100%;}
.contact-card.rich .contact-map-card img {height:180px; object-fit:cover; width:100%;}
@media (max-width: 1100px) {
  .about-kpis, .about-pillars, .about-journey {grid-template-columns:repeat(2,minmax(0,1fr));}
  .about-dual-grid, .about-gallery {grid-template-columns:1fr;}
}
@media (max-width: 760px) {
  .about-kpis, .about-pillars, .about-journey {grid-template-columns:1fr;}
  .compact-contact-card {flex-direction:column; align-items:flex-start;}
}
/* === TANTSAHA V03 LOT 10H — DESIGN CANONIQUE CORRIGE === */
:root {
  --tm-cream: #fffaf4;
  --tm-surface: #ffffff;
  --tm-leaf: #edf5ed;
  --tm-leaf-strong: #e4f0e5;
  --tm-forest: #104c35;
  --tm-forest-2: #176443;
  --tm-ink: #173e2f;
  --tm-muted: #617568;
  --tm-line: #e9dfd1;
  --tm-orange: #c97719;
  --tm-radius: 22px;
  --tm-shadow: 0 12px 30px rgba(28,54,37,.075);
}

/* En-tête : une seule rangée sur PC, menu replié sur petits écrans. */
.header { position: sticky !important; top: 0; z-index: 60; width: 100%; background: rgba(255,250,244,.97); backdrop-filter: blur(12px); border-bottom: 1px solid var(--tm-line); }
.header > .wrap.nav {
  box-sizing: border-box; display: grid !important; grid-template-columns: minmax(210px, 1fr) auto auto;
  align-items: center; justify-content: stretch; gap: clamp(12px, 1.4vw, 24px);
  width: min(1480px, calc(100% - 56px)); max-width: 1480px; min-height: 88px; margin-inline: auto;
  padding-block: 10px; flex-wrap: nowrap !important;
}
.header .identity { display: flex !important; flex-direction: row !important; align-items: center !important; justify-content: flex-start !important; gap: 12px; width: auto; max-width: 290px; min-width: 0; white-space: normal; text-decoration: none; }
.header .identity img { display: block; flex: 0 0 46px; width: 46px; height: 46px; max-width: 46px; max-height: 46px; object-fit: contain; }
.header .identity span { display: block; min-width: 0; }
.header .identity b { display: block; line-height: 1.25; overflow-wrap: normal; word-break: normal; }
.header .identity small { display: block; margin-top: 4px; line-height: 1.35; white-space: normal; color: var(--tm-muted); }
.header .menu-toggle { display: none !important; }
.header .nav-links { display: flex !important; flex-direction: row !important; flex-wrap: nowrap !important; align-items: center; justify-content: center; gap: 4px; width: auto; min-width: 0; }
.header .nav-links a { display: inline-flex; align-items: center; justify-content: center; gap: 7px; min-height: 42px; padding: 10px 11px; border-radius: 13px; line-height: 1.25; font-size: .94rem; font-weight: 750; white-space: nowrap; text-decoration: none; }
.header .nav-links a.active, .header .nav-links a[aria-current="page"], .header .nav-links a:hover { background: var(--tm-leaf); color: var(--tm-forest); }
.header .nav-links .mobile-auth { display: none !important; }
.header .auth-actions { display: flex !important; flex-direction: row; align-items: center; justify-content: flex-end; flex-wrap: nowrap !important; gap: 8px; min-width: 0; }
.header .auth-actions .btn { min-height: 46px; padding: 11px 15px; border-radius: 14px; white-space: nowrap; }
.header .dashboard-provisional { border-color: #cbded0; }

/* Hero : deux colonnes nettes, sans texte étroit ni actions qui se chevauchent. */
.hero { padding: clamp(42px, 5vw, 72px) 0 clamp(34px, 4vw, 56px); background: linear-gradient(135deg, #fffaf4 0%, #f2f7ed 100%); }
.hero .hero-grid { display: grid !important; grid-template-columns: minmax(0, 1.04fr) minmax(360px, .96fr); align-items: center; gap: clamp(28px, 4vw, 64px); }
.hero .hero-grid > div { min-width: 0; }
.hero .eyebrow, .pagehero .eyebrow { display: inline-flex; align-items: center; gap: 8px; color: var(--tm-orange); font-weight: 850; letter-spacing: .12em; text-transform: uppercase; font-size: .82rem; }
.hero h1 { max-width: 13ch; margin: 16px 0 20px; color: var(--tm-forest); font-size: clamp(2.65rem, 4.6vw, 4.75rem); line-height: 1.02 !important; letter-spacing: -.035em; text-wrap: balance; }
.hero p { max-width: 62ch; margin: 0; color: var(--tm-muted); font-size: clamp(1.02rem, 1.3vw, 1.22rem); line-height: 1.75; }
.hero .hero-image { display: block; width: 100%; height: clamp(330px, 38vw, 520px); object-fit: cover; object-position: center; border-radius: 30px; border: 1px solid var(--tm-line); box-shadow: var(--tm-shadow); }
.hero .actions { display: flex !important; align-items: center; flex-wrap: wrap; gap: 12px; margin-top: 24px; }
.hero .actions .btn { min-height: 48px; padding: 12px 20px; border-radius: 15px; }
.hero .actions .btn.quiet { color: var(--tm-forest); background: transparent; border-color: transparent; }
.hero .hero-highlights { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin-top: 24px; }
.hero .hero-highlights > div { display: flex; align-items: flex-start; gap: 9px; min-width: 0; padding: 12px; border: 1px solid rgba(26,88,64,.09); border-radius: 16px; background: rgba(255,255,255,.72); color: #365443; font-size: .9rem; line-height: 1.45; font-weight: 700; }
.hero .hero-highlights svg { flex: 0 0 auto; color: var(--tm-forest-2); margin-top: 1px; }

/* Titres et sections : largeur de lecture cohérente. */
.section { padding-block: clamp(44px, 5.2vw, 76px); }
.section.soft { background: var(--tm-leaf); }
.heading { max-width: 920px; margin: 0 auto clamp(26px, 3vw, 38px); text-align: center; }
.heading > span { display: inline-block; margin-bottom: 10px; color: var(--tm-orange); font-size: .82rem; font-weight: 850; letter-spacing: .1em; }
.heading h2, .section h2 { color: var(--tm-forest); font-size: clamp(2rem, 3.4vw, 3.25rem); line-height: 1.08; letter-spacing: -.025em; margin: 0 0 12px; text-wrap: balance; }
.heading p { max-width: 800px; margin: 0 auto; color: var(--tm-muted); font-size: clamp(1rem, 1.25vw, 1.18rem); line-height: 1.7; }

/* Cartes du processus métier : même hauteur, image propre et vrai lien d'action. */
.steps.five { display: grid !important; grid-template-columns: repeat(5, minmax(0, 1fr)); align-items: stretch; gap: 20px; }
.steps.five .process-card { display: flex; flex-direction: column; min-width: 0; height: 100%; overflow: hidden; border: 1px solid var(--tm-line); border-radius: var(--tm-radius); background: #fff; box-shadow: var(--tm-shadow); }
.steps.five .process-card .card-media { display: block; width: 100%; height: 205px; flex: 0 0 205px; object-fit: cover; object-position: center; }
.steps.five .process-card .card-inner { display: flex; flex: 1 1 auto; flex-direction: column; align-items: flex-start; padding: 20px 21px 22px; min-width: 0; }
.steps.five .process-card .icon.large { display: inline-flex; align-items: center; justify-content: center; width: 54px; height: 54px; border-radius: 18px; background: var(--tm-leaf); color: var(--tm-forest-2); margin-bottom: 15px; }
.steps.five .process-card h3 { margin: 0 0 10px; color: var(--tm-forest); font-size: 1.22rem; line-height: 1.2; }
.steps.five .process-card p { margin: 0; color: var(--tm-muted); line-height: 1.65; }
.process-card-link { display: inline-flex !important; align-items: center; gap: 8px; margin-top: auto; padding: 11px 14px; border-radius: 12px; background: var(--tm-leaf); color: var(--tm-forest) !important; font-weight: 800; text-decoration: none; }
.process-card-link:hover { background: var(--tm-leaf-strong); }

/* Section Découvrez le catalogue : bénéfices empilés, CTA en dessous, aucun chevauchement. */
.two.feature-split { display: grid !important; grid-template-columns: minmax(0, 1.02fr) minmax(320px, .98fr); align-items: center; gap: clamp(26px, 4vw, 58px); }
.feature-split > div { min-width: 0; }
.feature-split .heading { text-align: left; margin: 0 0 22px; }
.feature-split .heading h2 { max-width: 13ch; }
.feature-split .heading p { margin: 0; }
.feature-split .benefit-list { display: grid !important; grid-template-columns: minmax(0, 1fr); gap: 10px; margin: 20px 0 0; }
.feature-split .benefit-list .tick { display: flex; align-items: flex-start; gap: 11px; min-width: 0; padding: 12px 14px; border: 1px solid rgba(26,88,64,.08); border-radius: 15px; background: rgba(255,255,255,.68); color: var(--tm-ink); line-height: 1.45; }
.feature-split .benefit-list .tick svg { flex: 0 0 auto; margin-top: 1px; color: var(--tm-forest-2); }
.feature-split .actions { display: flex !important; margin-top: 22px; }
.catalogue-hero-stack { display: grid !important; grid-template-columns: minmax(0, 1fr); gap: 16px; align-content: center; min-width: 0; }
.catalogue-highlight { display: flex !important; flex-direction: row; align-items: center; gap: 18px; min-width: 0; padding: 18px; border: 1px solid var(--tm-line); border-radius: 22px; background: #fff; box-shadow: var(--tm-shadow); }
.catalogue-highlight img { display: block; flex: 0 0 112px; width: 112px; height: 112px; object-fit: contain; object-position: center; padding: 7px; border-radius: 17px; background: #f8f7f0; }
.catalogue-highlight > div { display: flex; flex-direction: column; align-items: flex-start; gap: 7px; min-width: 0; }
.catalogue-highlight strong { display: block; color: var(--tm-forest); font-size: 1.06rem; line-height: 1.35; }
.catalogue-highlight span { display: block; margin: 0; color: var(--tm-muted); line-height: 1.55; }

/* CTA : contenu et actions restent côte à côte sur PC et empilés sur mobile. */
.cta-section { padding-top: 16px !important; padding-bottom: clamp(28px, 4vw, 48px) !important; }
.cta-panel-wide { display: grid !important; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 28px; padding: clamp(26px, 3.5vw, 42px); border: 1px solid var(--tm-line); border-radius: 28px; background: linear-gradient(135deg, #fff 0%, #eef6ee 100%); box-shadow: var(--tm-shadow); }
.cta-panel-wide h2 { max-width: 22ch; margin: 12px 0; color: var(--tm-forest); font-size: clamp(1.8rem, 3vw, 2.75rem); line-height: 1.1; }
.cta-panel-wide p { max-width: 72ch; margin: 0; color: var(--tm-muted); line-height: 1.65; }
.cta-panel-wide .cta-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.cta-panel-wide .cta-actions .btn { min-height: 46px; padding: 12px 17px; border-radius: 14px; white-space: nowrap; }

/* Page Catalogue : filtres, recherche et cartes produits alignés. */
.pagehero.catalogue-hero { padding-block: clamp(36px, 4vw, 58px); }
.catalogue-hero .pagehero-grid { display: grid !important; grid-template-columns: minmax(0, 1.08fr) minmax(320px, .92fr); align-items: center; gap: clamp(24px, 4vw, 52px); }
.catalogue-hero h1 { max-width: 16ch; margin: 14px 0 18px; color: var(--tm-forest); font-size: clamp(2.45rem, 4.1vw, 4.1rem); line-height: 1.04; letter-spacing: -.03em; }
.catalogue-hero p { max-width: 65ch; color: var(--tm-muted); line-height: 1.7; }
.catalogue-hero .actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 22px; }
.catalog-tools.clean { display: grid !important; grid-template-columns: minmax(0, 1fr) minmax(240px, 340px); align-items: center; gap: 16px; padding: 16px; margin-bottom: 20px; border: 1px solid var(--tm-line); border-radius: 20px; background: #fff; box-shadow: var(--tm-shadow); }
.catalog-tools .filter-group { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-width: 0; }
.catalog-tools .filter { min-height: 40px; padding: 9px 14px; border: 1px solid var(--tm-line); border-radius: 999px; background: #fff; color: var(--tm-forest); font-weight: 750; cursor: pointer; }
.catalog-tools .filter.active { background: var(--tm-forest); border-color: var(--tm-forest); color: #fff; }
.catalog-tools .search { display: flex; align-items: center; gap: 9px; min-width: 0; padding: 0 12px; border: 1px solid var(--tm-line); border-radius: 14px; background: #fff; color: var(--tm-muted); }
.catalog-tools .search input { width: 100%; min-width: 0; min-height: 44px; border: 0; outline: 0; background: transparent; }
.catalogue-intro-grid { display: grid !important; grid-template-columns: minmax(0, 1.2fr) minmax(0, .8fr); gap: 16px; margin-bottom: 22px; }
.catalog-note.public-note { display: flex; align-items: flex-start; gap: 12px; padding: 18px; border: 1px solid var(--tm-line); border-radius: 18px; background: #fff; }
.catalog-note.public-note svg { flex: 0 0 auto; color: var(--tm-forest-2); margin-top: 2px; }
.catalog-note.public-note p { margin: 0; color: var(--tm-muted); line-height: 1.6; }
.catalog-metrics { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.catalog-metrics > div { display: flex; flex-direction: column; justify-content: center; min-width: 0; padding: 14px; border: 1px solid var(--tm-line); border-radius: 17px; background: #fff; text-align: center; }
.catalog-metrics strong { color: var(--tm-forest); font-size: 1.35rem; }
.catalog-metrics span { color: var(--tm-muted); font-size: .85rem; line-height: 1.4; }
.products-grid.expanded { display: grid !important; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 18px; align-items: stretch; }
.products-grid.expanded .product-card { display: flex; flex-direction: column; min-width: 0; overflow: hidden; border: 1px solid var(--tm-line); border-radius: 20px; background: #fff; box-shadow: var(--tm-shadow); }
.products-grid.expanded .product-image-wrap { position: relative; overflow: hidden; background: #f8f7f0; }
.products-grid.expanded .product-card img { display: block; width: 100%; height: 220px; object-fit: contain; padding: 12px; background: #fff; }
.products-grid.expanded .product-body { display: flex; flex: 1 1 auto; flex-direction: column; align-items: flex-start; padding: 18px; min-width: 0; }
.products-grid.expanded .product-body h3 { margin: 10px 0 8px; color: var(--tm-forest); font-size: 1.13rem; line-height: 1.3; }
.products-grid.expanded .product-desc, .products-grid.expanded .product-short { color: var(--tm-muted); line-height: 1.55; }
.products-grid.expanded .product-meta { display: flex; flex-wrap: wrap; gap: 8px 12px; align-items: baseline; margin-top: auto; padding-top: 12px; }
.products-grid.expanded .text-link { display: inline-flex; align-items: center; gap: 7px; margin-top: 14px; padding: 10px 13px; border-radius: 12px; background: var(--tm-leaf); color: var(--tm-forest) !important; font-weight: 800; text-decoration: none; }

/* Contact : formulaire et coordonnées équilibrés. */
.contact-section { padding-block: clamp(42px, 5vw, 70px); background: var(--tm-leaf); }
.contact-layout { display: grid !important; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: start; gap: clamp(20px, 3vw, 34px); }
.contact-card { min-width: 0; padding: clamp(18px, 2.5vw, 28px); border: 1px solid var(--tm-line); border-radius: 24px; background: #fff; box-shadow: var(--tm-shadow); }
.contact-card.rich { display: grid; gap: 15px; }
.contact-item { display: flex; align-items: flex-start; gap: 12px; min-width: 0; padding: 13px 0; border-bottom: 1px solid #edf0e9; }
.contact-item:last-of-type { border-bottom: 0; }
.contact-item svg { flex: 0 0 auto; color: var(--tm-forest-2); }
.contact-item strong { display: inline-block; margin-right: 6px; color: var(--tm-forest); }
.contact-item span { color: var(--tm-muted); overflow-wrap: anywhere; }
.contact-map-card { overflow: hidden; border: 1px solid var(--tm-line); border-radius: 20px; background: #fff; }
.contact-map-card img { display: block; width: 100%; height: 220px; object-fit: cover; }
.contact-map-card div { padding: 16px 18px; }
.contact-map-card h3 { margin: 0 0 8px; color: var(--tm-forest); }
.contact-form { display: grid; gap: 13px; }
.contact-form h3 { margin: 0 0 4px; color: var(--tm-forest); }
.contact-form label { display: grid; gap: 7px; color: var(--tm-forest); font-weight: 750; }
.contact-form input, .contact-form select, .contact-form textarea { box-sizing: border-box; width: 100%; min-width: 0; min-height: 46px; padding: 12px 14px; border: 1px solid #d6e1d6; border-radius: 13px; background: #fff; color: var(--tm-ink); font: inherit; }
.contact-form textarea { min-height: 140px; resize: vertical; }
.contact-form button { width: 100%; min-height: 48px; border-radius: 13px; }

/* Pied de page : logo et colonnes ne se chevauchent plus. */
.footer { margin-top: 0 !important; padding: 42px 0 36px; background: #eef5ef; color: var(--tm-forest); border-top: 1px solid var(--tm-line); }
.footer-grid { display: grid !important; grid-template-columns: minmax(0, 1.2fr) minmax(140px, .7fr) minmax(0, 1fr); align-items: start; gap: clamp(20px, 3vw, 42px); }
.footer-grid > * { min-width: 0; }
.footer-brand { display: flex !important; flex-direction: row !important; align-items: flex-start !important; gap: 14px; min-width: 0; max-width: 100%; }
.footer-brand img { display: block; flex: 0 0 58px; width: 58px; height: 58px; max-width: 58px; max-height: 58px; object-fit: contain; padding: 8px; border-radius: 17px; background: #fff; }
.footer-brand > div { min-width: 0; }
.footer-brand strong { display: block; margin-bottom: 7px; color: var(--tm-forest); }
.footer-brand p { max-width: 34ch; margin: 0; color: var(--tm-muted); line-height: 1.6; overflow-wrap: normal; word-break: normal; }
.footer h4 { margin: 0 0 13px; color: var(--tm-forest); }
.footer ul { display: grid; gap: 9px; padding: 0; margin: 0; list-style: none; color: var(--tm-muted); }
.footer a { color: var(--tm-forest); text-decoration: none; }
.footer a:hover { text-decoration: underline; }

/* Boutons et liens d'action cohérents sans changer les textes de contenu. */
.btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 44px; max-width: 100%; padding: 11px 18px; border-radius: 13px; font-weight: 800; line-height: 1.3; text-align: center; text-decoration: none; cursor: pointer; }
.btn.primary { background: var(--tm-forest-2); color: #fff; border: 1px solid var(--tm-forest-2); }
.btn.primary:hover { background: var(--tm-forest); box-shadow: 0 8px 22px rgba(16,76,53,.14); }
.btn.outline { background: #fff; color: var(--tm-forest); border: 1px solid #cbded0; }
.btn.outline:hover { background: var(--tm-leaf); }
:focus-visible { outline: 3px solid #d88b2c; outline-offset: 3px; }

@media (max-width: 1240px) {
  .header > .wrap.nav { width: calc(100% - 36px); gap: 10px; }
  .header .identity { max-width: 230px; }
  .header .nav-links a { padding-inline: 8px; font-size: .88rem; }
  .header .auth-actions .btn { padding-inline: 11px; font-size: .9rem; }
  .steps.five { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .products-grid.expanded { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@media (max-width: 1080px) {
  .header > .wrap.nav { display: grid !important; grid-template-columns: minmax(0, 1fr) auto; width: calc(100% - 32px); min-height: 72px; gap: 12px; }
  .header .menu-toggle { display: inline-flex !important; grid-column: 2; grid-row: 1; align-items: center; justify-content: center; width: 44px; height: 44px; border: 1px solid var(--tm-line); border-radius: 12px; background: #fff; color: var(--tm-forest); }
  .header .nav-links { display: none !important; grid-column: 1 / -1; grid-row: 2; flex-direction: column !important; align-items: stretch; justify-content: flex-start; gap: 4px; padding: 10px 0 4px; }
  .header .nav-links.open { display: flex !important; }
  .header .nav-links a { justify-content: flex-start; width: 100%; min-height: 44px; padding: 11px 13px; white-space: normal; font-size: 1rem; }
  .header .nav-links .mobile-auth { display: inline-flex !important; }
  .header .auth-actions { display: none !important; }
  .hero .hero-grid, .catalogue-hero .pagehero-grid, .two.feature-split { grid-template-columns: minmax(0, 1fr); }
  .hero .hero-image { height: clamp(300px, 52vw, 480px); }
  .catalogue-hero-stack { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .contact-layout { grid-template-columns: minmax(0, 1fr); }
  .products-grid.expanded { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .catalogue-intro-grid { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 760px) {
  .header > .wrap.nav { width: calc(100% - 24px); }
  .header .identity { max-width: calc(100% - 56px); }
  .header .identity img { flex-basis: 40px; width: 40px; height: 40px; max-width: 40px; max-height: 40px; }
  .hero { padding-top: 34px; }
  .hero h1 { max-width: 100%; font-size: clamp(2.35rem, 8vw, 3.6rem); }
  .hero .hero-image { height: 300px; border-radius: 22px; }
  .hero .hero-highlights { grid-template-columns: minmax(0, 1fr); }
  .hero .actions { align-items: stretch; }
  .hero .actions .btn { width: 100%; }
  .steps.five { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
  .steps.five .process-card .card-media { height: 170px; flex-basis: 170px; }
  .steps.five .process-card .card-inner { padding: 16px; }
  .catalogue-hero-stack { grid-template-columns: minmax(0, 1fr); }
  .catalogue-highlight { gap: 13px; padding: 14px; }
  .catalogue-highlight img { flex-basis: 84px; width: 84px; height: 84px; }
  .catalog-tools.clean { grid-template-columns: minmax(0, 1fr); }
  .catalog-tools .search { width: 100%; box-sizing: border-box; }
  .catalog-metrics { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .cta-panel-wide { grid-template-columns: minmax(0, 1fr); }
  .cta-panel-wide .cta-actions { flex-direction: column; align-items: stretch; }
  .cta-panel-wide .cta-actions .btn { width: 100%; white-space: normal; }
  .footer-grid { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 520px) {
  .section { padding-block: 36px; }
  .steps.five, .products-grid.expanded { grid-template-columns: minmax(0, 1fr); }
  .steps.five .process-card .card-media { height: 210px; flex-basis: 210px; }
  .products-grid.expanded .product-card img { height: 240px; }
  .catalog-metrics { grid-template-columns: minmax(0, 1fr); }
  .contact-card { padding: 16px; }
  .footer-brand img { flex-basis: 48px; width: 48px; height: 48px; max-width: 48px; max-height: 48px; }
}
/* Retouches de la vitrine V06 */
.hero.home-hero { padding-block: clamp(28px, 3.5vw, 52px); }
.hero.home-hero h1 { max-width: 25ch; font-size: clamp(1.72rem, 2.95vw, 3.02rem); line-height: 1.13 !important; }
#qualite-tracabilite .quality-visual { margin: 0; overflow: hidden; border-radius: 24px; box-shadow: 0 14px 38px #163a2422; }
#qualite-tracabilite .quality-visual img { display: block; width: 100%; aspect-ratio: 3 / 2; object-fit: cover; }
#qualite-tracabilite .tick { height: auto; min-height: 2.65rem; padding: .55rem .75rem; line-height: 1.45; }
.contact-section .social-panel { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 16px; padding: clamp(16px, 2.5vw, 28px); }
.contact-section .social-panel h3 { margin: 0; font-size: clamp(1rem, 1.6vw, 1.25rem); }
.contact-section .social-list { display: flex; gap: 8px; flex-wrap: wrap; }
.contact-section .social-list .social-pill { display: inline-grid; place-items: center; width: 46px; height: 46px; min-width: 46px; padding: 0; border: 1px solid #d7e5d9; border-radius: 14px; background: #edf5ee; color: #126044; }
.contact-section .social-list .social-pill.facebook { color: #164d98; background: #edf4ff; }
.contact-section .social-list .social-pill.youtube { color: #a6262d; background: #fff0ef; }
.contact-section .social-list .social-pill.instagram { color: #88366b; background: #faeef6; }
.contact-section .social-list .social-pill[href]:is(:hover, :focus-visible) { background: #126044; color: #fff; }
.contact-section .social-list .social-pill:disabled { opacity: .58; cursor: default; }
.about-dual-grid .about-surface .heading h2, .about-dual-grid .about-surface h3 { font-size: clamp(1.35rem, 2.2vw, 2.1rem); line-height: 1.2; }
.about-dual-grid .about-surface .numbered { font-size: clamp(1rem, 1.1vw, 1.125rem); font-weight: 400; line-height: 1.6; padding-inline-start: 1.45rem; }
.about-dual-grid .numbered li::marker { color: #17664a; font-weight: 700; }
.about-dual-grid .numbered strong { font-weight: 700; }
.about-member .eyebrow { font-size: .85rem; line-height: 1.5; }
.about-member h3 { margin-block: .55rem .7rem; }
.about-interaction .heading { margin-bottom: 1rem; }
.pagehero.catalogue-cover { padding-block: clamp(24px, 4vw, 58px); background: #edf5ed; }
.catalogue-cover .pagehero-grid { gap: 0; border: 1px solid #dbe5d7; border-radius: 28px; overflow: hidden; background: #fffdf7; box-shadow: var(--tm-shadow); }
.catalogue-cover .catalogue-cover-copy { padding: clamp(21px, 4vw, 56px); }
.catalogue-cover h1 { max-width: 20ch; font-size: clamp(1.85rem, 3.7vw, 3.55rem); line-height: 1.09; }
.catalogue-cover .catalogue-hero-stack { align-self: stretch; align-content: center; padding: clamp(16px, 3vw, 40px); background: radial-gradient(ellipse at 90% 0, #fae8d0, transparent 70%), #e5efe2; }
.catalogue-cover .catalogue-highlight { padding: clamp(10px, 1.6vw, 21px); border: 1px solid #e0e6da; }
.catalogue-cover .catalogue-highlight img { flex: 0 0 clamp(68px, 8vw, 108px); width: clamp(68px, 8vw, 108px); height: clamp(68px, 8vw, 108px); }
.compact-contact-card h3 { color: #fff; }
.compact-contact-card.catalogue-cta { background: linear-gradient(112deg, #103e2f, #185742); border-radius: 24px; padding: clamp(22px, 4vw, 46px); }
.compact-contact-card.catalogue-cta h3 { max-width: 29ch; font-size: clamp(1.38rem, 2.6vw, 2.2rem); line-height: 1.17; }
.compact-contact-card.catalogue-cta .cta-actions { flex: 0 0 auto; }
.compact-contact-card.catalogue-cta .btn.primary { background: #f8e3bc; border-color: #f8e3bc; color: #173c2d; }
.compact-contact-card.catalogue-cta .btn.primary:hover { background: #fff0d2; }
.compact-contact-card .btn.outline { background: transparent; color: #fff; }
.compact-contact-card .btn.outline:hover { background: #ffffff25; }
@media (max-width: 600px) {
  .hero.home-hero h1 { font-size: clamp(1.65rem, 7vw, 2.18rem); }
  .catalogue-cover .pagehero-grid { border-radius: 22px; }
  .compact-contact-card.catalogue-cta .cta-actions { width: 100%; }
  .compact-contact-card.catalogue-cta .btn { width: 100%; white-space: normal; }
}
/* === FIN LOT 10H === */
`;

function PatchStyle() {
  return <style>{patchStyles + responsiveStyles + designStyles}</style>;
}

function ScrollManager() {
  const location = useLocation();
  useEffect(() => {
    if (new URLSearchParams(location.search).get('contact') === '1') {
      requestAnimationFrame(() => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' }));
    } else if (location.hash) {
      requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }));
    } else {
      window.scrollTo(0, 0);
    }
  }, [location.pathname, location.hash, location.search]);
  return null;
}

function Header() {
  const workspace=useWorkspace(), location=useLocation();
  const [admin,setAdmin]=useState(false);
  useEffect(()=>{
    let active=true;
    if(PAGES_PREVIEW || !getV03SessionToken()) {setAdmin(false);return;}
    businessRequest<{user:{role:string}}>('me').then(({user})=>{if(active)setAdmin(user.role==='ADMIN');})
      .catch(()=>{if(active)setAdmin(false);});
    return ()=>{active=false;};
  },[location.pathname]);
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    function dismiss(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setOpen(false);
      toggle.current?.focus();
    }
    window.addEventListener('keydown', dismiss);
    return () => window.removeEventListener('keydown', dismiss);
  }, [open]);
  return (
    <header className="header">
      <div className="wrap nav">
        <Link to="/" className="identity" onClick={close}>
          <img src={workspaceLogo(workspace)} alt="Logo tomate" />
          <span>
            <b>{workspace.identity.site_name||'Tantsaha Miombona'}</b>
            <small>{workspace.settings.slogan||'Production · Transformation · Distribution'}</small>
          </span>
        </Link>
        <button ref={toggle} type="button" className="menu-toggle" onClick={() => setOpen(value => !value)}
          aria-controls="main-nav" aria-expanded={open} aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}>
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
        <nav id="main-nav" className={open ? 'nav-links open' : 'nav-links'} aria-label="Navigation principale">
          <NavLink to="/" end onClick={close}><Home size={17} /> Accueil</NavLink>
          <NavLink to="/a-propos" onClick={close}><Info size={17} /> À propos</NavLink>
          <NavLink to="/catalogue" onClick={close}><ShoppingBasket size={17} /> Catalogue</NavLink>
          <Link to="/?contact=1" onClick={close}><Mail size={17} /> Contact</Link>
          {admin && <NavLink to="/parametres" onClick={close}>Paramètres</NavLink>}
          <Link className="mobile-auth" to="/connexion" onClick={close}>Connexion</Link>
          <Link className="mobile-auth" to="/inscription" onClick={close}>Créer un compte</Link>
          <Link className="mobile-auth" to="/dashboard" onClick={close}>Tableau de bord</Link>
        </nav>
        <div className="auth-actions desktop-only">
          <Link className="btn outline dashboard-provisional" to="/dashboard">Tableau de bord</Link>
          <Link className="btn outline" to="/connexion">Connexion</Link>
          <Link className="btn primary" to="/inscription">Créer un compte</Link>
        </div>
      </div>
    </header>
  );
}

function MobileNavigation() {
  return (
    <nav className="mobile-dock" aria-label="Raccourcis mobiles">
      <NavLink to="/" end><Home size={21} aria-hidden="true" /><span>Accueil</span></NavLink>
      <NavLink to="/catalogue"><ShoppingBasket size={21} aria-hidden="true" /><span>Catalogue</span></NavLink>
      <NavLink to="/a-propos"><Info size={21} aria-hidden="true" /><span>À propos</span></NavLink>
      <NavLink to="/dashboard"><LayoutDashboard size={21} aria-hidden="true" /><span>Tableau de bord</span></NavLink>
    </nav>
  );
}

function Footer() {
  const workspace=useWorkspace();
  const {identity}=workspace;
  return (
    <footer className="footer">
      <div className="wrap footer-grid">
        <div>
          <div className="footer-brand">
            <img src={workspaceLogo(workspace)} alt="Logo Tantsaha Miombona" />
            <div>
              <strong>{identity.site_name||'Tantsaha Miombona'}</strong>
              <p>{workspace.settings.description||'Valoriser les produits transformés issus de la filière tomate locale.'}</p>
            </div>
          </div>
        </div>
        <div>
          <h4>Accès rapide</h4>
          <ul>
            <li><Link to="/">Accueil</Link></li>
            <li><Link to="/a-propos">À propos</Link></li>
            <li><Link to="/catalogue">Catalogue</Link></li>
            <li><Link to="/?contact=1">Contact</Link></li><li><Link to="/mentions-legales">Mentions légales</Link></li>
          </ul>
        </div>
        <div>
          <h4>Nous écrire</h4>
          <ul>
            <li><a href={`mailto:${identity.contact_email||contactInfo.email}`}>{identity.contact_email||contactInfo.email}</a></li>
            {identity.contact_phone && <li><a href={`tel:${identity.contact_phone.replace(/\s+/g,'')}`}>{identity.contact_phone}</a></li>}
            {identity.contact_address && <li>{identity.contact_address}</li>}

          </ul>
        </div>
      </div>
    </footer>
  );
}

function SectionTitle({ label, title, text }: { label: string; title: string; text?: string }) {
  return (
    <div className="heading">
      <span>{label}</span>
      <h2>{title}</h2>
      {text ? <p>{text}</p> : null}
    </div>
  );
}

function CTASection({ title, text, primaryLabel, primaryTo, secondaryLabel, secondaryTo }: { title: string; text: string; primaryLabel: string; primaryTo: string; secondaryLabel?: string; secondaryTo?: string }) {
  return (
    <section className="section cta-section">
      <div className="wrap cta-panel-wide">
        <div>
          <span className="eyebrow"><Leaf size={16} /> Passez à l’action</span>
          <h2>{title}</h2>
          <p>{text}</p>
        </div>
        <div className="cta-actions">
          <Link className="btn primary" to={primaryTo}>{primaryLabel} <ArrowRight size={18} /></Link>
          {secondaryLabel && secondaryTo ? <Link className="btn outline" to={secondaryTo}>{secondaryLabel}</Link> : null}
        </div>
      </div>
    </section>
  );
}

function CompactContactCTA({ title, text, catalogue = false }: { title: string; text: string; catalogue?: boolean }) {
  return (
    <section className="section compact-contact-cta">
      <div className="wrap">
        <div className={`compact-contact-card${catalogue ? ' catalogue-cta' : ''}`}>
          <div>
            <span className="eyebrow"><Mail size={16} /> Besoin d’un échange rapide ?</span>
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
          <div className="cta-actions">
            <Link className="btn primary" to="/?contact=1">Contacter l’équipe <ArrowRight size={18} /></Link>
            <Link className="btn outline" to={catalogue ? "/inscription" : "/catalogue"}>{catalogue ? "Devenir partenaire" : "Voir le catalogue"}</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function ContactSection() {
  const {identity}=useWorkspace();
  const socialLinks=socialBrands.map(([key,name])=>({key,name,link:validExternalLink(identity[key])})).filter(item=>item.link);
  const [contactBusy,setContactBusy] = useState(false);
  const [contactError,setContactError] = useState('');
  const [contactNotice,setContactNotice] = useState('');
  const contactKey = useRef<string>();
  const contactLocked = useRef(false);

  async function sendContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (contactLocked.current) return;
    contactLocked.current = true;
    setContactBusy(true);
    setContactError('');
    setContactNotice('');
    const form=event.currentTarget;
    try {
      contactKey.current ??= makeRequestKey();
      await businessRequest('contact','POST',{...Object.fromEntries(new FormData(form)),key:contactKey.current},false);
      form.reset();
      contactKey.current=undefined;
      setContactNotice('Demande enregistrée. L’équipe peut la consulter dans le tableau de bord.');
    } catch (error) {
      setContactError((error as Error).message);
    } finally {
      contactLocked.current=false;
      setContactBusy(false);
    }
  }
  return (
    <section className="section contact-section" id="contact">
      <div className="wrap">
        <SectionTitle
          label="Contact"
          title="Parlons de votre projet"
          text="Vous êtes producteur, point focal, distributeur ou partenaire ? Utilisez ce formulaire pour demander des informations sur les produits et les modalités de collaboration."
        />
        <div className="contact-layout">
          <div className="contact-card rich">
            <div className="contact-item"><Mail size={18} /><div><strong>E-mail</strong><span>{identity.contact_email||contactInfo.email}</span></div></div>
            <div className="contact-item"><Phone size={18} /><div><strong>Téléphone</strong><span>{identity.contact_phone||'Non renseigné'}</span></div></div>
            <div className="contact-item"><MapPin size={18} /><div><strong>Adresse</strong><span>{identity.contact_address||'Non renseignée'}</span></div></div>
            <div className="contact-map-card">
              <img loading="lazy" src={asset('v06/contact.webp')} alt="Une équipe accueille un partenaire pour échanger sur les produits" />
              <div>
                <h3>Accueil des partenaires</h3>
                <p>Accueil des partenaires, présentation des produits et échanges autour de la filière tomate locale.</p>
              </div>
            </div>
          </div>
          <div className="contact-card form-card">
            <h3>Envoyer un message</h3>
            {PAGES_PREVIEW ? <p>Ouvrez l’application locale pour enregistrer une demande.</p> :
              <form className="contact-form" onSubmit={sendContact}>
                <label>Nom complet<input name="name" type="text" placeholder="Votre nom" required minLength={2} maxLength={120} /></label>
                <label>Adresse e-mail<input name="email" type="email" placeholder="nom@domaine.mg" required maxLength={254} /></label>
                <label>Objet<select name="subject" defaultValue="Demande d'information"><option>Demande d'information</option><option>Adhésion producteur</option><option>Partenariat distribution</option><option>Catalogue produits</option></select></label>
                <label>Message<textarea name="message" rows={5} placeholder="Décrivez votre besoin ou votre projet..." required minLength={10} maxLength={2000} /></label>
                <button className="btn primary" type="submit" disabled={contactBusy}>{contactBusy?'Enregistrement…':'Enregistrer la demande'}</button>
                {contactError && <p role="alert" className="business-error">{contactError}</p>}
                {contactNotice && <p role="status" className="business-status">{contactNotice}</p>}
              </form>}

          </div>
        </div>
        {socialLinks.length>0 && <div className="social-panel">
          <h3>Retrouvez-nous sur les réseaux</h3>
          <div className="social-list">{socialLinks.map(({key,name,link})=>
            <a key={key} href={link} className={`social-pill tm-brand ${key}`} aria-label={name} title={name} target="_blank" rel="noopener noreferrer">
              {key==='web'?<Globe size={21} aria-hidden="true"/>:
                <span aria-hidden="true" style={{maskImage:`url(${BASE}assets/brands/${key}.svg)`}}/>}
            </a>)}</div>
        </div>}

      </div>
    </section>
  );
}

function HomePage() {
  return (
    <>
      <section className="hero home-hero">
        <div className="wrap hero-grid">
          <div className="home-intro">
            <div className="home-copy">
              <span className="eyebrow"><Leaf size={16} /> Filière tomate · Madagascar</span>
              <h1>Une plateforme claire pour présenter, organiser et valoriser les produits de la filière tomate.</h1>
              <p>Tantsaha Miombona met en relation producteurs, points focaux, unité de transformation, distributeurs et consommateurs autour d’une même chaîne de valeur.</p>
            </div>
            <div className="actions">
              <Link className="btn primary" to="/catalogue">Voir le catalogue <ArrowRight size={18} /></Link>
              <Link className="btn outline" to="/a-propos">Découvrir l’établissement</Link>
              <Link className="btn quiet" to="/inscription">Devenir membre</Link>
            </div>
            <div className="hero-highlights">
              <div><CheckCircle2 size={18} /> Produits transformés mieux présentés</div>
              <div><CheckCircle2 size={18} /> Parcours membres plus lisibles</div>
              <div><CheckCircle2 size={18} /> Contact rapide depuis l’accueil</div>
            </div>
          </div>
          <img className="hero-image"
            src={asset('hero_unite_transformation.jpg')}
            srcSet={`${asset('v09/hero-640.webp')} 640w, ${asset('v09/hero-1200.webp')} 1200w`}
            sizes="(max-width: 760px) 95vw, (max-width: 1080px) 42vw, 570px"
            fetchPriority="high"
            alt="Unité de transformation de tomates" />
        </div>
      </section>

      <section className="section soft">
        <div className="wrap">
          <SectionTitle
            label="Notre mission"
            title="Relier les acteurs d’une même filière"
            text="La plateforme aide à mieux comprendre le parcours des produits transformés et prépare les futurs espaces membres pour la gestion des commandes et informations métier."
          />
          <div className="info-grid four">
            <article className="info-card icon-strong"><Sprout size={30} /><h3>Producteurs</h3><p>Présenter les productions, les périodes et les volumes disponibles.</p></article>
            <article className="info-card icon-strong"><Users size={30} /><h3>Points focaux</h3><p>Coordonner les collectes, centraliser les échanges et préparer les flux.</p></article>
            <article className="info-card icon-strong"><Factory size={30} /><h3>Transformation</h3><p>Mettre en valeur les produits finis et la qualité de conditionnement.</p></article>
            <article className="info-card icon-strong"><ShoppingBasket size={30} /><h3>Marché</h3><p>Faciliter la découverte des gammes par les distributeurs et consommateurs.</p></article>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <SectionTitle
            label="Processus métier"
            title="De la récolte à la distribution"
            text="Une lecture simple des principales étapes de la chaîne de valeur, avec des visuels mieux alignés sur chaque étape."
          />
          <div className="steps five">
            {processSteps.map((step) => {
              const Icon = step.icon;
              const processTargets: Record<string, string> = {
                Production: '/a-propos#production-locale',
                Coordination: '/a-propos#coordination-flux',
                Collecte: '/a-propos#coordination-flux',
                Transformation: '/a-propos#transformation-locale',
                Distribution: '/catalogue',
              };
              const processTarget = processTargets[step.title] || '/a-propos';
              return (
                <article className="card process-card" key={step.title}>
                  <img loading="lazy" className="card-media" src={step.image} alt={step.title} />
                  <div className="card-inner">
                    <span className="icon large"><Icon size={22} /></span>
                    <h3>{step.title}</h3>
                    <p>{step.text}</p>
                    <Link className="text-link process-card-link" to={processTarget}>En savoir plus <ArrowRight size={16} /></Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section soft">
        <div className="wrap two feature-split">
          <div>
            <SectionTitle
              label="Produits transformés"
              title="Découvrez le catalogue"
              text="Une gamme illustrée avec des visuels dédiés, pensée pour présenter proprement les produits aux visiteurs."
            />
            <div className="benefit-list">
              <div className="tick"><PackageCheck size={18} /> Présentation claire de la gamme</div>
              <div className="tick"><ShieldCheck size={18} /> Lecture plus professionnelle pour les visiteurs</div>
              <div className="tick"><Mail size={18} /> Contact centralisé depuis l’accueil</div>
            </div>
            <div className="actions compact">
              <Link className="btn primary" to="/catalogue">Voir le catalogue <ArrowRight size={18} /></Link>
            </div>
          </div>
          <div className="catalogue-hero-stack">
            <article className="catalogue-highlight">
              <img loading="lazy" src={catalogueAsset('sauce-tomate-artisanale.png')} alt="Sauce tomate artisanale" />
              <div><strong>Sauce tomate artisanale</strong><span>Sauces et préparations</span></div>
            </article>
            <article className="catalogue-highlight">
              <img loading="lazy" src={catalogueAsset('tomates-sechees.png')} alt="Tomates séchées" />
              <div><strong>Gamme diversifiée</strong><span>Sauces, concentrés, épicerie fine</span></div>
            </article>
          </div>
        </div>
      </section>

      <section className="section" id="qualite-tracabilite">
        <div className="wrap two feature-split">
          <div>
            <SectionTitle label="Qualité et traçabilité" title="Suivre chaque produit depuis son origine"
              text="Les producteurs, parcelles, lots, contrôles et transformations sont reliés dans le registre de production." />
            <div className="benefit-list">
              {['Identification des lots','Contrôle qualité à réception','Enregistrement des écarts','Traçabilité ascendante et descendante'].map(label =>
                <div key={label} className="tick"><CheckCircle2 size={18}/>{label}</div>)}
            </div>
          </div>
          <figure className="quality-visual">
            <img loading="lazy" src={asset('v06/qualite.webp')} alt="Contrôle de tomates en caisse avec étiquette de lot et fiche de suivi"/>
          </figure>
        </div>
      </section>

      <CTASection
        title="Vous souhaitez acheter ou distribuer nos produits ?"
        text="Consultez les produits disponibles, découvrez les gammes et utilisez le formulaire de contact pour échanger avec l’équipe."
        primaryLabel="Découvrir le catalogue"
        primaryTo="/catalogue"
        secondaryLabel="Nous contacter"
        secondaryTo="/?contact=1"
      />

      <ContactSection />
    </>
  );
}

function AboutPage() {
  return (
    <>
      <section className="pagehero">
        <div className="wrap pagehero-grid">
          <div>
            <span className="eyebrow"><Info size={16} /> À propos</span>
            <h1>Une vitrine plus claire pour l’établissement, les acteurs de la filière et les futurs membres.</h1>
            <p>Tantsaha Miombona présente la chaîne de valeur locale, la gamme de produits, les avantages du réseau et la manière d’interagir avec l’application avant l’ouverture complète du dashboard métier.</p>
            <div className="hero-highlights about-highlights">
              <div><CheckCircle2 size={18} /> Présentation de l’établissement</div>
              <div><CheckCircle2 size={18} /> Parcours membres expliqués</div>
              <div><CheckCircle2 size={18} /> Utilisation simple pour le public</div>
            </div>
          </div>
          <img src={asset('point_focal_producteurs.jpg')} alt="Rencontre entre acteurs de la filière" className="pagehero-image" />
        </div>
        <div className="wrap about-kpis">
          <article><strong>5</strong><span>étapes métier clairement illustrées</span></article>
          <article><strong>8</strong><span>produits transformés mis en vitrine</span></article>
          <article><strong>3</strong><span>familles de produits présentées</span></article>
          <article><strong>1</strong><span>point d’entrée public pour contacter l’équipe</span></article>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <SectionTitle
            label="Présentation de l’établissement"
            title="Ce que la plateforme met en valeur aujourd’hui"
            text="Une page étudiée pour présenter l’activité, les avantages, le processus et les parcours membres sans répétition inutile."
          />
          <div className="about-pillars">
            <article id="production-locale">
              <img loading="lazy" src={asset('v06/producteurs.webp')} alt="Deux producteurs présentent leur récolte de tomates" />
              <div className="content">
                <h3>Valoriser la production locale</h3>
                <p>Les producteurs membres sont au cœur de la plateforme. L’objectif est de rendre la filière plus visible, mieux organisée et mieux reliée au marché.</p>
              </div>
            </article>
            <article id="coordination-flux">
              <img loading="lazy" src={asset('v06/flux.webp')} alt="Tri, pesée et regroupement des caisses de tomates" />
              <div className="content">
                <h3>Organiser les flux</h3>
                <p>Les points focaux, la collecte et la préparation logistique sont expliqués avec un langage clair pour aider les partenaires à comprendre le fonctionnement.</p>
              </div>
            </article>
            <article id="transformation-locale">
              <img loading="lazy" src={asset('v06/atelier.webp')} alt="Conditionnement de sauce tomate dans l’atelier" />
              <div className="content">
                <h3>Montrer la transformation</h3>
                <p>L’unité de transformation, les produits finis et leur distribution sont présentés de manière professionnelle pour renforcer la confiance des visiteurs.</p>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="section soft">
        <div className="wrap about-dual-grid">
          <div className="about-surface">
            <SectionTitle
              label="Avantages"
              title="Pourquoi la plateforme est utile ?"
              text="Elle sert de vitrine professionnelle aujourd’hui, puis de base de travail pour les services membres de demain."
            />
            <ul className="about-list">
              <li>Présenter les produits transformés avec des visuels dédiés et cohérents.</li>
              <li>Expliquer le rôle de chaque acteur : producteur, point focal, unité, distributeur, consommateur.</li>
              <li>Préparer les futurs parcours de précommandes, de suivi des lots, d’achats et d’historiques.</li>
              <li>Centraliser le contact public sur une seule section claire : la page d’accueil.</li>
            </ul>
          </div>
          <div className="about-surface about-interaction">
            <SectionTitle
              label="Comment interagir avec l’application ?"
              title="Une navigation simple pour les visiteurs"
              text="Chaque page a un rôle précis afin de simplifier l’expérience utilisateur."
            />
            <ol className="numbered">
              <li><strong>Découvrir :</strong> parcourir l’accueil, la page à propos et le catalogue.</li>
              <li><strong>Comprendre :</strong> voir les produits, les avantages et le processus métier.</li>
              <li><strong>Contacter :</strong> utiliser le formulaire de l’accueil pour les demandes concrètes.</li>
              <li><strong>S’inscrire :</strong> préparer un parcours membre selon son profil.</li>
            </ol>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <SectionTitle
            label="Parcours membres"
            title="Comment devenir membre de la plateforme ?"
            text="Deux parcours principaux sont mis en avant dès la page À propos."
          />
          <div className="about-dual-grid">
            <article className="about-surface about-member">
              <span className="eyebrow"><Sprout size={16} /> Producteurs · Points focaux</span>
              <h3>Rejoindre la plateforme comme acteur de terrain</h3>
              <ol className="numbered">
                <li>Créer un compte et choisir le profil « Producteur » ou « Point focal ».</li>
                <li>Renseigner la zone d’activité, les cultures, la période de disponibilité et les volumes.</li>
                <li>Soumettre la demande pour validation par l’équipe d’administration.</li>
                <li>Accéder ensuite aux modules de précommandes, de lots, de validations et d’historiques.</li>
              </ol>
            </article>
            <article className="about-surface about-member">
              <span className="eyebrow"><ShoppingBasket size={16} /> Distributeurs · Consommateurs</span>
              <h3>Rejoindre la plateforme comme acheteur ou partenaire</h3>
              <ol className="numbered">
                <li>Consulter la gamme sur le catalogue public pour identifier les produits adaptés.</li>
                <li>Créer un compte membre et choisir le profil « Distributeur » ou « Consommateur ».</li>
                <li>Exprimer le besoin d’achat, d’approvisionnement ou de partenariat commercial.</li>
                <li>Retrouver ensuite ses commandes, situations d’achats et historiques dans l’espace membre.</li>
              </ol>
            </article>
          </div>
        </div>
      </section>

      <section className="section soft">
        <div className="wrap">
          <SectionTitle
            label="Lecture rapide"
            title="Du premier contact au futur espace membre"
            text="Un résumé visuel du parcours utilisateur."
          />
          <div className="about-journey">
            <article><strong>01</strong><h3>Découvrir</h3><p>Le visiteur parcourt l’accueil, À propos et le catalogue.</p></article>
            <article><strong>02</strong><h3>Choisir</h3><p>Il identifie son profil et comprend les avantages de la plateforme.</p></article>
            <article><strong>03</strong><h3>Contacter</h3><p>Il utilise la section contact de l’accueil pour demander des informations ou une adhésion.</p></article>
            <article><strong>04</strong><h3>Accéder</h3><p>Après validation, il retrouvera ses modules métier dans le dashboard adapté à son rôle.</p></article>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap about-gallery">
          <div className="main-visual">
            <img src={asset('hero_unite_transformation.jpg')} alt="Transformation des produits" />
          </div>
          <div className="side-visual">
            <img loading="lazy" src={catalogueAsset('confiture-tomates.png')} alt="Produit transformé" />
            <div className="copy">
              <span className="eyebrow"><PackageCheck size={16} /> Produits finis</span>
              <h3>Une gamme prête à être mieux distribuée</h3>
              <p>La page À propos renforce maintenant le lien entre l’établissement, le processus de production et la présentation des produits transformés.</p>
            </div>
          </div>
        </div>
      </section>

      <CompactContactCTA
        title="Une question sur les produits ou sur l’adhésion ?"
        text="Toutes les prises de contact publiques passent par la section contact de la page d’accueil, afin de garder une navigation propre et éviter les répétitions."
      />
    </>
  );
}

function ProductCard({ product }: { product: Product }) {
  return (
    <article className="product-card">
      <div className="product-image-wrap">
        <img loading="lazy" src={catalogueAsset(product.image)} alt={product.name} />
        {product.highlight ? <span className="product-badge">{product.highlight}</span> : null}
      </div>
      <div className="product-body">
        <div className="product-topline">
          <span>{product.code}</span>
          <span className="pill">{product.category}</span>
        </div>
        <h3>{product.name}</h3>
        <p className="product-short">{product.short}</p>
        <p className="product-desc">{product.description}</p>
        <div className="product-meta"><strong>{product.price}</strong><span>{product.unit}</span></div>
        <Link to="/?contact=1" className="text-link">Demander ce produit <ArrowRight size={16} /></Link>
      </div>
    </article>
  );
}

function CataloguePage() {
  const [category, setCategory] = useState<string>('Tous');
  const [search, setSearch] = useState('');
  const filtered = useMemo(() => {
    return products.filter((product) => {
      const byCategory = category === 'Tous' || product.category === category;
      const q = search.toLowerCase();
      const bySearch = !q || `${product.name} ${product.description} ${product.short}`.toLowerCase().includes(q);
      return byCategory && bySearch;
    });
  }, [category, search]);

  return (
    <>
      <section className="pagehero catalogue-hero catalogue-cover">
        <div className="wrap pagehero-grid">
          <div className="catalogue-cover-copy">
            <span className="eyebrow"><ShoppingBasket size={16} /> Catalogue</span>
            <h1>Les produits de notre filière tomate</h1>
            <p>Découvrez les sauces, les conserves et les produits d’épicerie transformés localement.</p>
            <div className="actions compact">
              <Link className="btn primary" to="/?contact=1">Demander les disponibilités</Link>
              <Link className="btn outline" to="/inscription">Devenir partenaire</Link>
            </div>
          </div>
          <div className="catalogue-hero-stack">
            <article className="catalogue-highlight">
              <img loading="lazy" src={catalogueAsset('sauce-tomate-artisanale.png')} alt="Sauce tomate" />
              <div><strong>Sauce tomate artisanale</strong><span>Sauces et préparations</span></div>
            </article>
            <article className="catalogue-highlight">
              <img loading="lazy" src={catalogueAsset('tomates-sechees.png')} alt="Tomates séchées" />
              <div><strong>Tomates séchées</strong><span>Épicerie fine</span></div>
            </article>
          </div>
        </div>
      </section>

      <section className="section soft">
        <div className="wrap">
          <div className="catalog-tools clean" id="recherche-catalogue">
            <label className="search">
              <Search size={18} />
              <input value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Rechercher un produit" placeholder="Rechercher un produit..." />
            </label>
            <div className="filter-group">
              {['Tous', 'Sauces', 'Conserves', 'Épicerie'].map((item) => (
                <button
                  key={item}
                  type="button"
                  className={category === item ? 'filter active' : 'filter'}
                  aria-pressed={category === item}
                  onClick={() => setCategory(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
          <div className="catalogue-intro-grid">
            <div className="catalog-note public-note"><CheckCircle2 size={20} /><p>Catalogue public simplifié : pour connaître les quantités, conditions de commande ou livraisons, utilisez le contact de l’accueil.</p></div>
            <div className="catalog-metrics">
              <div><strong>{products.length}</strong><span>produits visibles</span></div>
              <div><strong>3</strong><span>familles de produits</span></div>
              <div><strong>100 %</strong><span>visuels dédiés au catalogue</span></div>
            </div>
          </div>
          {filtered.length ? (
            <div className="products-grid expanded">
              {filtered.map((product) => <ProductCard key={product.code} product={product} />)}
            </div>
          ) : (
            <div className="no-results">Aucun produit ne correspond à votre recherche.</div>
          )}
        </div>
      </section>

      <CompactContactCTA
        catalogue
        title="Besoin d’un devis, d’une commande ou d’un partenariat ?"
        text="Précisez les produits, les quantités et le délai souhaité pour votre demande."
      />
    </>
  );
}

function PreviewAccess() {
  return <section className="wrap section">
    <h1>Aperçu de Tantsaha Miombona</h1>
    <p>La version publique permet d’explorer le tableau de bord avec des données fictives. Les comptes, les saisies et les réglages sont disponibles dans l’application locale.</p>
    <Link className="btn primary" to="/dashboard">Voir le tableau de bord de démonstration</Link>
  </section>;
}

function App() {
  const Router = PAGES_PREVIEW ? HashRouter : BrowserRouter;
  return (
    <Router basename={PAGES_PREVIEW ? undefined : ROUTER_BASE}>
      <WorkspaceProvider preview={PAGES_PREVIEW}>
      <PatchStyle />
      <ScrollManager />
      <Header />
      <main>
        <Routes>
          <Route path="/mentions-legales" element={<LegalPage />} />
          <Route path="/parametres" element={PAGES_PREVIEW ? <PreviewAccess /> : <WorkspaceSettings />} />
          <Route path="/admin-parametres" element={PAGES_PREVIEW ? <PreviewAccess /> : <ParametresAdminV03 />} />
          <Route path="/catalogue-dynamique" element={PAGES_PREVIEW ? <CataloguePage /> : <CatalogueSqlitePublicV03 />} />
          <Route path="/gestion-produits-sqlite" element={PAGES_PREVIEW ? <PreviewAccess /> : <ProduitsSqliteAdminV03 />} />
          <Route path="/" element={<HomePage />} />
          <Route path="/a-propos" element={<AboutPage />} />
          <Route path="/catalogue" element={<CataloguePage />} />
          <Route path="/connexion" element={<V03Login preview={PAGES_PREVIEW} />} />
          <Route path="/commerce" element={PAGES_PREVIEW ? <PreviewAccess /> : <CommercePage />} />
          <Route path="/demandes-contact" element={PAGES_PREVIEW ? <PreviewAccess /> : <ContactInbox />} />
          <Route path="/inscription" element={PAGES_PREVIEW ? <PreviewAccess /> : <V03Register />} />
          <Route path="/mon-espace" element={PAGES_PREVIEW ? <PreviewAccess /> : <V03Account />} />
          <Route path="/dashboard" element={<OperationsDashboard preview={PAGES_PREVIEW} /> } />
        </Routes>
      </main>
      <Footer />
      <MobileNavigation />
      </WorkspaceProvider>
    </Router>
  );
}

if (PAGES_PREVIEW && !window.location.hash) {
  window.history.replaceState(window.history.state, '', '#/connexion');
}

createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
