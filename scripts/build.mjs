// The site is plain HTML/CSS/JS in ./site, so the "build" is a straight copy to ./dist
// (Cloudflare Pages: build command `npm run build`, output directory `dist`).
import { cpSync, rmSync } from 'node:fs'
rmSync('dist', { recursive: true, force: true })
cpSync('site', 'dist', { recursive: true })
console.log('Copied site/ to dist/')
