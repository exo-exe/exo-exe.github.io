/**
 * Rebuilds the card grids on the site from the pages in /posts and /machines.
 *
 *   posts/*.html     -> Blog.archive() cards in blog_research.html
 *   machines/*.html  -> Machines.pwn() cards in machines.html
 *
 * Files whose name starts with "_" (the templates) are skipped.
 *
 * Blog posts describe themselves with:
 *   <meta name="post-title" content="...">
 *   <meta name="post-date" content="YYYY-MM-DD">
 *   <meta name="post-description" content="...">
 *
 * Machine write-ups describe themselves with:
 *   <meta name="machine-name" content="Lame">
 *   <meta name="machine-platform" content="HackTheBox">   (use "Other" for machines you built yourself)
 *   <meta name="machine-os" content="Linux">
 *   <meta name="machine-difficulty" content="Easy">        (Easy, Medium, Hard, Insane)
 *   <meta name="machine-date" content="YYYY-MM-DD">        (date you rooted it)
 *   <meta name="machine-tags" content="smb, samba, cve">   (comma separated)
 *   <meta name="machine-description" content="...">
 *
 * Run locally with:  node scripts/update-site.js
 * The GitHub Action in .github/workflows/update-site.yml runs it on every push to posts/ or machines/.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];
const DIFF_ORDER = { 'very-easy': 0, easy: 1, medium: 2, hard: 3, insane: 4 };

function esc(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function unesc(str) {
    return String(str || '')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&');
}

function meta(html, name) {
    const tag = html.match(new RegExp(`<meta[^>]*name=["']${name}["'][^>]*>`, 'i'));
    if (!tag) return '';
    const content = tag[0].match(/content=(["'])([\s\S]*?)\1/i);
    return content ? unesc(content[2].trim()) : '';
}

function ordinal(d) {
    if (d > 3 && d < 21) return 'th';
    return { 1: 'st', 2: 'nd', 3: 'rd' }[d % 10] || 'th';
}

function prettyDate(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    if (!m) return iso;
    const day = Number(m[3]);
    return `${day}${ordinal(day)} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
}

const slug = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function readDir(dir, fn) {
    const full = path.join(ROOT, dir);
    if (!fs.existsSync(full)) return [];
    return fs.readdirSync(full)
        .filter((f) => f.toLowerCase().endsWith('.html') && !f.startsWith('_'))
        .map((file) => fn(file, fs.readFileSync(path.join(full, file), 'utf8')));
}

function checkDate(file, date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        console.warn(`! ${file}: date "${date}" is not YYYY-MM-DD; it will sort last.`);
    }
}

/* ---------- Blog posts ---------- */
function readPosts() {
    return readDir('posts', (file, html) => {
        const titleTag = (html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '';
        const p = {
            file,
            title: meta(html, 'post-title') || unesc(titleTag.replace(/^exo-exe\s*\/\/\s*/i, '').trim()) || file.replace(/\.html$/i, ''),
            date: meta(html, 'post-date'),
            description: meta(html, 'post-description') || 'No description provided.',
        };
        checkDate(`posts/${file}`, p.date);
        return p;
    }).sort((a, b) => (b.date || '').localeCompare(a.date || '') || a.title.localeCompare(b.title));
}

function renderPost(p) {
    return `<div class="blog-post-card">
  <h3 class="blog-post-title">${esc(p.title)}</h3>
  <p class="blog-post-date">Date: ${esc(prettyDate(p.date))}</p>
  <p class="blog-post-description">${esc(p.description)}</p>
  <a href="posts/${encodeURI(p.file)}" class="project-link">Read.more()</a>
</div>`;
}

/* ---------- Machines ---------- */
function readMachines() {
    return readDir('machines', (file, html) => {
        const m = {
            file,
            name: meta(html, 'machine-name') || file.replace(/\.html$/i, ''),
            platform: meta(html, 'machine-platform') || 'Unknown',
            os: meta(html, 'machine-os') || 'Other',
            difficulty: meta(html, 'machine-difficulty') || 'Unrated',
            date: meta(html, 'machine-date'),
            tags: meta(html, 'machine-tags').split(',').map((t) => t.trim()).filter(Boolean),
            description: meta(html, 'machine-description') || 'No description provided.',
        };
        checkDate(`machines/${file}`, m.date);
        return m;
    }).sort((a, b) => (b.date || '').localeCompare(a.date || '') || a.name.localeCompare(b.name));
}

function renderMachine(m) {
    const d = slug(m.difficulty);
    const tags = m.tags.length
        ? `\n  <p class="machine-tags">${m.tags.map((t) => `<span>#${esc(t)}</span>`).join(' ')}</p>`
        : '';
    return `<div class="machine-card" data-name="${esc(m.name.toLowerCase())}" data-os="${esc(m.os)}" data-difficulty="${esc(m.difficulty)}" data-platform="${esc(m.platform)}" data-date="${esc(m.date)}" data-rank="${DIFF_ORDER[d] ?? 9}" data-tags="${esc(m.tags.join(' ').toLowerCase())}">
  <span class="pwned-stamp">Rooted</span>
  <h3 class="machine-name">${esc(m.name)}</h3>
  <div class="machine-chips"><span class="chip">${esc(m.os)}</span> <span class="chip diff diff-${esc(d)}">${esc(m.difficulty)}</span> <span class="chip">${esc(m.platform)}</span></div>
  <p class="machine-date">Rooted: ${esc(prettyDate(m.date))}</p>
  <p class="machine-description">${esc(m.description)}</p>${tags}
  <a href="machines/${encodeURI(m.file)}" class="project-link">Read.more()</a>
</div>`;
}

/* ---------- Inject between markers ---------- */
function inject(page, start, end, gridClass, items, render, emptyHtml) {
    const file = path.join(ROOT, page);
    if (!fs.existsSync(file)) { console.warn(`! ${page} not found, skipped.`); return; }
    const raw = fs.readFileSync(file, 'utf8');
    const s = raw.indexOf(start);
    const e = raw.indexOf(end);
    if (s === -1 || e === -1 || e < s) {
        console.error(`Markers not found in ${page}. Keep ${start} and ${end} around the grid.`);
        process.exitCode = 1;
        return;
    }
    const inside = `<div class="${gridClass}">\n${items.length ? items.map(render).join('\n\n') : emptyHtml}\n</div>`;
    const out = raw.slice(0, s + start.length) + '\n\n' + inside + '\n' + raw.slice(e);
    if (out === raw) {
        console.log(`${page}: already up to date (${items.length}).`);
    } else {
        fs.writeFileSync(file, out, 'utf8');
        console.log(`${page}: updated with ${items.length}.`);
    }
}

inject('blog_research.html', '<!-- BLOG GRID START -->', '<!-- BLOG GRID END -->', 'blog-grid',
    readPosts(), renderPost, '<p class="blog-empty">No posts yet.</p>');

inject('machines.html', '<!-- MACHINE GRID START -->', '<!-- MACHINE GRID END -->', 'machine-grid',
    readMachines(), renderMachine, '<p class="machine-empty">No machines rooted yet. Check back soon.</p>');
