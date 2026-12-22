#!/usr/bin/env node
/**
 * Repeatable SEO, Security Posture, CSS Token & Bundle Budget Regression Audit.
 *
 * Runs locally via `npm run test:audit` (and as part of `npm run verify` & CI)
 * against the compiled production build (`dist/`) and repository config files.
 * Set `GITHUB_STEP_SUMMARY` (automatic in GitHub Actions) to emit a concise
 * Markdown dashboard table alongside exit-code enforcement.
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

const BUDGETS = {
  maxSingleJsRawKb: 450,
  maxSingleJsGzipKb: 130,
  maxTotalJsGzipKb: 220,
  maxTotalCssRawKb: 85,
  maxOgImageKb: 300,
  maxTitleChars: 60,
  minDescChars: 80,
  maxDescChars: 160,
};

const errors = [];
const summaryRows = [];

function fail(category, msg) {
  errors.push(`[${category}] ${msg}`);
}

function walkFiles(dir, exts, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'dist') {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, exts, out);
    } else if (!exts || exts.some((ext) => entry.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

function decodeHtmlEntities(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function getAttr(html, tagRegex) {
  const m = html.match(tagRegex);
  return m ? decodeHtmlEntities(m[1].trim()) : null;
}

// ---------------------------------------------------------------------------
// 1. SEO, Metadata, Structured Data & PWA Asset Checks
// ---------------------------------------------------------------------------
const distHtmlPath = path.join(DIST, 'index.html');
if (!fs.existsSync(distHtmlPath)) {
  fail('Build', 'dist/index.html not found — run `npm run build` before `npm run test:audit`.');
} else {
  const html = fs.readFileSync(distHtmlPath, 'utf8');

  const title = getAttr(html, /<title>([\s\S]*?)<\/title>/i);
  if (!title) {
    fail('SEO', 'Missing <title> tag in dist/index.html.');
  } else if (title.length > BUDGETS.maxTitleChars) {
    fail('SEO', `<title> is ${title.length} chars (max ${BUDGETS.maxTitleChars} to avoid SERP truncation): "${title}"`);
  }

  const desc = getAttr(html, /<meta\s+[^>]*name="description"[^>]*content="([^"]*)"/i);
  if (!desc) {
    fail('SEO', 'Missing <meta name="description"> in dist/index.html.');
  } else if (desc.length < BUDGETS.minDescChars || desc.length > BUDGETS.maxDescChars) {
    fail(
      'SEO',
      `<meta name="description"> is ${desc.length} chars (expected ${BUDGETS.minDescChars}–${BUDGETS.maxDescChars}).`
    );
  }

  const canonical = getAttr(html, /<link\s+[^>]*rel="canonical"[^>]*href="([^"]*)"/i);
  if (!canonical || !canonical.startsWith('https://')) {
    fail('SEO', `Missing or non-HTTPS canonical link (got: ${canonical}).`);
  }

  const requiredMeta = [
    ['og:title', /property="og:title"[^>]*content="([^"]+)"/i],
    ['og:description', /property="og:description"[^>]*content="([^"]+)"/i],
    ['og:url', /property="og:url"[^>]*content="https:\/\/[^"]+"/i],
    ['og:image', /property="og:image"[^>]*content="https:\/\/[^"]+"/i],
    ['og:image:alt', /property="og:image:alt"[^>]*content="([^"]+)"/i],
    ['twitter:card', /name="twitter:card"[^>]*content="summary_large_image"/i],
    ['twitter:title', /name="twitter:title"[^>]*content="([^"]+)"/i],
    ['twitter:description', /name="twitter:description"[^>]*content="([^"]+)"/i],
    ['twitter:image', /name="twitter:image"[^>]*content="https:\/\/[^"]+"/i],
    ['twitter:image:alt', /name="twitter:image:alt"[^>]*content="([^"]+)"/i],
  ];
  for (const [name, re] of requiredMeta) {
    if (!re.test(html)) {
      fail('SEO', `Missing or invalid meta tag: ${name}`);
    }
  }

  const jsonLdMatch = html.match(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/i);
  if (!jsonLdMatch) {
    fail('SEO', 'Missing JSON-LD structured data script.');
  } else {
    try {
      const ld = JSON.parse(jsonLdMatch[1]);
      if (ld['@context'] !== 'https://schema.org' || ld['@type'] !== 'WebApplication') {
        fail('SEO', 'JSON-LD must declare @context https://schema.org and @type WebApplication.');
      }
      for (const field of ['name', 'url', 'description', 'author', 'offers', 'featureList']) {
        if (!ld[field]) {
          fail('SEO', `JSON-LD WebApplication missing required field: ${field}`);
        }
      }
    } catch (err) {
      fail('SEO', `Invalid JSON-LD syntax: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  if (!/<noscript>[\s\S]*<h1>/i.test(html)) {
    fail('SEO', 'Missing <noscript> fallback with semantic <h1>.');
  }

  // Static SEO / PWA files
  for (const rel of ['robots.txt', 'sitemap.xml', 'manifest.webmanifest', 'og-image.png', 'jb-icon.svg']) {
    const filePath = path.join(DIST, rel);
    if (!fs.existsSync(filePath)) {
      fail('SEO', `Missing built public asset: dist/${rel}`);
    }
  }

  const robotsPath = path.join(DIST, 'robots.txt');
  if (fs.existsSync(robotsPath)) {
    const robots = fs.readFileSync(robotsPath, 'utf8');
    if (!/Sitemap:\s*https:\/\//i.test(robots)) {
      fail('SEO', 'robots.txt is missing an HTTPS Sitemap directive.');
    }
    if (!/Disallow:\s*\/api\//i.test(robots)) {
      fail('SEO', 'robots.txt should disallow /api/.');
    }
  }

  const sitemapPath = path.join(DIST, 'sitemap.xml');
  if (fs.existsSync(sitemapPath)) {
    const sitemap = fs.readFileSync(sitemapPath, 'utf8');
    if (!/<loc>https:\/\/jbfit\.studio\/<\/loc>/.test(sitemap)) {
      fail('SEO', 'sitemap.xml is missing canonical https://jbfit.studio/ entry.');
    }
  }

  const manifestPath = path.join(DIST, 'manifest.webmanifest');
  if (fs.existsSync(manifestPath)) {
    try {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      for (const key of ['name', 'short_name', 'description', 'start_url', 'display', 'icons']) {
        if (!manifest[key]) fail('PWA', `manifest.webmanifest missing "${key}"`);
      }
    } catch (err) {
      fail('PWA', `Invalid manifest.webmanifest JSON: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  const ogImagePath = path.join(DIST, 'og-image.png');
  if (fs.existsSync(ogImagePath)) {
    const ogKb = fs.statSync(ogImagePath).size / 1024;
    if (ogKb > BUDGETS.maxOgImageKb) {
      fail('SEO', `og-image.png is ${ogKb.toFixed(1)} KB (max ${BUDGETS.maxOgImageKb} KB for messaging unfurls).`);
    }
    summaryRows.push(['OG Image Size', `${ogKb.toFixed(1)} KB`, `≤ ${BUDGETS.maxOgImageKb} KB`]);
  }

  const faviconSvgPath = path.join(DIST, 'favicon.svg');
  if (fs.existsSync(faviconSvgPath)) {
    const favSvg = fs.readFileSync(faviconSvgPath, 'utf8');
    if (favSvg.includes('#863bff') || favSvg.includes('#7e14ff')) {
      fail('SEO', 'dist/favicon.svg still contains the default Vite template lightning icon.');
    }
  }

  summaryRows.push(['SEO Title Length', `${title?.length ?? 0} chars`, `≤ ${BUDGETS.maxTitleChars} chars`]);
  summaryRows.push([
    'Meta Description Length',
    `${desc?.length ?? 0} chars`,
    `${BUDGETS.minDescChars}–${BUDGETS.maxDescChars} chars`,
  ]);
}

// ---------------------------------------------------------------------------
// 2. CSS Custom Property Integrity (catch undefined var(--...) references)
// ---------------------------------------------------------------------------
const cssPath = path.join(ROOT, 'src', 'index.css');
if (fs.existsSync(cssPath)) {
  const cssContent = fs.readFileSync(cssPath, 'utf8');
  const definedVars = new Set(
    Array.from(cssContent.matchAll(/(--[a-zA-Z0-9-]+)\s*:/g), (m) => m[1])
  );
  const srcFiles = walkFiles(path.join(ROOT, 'src'), ['.ts', '.tsx', '.css']);
  const missingVars = new Map();
  for (const file of srcFiles) {
    const text = fs.readFileSync(file, 'utf8');
    for (const m of text.matchAll(/var\((--[a-zA-Z0-9-]+)\)/g)) {
      const varName = m[1];
      if (!definedVars.has(varName)) {
        const rel = path.relative(ROOT, file);
        missingVars.set(varName, rel);
      }
    }
  }
  for (const [varName, rel] of missingVars) {
    fail('CSS', `Undefined CSS custom property var(${varName}) referenced in ${rel}`);
  }
}

// ---------------------------------------------------------------------------
// 3. Security Headers (netlify.toml), XSS/Eval & Prohibited-Terms Guards
// ---------------------------------------------------------------------------
const netlifyTomlPath = path.join(ROOT, 'netlify.toml');
if (!fs.existsSync(netlifyTomlPath)) {
  fail('Security', 'netlify.toml not found.');
} else {
  const toml = fs.readFileSync(netlifyTomlPath, 'utf8');
  const requiredHeaders = [
    ['Content-Security-Policy', /Content-Security-Policy\s*=\s*"([^"]+)"/],
    ['Strict-Transport-Security', /Strict-Transport-Security\s*=\s*"max-age=\d+/],
    ['X-Content-Type-Options', /X-Content-Type-Options\s*=\s*"nosniff"/],
    ['X-Frame-Options', /X-Frame-Options\s*=\s*"DENY"/],
    ['Referrer-Policy', /Referrer-Policy\s*=\s*"strict-origin-when-cross-origin"/],
    ['Permissions-Policy', /Permissions-Policy\s*=\s*"[^"]*bluetooth=\(self\)/],
  ];
  for (const [hdr, re] of requiredHeaders) {
    if (!re.test(toml)) {
      fail('Security', `netlify.toml is missing hardened header: ${hdr}`);
    }
  }
  const cspMatch = toml.match(/Content-Security-Policy\s*=\s*"([^"]+)"/);
  if (cspMatch) {
    const csp = cspMatch[1];
    if (csp.includes('unsafe-eval')) {
      fail('Security', "CSP must not permit 'unsafe-eval'.");
    }
    if (/script-src[^;]*unsafe-inline/.test(csp)) {
      fail('Security', "CSP script-src must not permit 'unsafe-inline'.");
    }
    if (!csp.includes("object-src 'none'")) {
      fail('Security', "CSP must include object-src 'none'.");
    }
    if (!csp.includes("frame-ancestors 'none'")) {
      fail('Security', "CSP must include frame-ancestors 'none'.");
    }
  }
}

const codeFiles = [
  ...walkFiles(path.join(ROOT, 'src'), ['.ts', '.tsx', '.js', '.mjs']),
  ...walkFiles(path.join(ROOT, 'netlify'), ['.js', '.mjs', '.ts']),
  path.join(ROOT, 'index.html'),
].filter((f) => fs.existsSync(f));

const PROHIBITED_BRANDING_RE = /\botf\b|orangetheory|\bsplat\b|\bsplats\b|splatpoints/i;
const DANGEROUS_PATTERNS = [
  ['dangerouslySetInnerHTML', /\bdangerouslySetInnerHTML\b/],
  ['eval()', /\beval\s*\(/],
  ['new Function()', /\bnew\s+Function\s*\(/],
];

for (const file of codeFiles) {
  const rel = path.relative(ROOT, file);
  const text = fs.readFileSync(file, 'utf8');
  if (PROHIBITED_BRANDING_RE.test(text)) {
    fail('Compliance', `Prohibited third-party branding term found in ${rel}`);
  }
  if (!rel.includes('__tests__') && !rel.endsWith('.html')) {
    for (const [label, re] of DANGEROUS_PATTERNS) {
      if (re.test(text)) {
        fail('Security', `Disallowed unsafe sink (${label}) found in ${rel}`);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 4. Production Bundle Size Budget Checks
// ---------------------------------------------------------------------------
const assetsDir = path.join(DIST, 'assets');
const assetMetrics = [];
if (fs.existsSync(assetsDir)) {
  let maxJsRawKb = 0;
  let maxJsGzipKb = 0;
  let totalJsGzipKb = 0;
  let totalCssRawKb = 0;

  for (const name of fs.readdirSync(assetsDir).sort()) {
    const full = path.join(assetsDir, name);
    if (!fs.statSync(full).isFile()) continue;
    const rawBuf = fs.readFileSync(full);
    const rawKb = rawBuf.length / 1024;
    const gzipKb = zlib.gzipSync(rawBuf, { level: 9 }).length / 1024;

    if (name.endsWith('.js')) {
      assetMetrics.push({ name, type: 'JS', rawKb, gzipKb });
      totalJsGzipKb += gzipKb;
      if (rawKb > maxJsRawKb) maxJsRawKb = rawKb;
      if (gzipKb > maxJsGzipKb) maxJsGzipKb = gzipKb;
      if (rawKb > BUDGETS.maxSingleJsRawKb) {
        fail('Bundle', `${name} is ${rawKb.toFixed(1)} KB raw (budget ≤ ${BUDGETS.maxSingleJsRawKb} KB).`);
      }
      if (gzipKb > BUDGETS.maxSingleJsGzipKb) {
        fail('Bundle', `${name} is ${gzipKb.toFixed(1)} KB gzip (budget ≤ ${BUDGETS.maxSingleJsGzipKb} KB).`);
      }
    } else if (name.endsWith('.css')) {
      assetMetrics.push({ name, type: 'CSS', rawKb, gzipKb });
      totalCssRawKb += rawKb;
    }
  }

  if (totalJsGzipKb > BUDGETS.maxTotalJsGzipKb) {
    fail('Bundle', `Total JS gzip is ${totalJsGzipKb.toFixed(1)} KB (budget ≤ ${BUDGETS.maxTotalJsGzipKb} KB).`);
  }
  if (totalCssRawKb > BUDGETS.maxTotalCssRawKb) {
    fail('Bundle', `Total CSS raw is ${totalCssRawKb.toFixed(1)} KB (budget ≤ ${BUDGETS.maxTotalCssRawKb} KB).`);
  }

  summaryRows.push([
    'Largest JS Chunk',
    `${maxJsRawKb.toFixed(1)} KB raw / ${maxJsGzipKb.toFixed(1)} KB gzip`,
    `≤ ${BUDGETS.maxSingleJsRawKb} KB / ≤ ${BUDGETS.maxSingleJsGzipKb} KB`,
  ]);
  summaryRows.push(['Total JS (gzip)', `${totalJsGzipKb.toFixed(1)} KB`, `≤ ${BUDGETS.maxTotalJsGzipKb} KB`]);
  summaryRows.push(['Total CSS (raw)', `${totalCssRawKb.toFixed(1)} KB`, `≤ ${BUDGETS.maxTotalCssRawKb} KB`]);
}

// ---------------------------------------------------------------------------
// 5. Emit Summary Report (Console + GitHub Actions Step Summary when present)
// ---------------------------------------------------------------------------
if (process.env.GITHUB_STEP_SUMMARY) {
  const lines = [
    '### SEO, Security & Bundle Budget Audit',
    '',
    '| Check | Measured | Budget / Target |',
    '| --- | --- | --- |',
    ...summaryRows.map(([k, v, b]) => `| ${k} | ${v} | ${b} |`),
    '',
  ];
  if (assetMetrics.length > 0) {
    lines.push('<details><summary>Production asset breakdown</summary>', '');
    lines.push('| Asset | Raw | Gzip |', '| --- | ---: | ---: |');
    for (const m of assetMetrics.sort((a, b) => b.rawKb - a.rawKb)) {
      lines.push(`| \`${m.name}\` | ${m.rawKb.toFixed(1)} KB | ${m.gzipKb.toFixed(1)} KB |`);
    }
    lines.push('', '</details>', '');
  }
  if (errors.length > 0) {
    lines.push('**Failures:**', ...errors.map((e) => `- ${e}`), '');
  }
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join('\n') + '\n');
}

if (errors.length > 0) {
  console.error(`✗ SEO, Security & Bundle Audit failed (${errors.length} issue(s)):`);
  for (const e of errors) {
    console.error(`  - ${e}`);
  }
  process.exit(1);
}

console.log(
  `✓ SEO, Security & Bundle Budget Audit passed (${summaryRows.map(([k, v]) => `${k}: ${v}`).join(' · ')})`
);
