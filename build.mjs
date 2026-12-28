import { cp, mkdir, copyFile, rm } from 'node:fs/promises'

await rm('dist', { recursive: true, force: true })
await cp('site', 'dist', { recursive: true })
await mkdir('dist/fonts', { recursive: true })
for (const [family, file, name] of [
  ['@fontsource-variable/inter', 'inter-latin-wght-normal', 'inter'],
  ['@fontsource/ibm-plex-mono', 'ibm-plex-mono-latin-500-normal', 'mono']
]) {
  await copyFile('node_modules/' + family + '/files/' + file + '.woff2', 'dist/fonts/' + name + '.woff2')
  await copyFile('node_modules/' + family + '/LICENSE', 'dist/fonts/' + name + '-LICENSE.txt')
}
console.log('Built Wizery in dist/')
