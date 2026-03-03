import * as fs from 'fs';
import * as path from 'path';
import * as Handlebars from 'handlebars';

export function registerHbsPartials(dir: string) {
  const root = path.resolve(dir);
  (function walk(d: string) {
    for (const f of fs.readdirSync(d)) {
      const p = path.join(d, f);
      const s = fs.statSync(p);
      if (s.isDirectory()) walk(p);
      else if (p.endsWith('.hbs')) {
        // nome = percorso relativo senza .hbs (es. "partials/header")
        const name = path
          .relative(root, p)
          .replace(/\\/g, '/')
          .replace(/\.hbs$/, '');
        Handlebars.registerPartial(name, fs.readFileSync(p, 'utf8'));
        // registra anche il basename (es. "header") per comodità
        Handlebars.registerPartial(path.basename(name), fs.readFileSync(p, 'utf8'));
      }
    }
  })(root);
}
