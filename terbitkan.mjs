// Mengubah web Laravel CODELINE menjadi halaman statis untuk GitHub Pages.
// Pakai: node terbitkan.mjs <alamat server Laravel> <alamat web publik>
import fs from 'node:fs';
import path from 'node:path';

const [source, target] = process.argv.slice(2).map((url) => url.replace(/\/$/, ''));
const queue = ['/'];
const done = new Set();
const assets = new Set();

const filePath = (route) => {
    const url = new URL(route, source);
    const category = url.searchParams.get('kategori');

    return (url.pathname.replace(/\/$/, '') + (category ? `/${category}` : '')).replace(/^\//, '');
};

fs.rmSync('css', { recursive: true, force: true });
fs.rmSync('images', { recursive: true, force: true });
fs.rmSync('demo', { recursive: true, force: true });
fs.rmSync('templates', { recursive: true, force: true });

while (queue.length) {
    const route = queue.shift();

    if (done.has(route)) {
        continue;
    }

    done.add(route);
    const response = await fetch(source + route);

    if (!response.ok) {
        throw new Error(`${route} gagal: ${response.status}`);
    }

    const html = (await response.text()).replace(/(href|src)="\/(?!\/)/g, `$1="${source}/`).replace(new RegExp(`${source}([^"'\\s)<]*)`, 'g'), (match, rest) => {
        const [link, hash] = rest.split('#');
        const route = link || '/';

        if (/\.(css|svg|jpg|png|ico|js)(\?|$)/.test(route)) {
            assets.add(route.split('?')[0]);

            return target + rest;
        }

        queue.push(route.replaceAll('&amp;', '&'));
        const page = filePath(route.replaceAll('&amp;', '&'));

        return `${target}/${page ? `${page}/` : ''}${hash ? `#${hash}` : ''}`;
    });

    const folder = filePath(route);
    fs.mkdirSync(folder || '.', { recursive: true });
    fs.writeFileSync(path.join(folder, 'index.html'), html);
}

for (const asset of assets) {
    const response = await fetch(source + asset);

    if (!response.ok) {
        throw new Error(`${asset} gagal: ${response.status}`);
    }

    fs.mkdirSync(path.dirname(`.${asset}`), { recursive: true });
    fs.writeFileSync(`.${asset}`, Buffer.from(await response.arrayBuffer()));
}

fs.writeFileSync('.nojekyll', '');
fs.writeFileSync('404.html', `<!DOCTYPE html>
<html lang="id"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Halaman tidak ditemukan — CODELINE</title>
<link rel="icon" href="${target}/images/logo/codeline.svg" type="image/svg+xml"><link rel="stylesheet" href="${target}/css/site-header.css"><link rel="stylesheet" href="${target}/css/codeline.css"></head>
<body><main class="container" style="display:grid;place-content:center;justify-items:center;gap:20px;min-height:100vh;text-align:center"><h1>Halaman tidak ditemukan</h1><p>Alamatnya mungkin salah atau sudah berubah.</p><a class="button button-primary" style="background:#2a6df0" href="${target}/">Kembali ke Beranda</a></main></body></html>
`);
console.log(`${done.size} halaman, ${assets.size} file pendukung`);
