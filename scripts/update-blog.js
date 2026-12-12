/**
 * Rebuilds the Blog.archive() cards in blog_research.html from the posts in /posts.
 *
 * Every posts/*.html file is one post. Files whose name starts with "_"
 * (like _template.html) are skipped. Each post describes itself with three
 * meta tags in its <head>:
 *
 *   <meta name="post-title" content="project-ghostpad">
 *   <meta name="post-date" content="2025-08-13">          (YYYY-MM-DD)
 *   <meta name="post-description" content="One or two sentences for the card.">
 *
 * Run locally with:  node scripts/update-blog.js
 * The GitHub Action in .github/workflows/update-blog.yml runs it on every push to posts/.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const POSTS_DIR = path.join(ROOT, 'posts');
const HTML_PATH = path.join(ROOT, 'blog_research.html');
const START = '<!-- BLOG GRID START -->';
const END = '<!-- BLOG GRID END -->';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];

function esc(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// Undo HTML entities in meta content so they are not double-escaped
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

function readPosts() {
    if (!fs.existsSync(POSTS_DIR)) return [];
    return fs.readdirSync(POSTS_DIR)
        .filter((f) => f.toLowerCase().endsWith('.html') && !f.startsWith('_'))
        .map((file) => {
            const html = fs.readFileSync(path.join(POSTS_DIR, file), 'utf8');
            const titleTag = (html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '';
            const post = {
                file,
                title: meta(html, 'post-title') || unesc(titleTag.replace(/^exo-exe\s*\/\/\s*/i, '').trim()) || file.replace(/\.html$/i, ''),
                date: meta(html, 'post-date'),
                description: meta(html, 'post-description') || 'No description provided.',
            };
            if (!/^\d{4}-\d{2}-\d{2}$/.test(post.date)) {
                console.warn(`! ${file}: post-date "${post.date}" is not YYYY-MM-DD; it will sort last.`);
            }
            return post;
        })
        // Newest first, then by title
        .sort((a, b) => (b.date || '').localeCompare(a.date || '') || a.title.localeCompare(b.title));
}

function renderCard(p) {
    return `<div class="blog-post-card">
  <h3 class="blog-post-title">${esc(p.title)}</h3>
  <p class="blog-post-date">Date: ${esc(prettyDate(p.date))}</p>
  <p class="blog-post-description">${esc(p.description)}</p>
  <a href="posts/${encodeURI(p.file)}" class="project-link">Read.more()</a>
</div>`;
}

const posts = readPosts();
const raw = fs.readFileSync(HTML_PATH, 'utf8');
const s = raw.indexOf(START);
const e = raw.indexOf(END);
if (s === -1 || e === -1 || e < s) {
    console.error(`Markers not found in ${HTML_PATH}. Keep ${START} and ${END} around the blog grid.`);
    process.exit(1);
}

const inside = posts.length
    ? `<div class="blog-grid">\n${posts.map(renderCard).join('\n\n')}\n</div>`
    : `<div class="blog-grid">\n<p class="blog-empty">No posts yet.</p>\n</div>`;

const out = raw.slice(0, s + START.length) + '\n\n' + inside + '\n' + raw.slice(e);
if (out === raw) {
    console.log(`Blog grid already up to date (${posts.length} posts).`);
} else {
    fs.writeFileSync(HTML_PATH, out, 'utf8');
    console.log(`Updated blog_research.html with ${posts.length} posts.`);
}
