import { readFile } from 'node:fs/promises'

const packageJson = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
const patch = await readFile(new URL('../cordis.patch.yml', import.meta.url), 'utf8')

if (packageJson.name !== 'dsh-open-explorer') throw new Error('unexpected package name')
if (packageJson.exports?.['./client'] !== './client.js') throw new Error('exports["./client"] must point to client.js')
if (packageJson.dsh?.bundle?.patch !== './cordis.patch.yml') throw new Error('dsh.bundle.patch must point to cordis.patch.yml')
if (packageJson.dsh?.client?.platform !== 'web') throw new Error('dsh.client.platform must be web')
const clientInject = packageJson.dsh?.client?.inject ?? []
if (!clientInject.includes('@deepseek-ai/dsh-client-runtime')) {
  throw new Error('dsh.client.inject must include @deepseek-ai/dsh-client-runtime')
}
if (!clientInject.includes('@deepseek-ai/dsh-client-connection')) {
  throw new Error('dsh.client.inject must include @deepseek-ai/dsh-client-connection')
}
if (!clientInject.includes('@deepseek-ai/dsh-client-ui-conversation')) {
  throw new Error('dsh.client.inject must include @deepseek-ai/dsh-client-ui-conversation')
}
if (clientInject.includes('@deepseek-ai/dsh-client-ui-primitives')) {
  throw new Error('dsh.client.inject must not depend on unsupported menu primitives')
}
if (!patch.includes('id: dsh-open-explorer') || !patch.includes('name: dsh-open-explorer')) {
  throw new Error('cordis.patch.yml must insert dsh-open-explorer')
}

console.log('package manifest: ok')
