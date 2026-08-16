import { readFile } from 'node:fs/promises'

const packageJson = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
const patch = await readFile(new URL('../cordis.patch.yml', import.meta.url), 'utf8')

if (packageJson.name !== 'dsh-open-workspace') throw new Error('unexpected package name')
if (packageJson.exports?.['./client'] !== './client.js') throw new Error('exports["./client"] must point to client.js')
if (packageJson.dsh?.bundle?.patch !== './cordis.patch.yml') throw new Error('dsh.bundle.patch must point to cordis.patch.yml')
if (packageJson.dsh?.client?.platform !== 'web') throw new Error('dsh.client.platform must be web')
if (!patch.includes('id: dsh-open-workspace') || !patch.includes('name: dsh-open-workspace')) {
  throw new Error('cordis.patch.yml must insert dsh-open-workspace')
}

console.log('package manifest: ok')
