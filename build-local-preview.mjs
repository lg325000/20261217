// Build a self-contained, server-free preview page for the Shanye storefront.
// Run after `npm run build`:  node build-local-preview.mjs
import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const dist = path.join(root, 'dist')
const htmlPath = path.join(dist, 'index.html')
const outPath = path.join(root, 'local-preview.html')

let html = fs.readFileSync(htmlPath, 'utf8')
const scriptMatch = html.match(/<script[^>]*src="([^"]+\.js)"[^>]*><\/script>/)
const styleMatch = html.match(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+\.css)"[^>]*>/)
if (!scriptMatch || !styleMatch) throw new Error('Cannot find built JS/CSS in dist/index.html')

const jsFile = path.join(dist, scriptMatch[1].replace(/^\.\//, ''))
const cssFile = path.join(dist, styleMatch[1].replace(/^\.\//, ''))
let js = fs.readFileSync(jsFile, 'utf8')
const css = fs.readFileSync(cssFile, 'utf8')

const imageDir = path.join(root, 'images')
const names = fs.readdirSync(imageDir).filter((name) => /\.(jpg|jpeg|png|webp)$/i.test(name))
const assets = {}
for (const name of names) {
  const ext = path.extname(name).toLowerCase()
  const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg'
  const data = fs.readFileSync(path.join(imageDir, name)).toString('base64')
  assets[`/images/${name}`] = `data:${mime};base64,${data}`
}

// CSS cannot read JS variables, so inline the data URIs directly.
let inlinedCss = css
for (const [filePath, dataUri] of Object.entries(assets)) {
  inlinedCss = inlinedCss.split(`url(${filePath})`).join(`url(${dataUri})`)
  inlinedCss = inlinedCss.split(`url('${filePath}')`).join(`url('${dataUri}')`)
  inlinedCss = inlinedCss.split(`url("${filePath}")`).join(`url("${dataUri}")`)
}

// Replace string literals in the bundle with lookups into the embedded asset map.
for (const filePath of Object.keys(assets)) {
  for (const quote of ['"', "'"]) {
    const literal = `${quote}${filePath}${quote}`
    js = js.split(literal).join(`__SHANYE_ASSETS[${literal}]`)
  }
}

const bootstrap = `
const __SHANYE_ASSETS = ${JSON.stringify(assets)};
(function () {
  const nativeFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    const url = typeof input === 'string' ? input : input && input.url;
    const mapped = url && __SHANYE_ASSETS[url];
    return nativeFetch(mapped || input, init);
  };
  const desc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
  Object.defineProperty(HTMLImageElement.prototype, 'src', {
    configurable: true,
    get() { return desc.get.call(this); },
    set(value) {
      desc.set.call(this, typeof value === 'string' && __SHANYE_ASSETS[value] ? __SHANYE_ASSETS[value] : value);
    },
  });
})();
`

html = html.replace(scriptMatch[0], '')
html = html.replace(styleMatch[0], '')
html = html.replace('</head>', `  <style>\n${inlinedCss}\n  </style>\n</head>`)
html = html.replace('</body>', `  <script type="module">\n${bootstrap}\n${js}\n  </script>\n</body>`)

fs.writeFileSync(outPath, html)
console.log(`Wrote ${outPath} (${(fs.statSync(outPath).size / 1024 / 1024).toFixed(2)} MB, ${names.length} embedded images)`)
