// Junta src/ num único index.html (necessário para o link publicado e para abrir o arquivo direto).
// Uso: npm run build
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'src');

// Os arquivos de src/js rodam no mesmo escopo global, na ordem do prefixo numérico.
function jsFiles() {
  return fs
    .readdirSync(path.join(SRC, 'js'))
    .filter(f => f.endsWith('.js'))
    .sort();
}

function buildJs() {
  return jsFiles()
    .map(f => `// ===== src/js/${f} =====\n` + fs.readFileSync(path.join(SRC, 'js', f), 'utf8'))
    .join('\n');
}

function buildPage() {
  const page = fs.readFileSync(path.join(SRC, 'page.html'), 'utf8');
  const css = fs.readFileSync(path.join(SRC, 'style.css'), 'utf8');
  return page.replace('/* @include style.css */', () => css).replace('/* @include js */', () => buildJs());
}

module.exports = { buildPage, buildJs, jsFiles };

if (require.main === module) {
  const out = path.join(ROOT, 'index.html');
  const html = buildPage();
  fs.writeFileSync(out, html);
  console.log('index.html gerado (' + Math.round(html.length / 1024) + ' KB, ' + jsFiles().length + ' arquivos JS)');
}
