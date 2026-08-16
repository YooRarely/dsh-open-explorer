import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'

const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
let handoff
const sandbox = {
  globalThis: undefined,
  console,
  __ModuleLoader__: {
    load(value) {
      handoff = value
    },
  },
}
sandbox.globalThis = sandbox
vm.runInNewContext(source, sandbox, { filename: 'client.js' })
assert.equal(handoff?.id, 'dsh-open-explorer')
assert.equal(typeof handoff?.factory, 'function')

const registrations = []
const React = {
  createElement(type, props, ...children) {
    return { type, props: props ?? {}, children }
  },
  useState(initial) {
    let value = initial
    return [value, next => { value = typeof next === 'function' ? next(value) : next }]
  },
}
const plugin = handoff.factory(name => {
  assert.equal(name, 'react')
  return React
})
assert.deepEqual(Array.from(plugin.inject), ['slots', 'connection'])

let openedPath
const ctx = {
  connection: {
    api: {
      host: {
        openPath({ path }) {
          openedPath = path
          return Promise.resolve({ result: { ok: true, value: { opened: true } } })
        },
      },
    },
  },
  slots: {
    inject(name, callback) {
      assert.equal(name, 'conversation.session.header.actions')
      callback()
    },
    register(options, component) {
      registrations.push({ options, component })
      return () => {}
    },
  },
  effect(callback) {
    const dispose = callback()
    return typeof dispose === 'function' ? dispose : () => {}
  },
}
plugin.apply(ctx)
assert.equal(registrations.length, 1)
const headerRegistration = registrations[0]
assert.equal(headerRegistration.options.id, 'dsh-open-explorer')

const injected = headerRegistration.options.inject()
const element = headerRegistration.component({
  sessionId: 'session-1',
  useSessions: select => select({ byId: { 'session-1': { cwd: 'C:\\fallback' } } }),
  useWorkspaces: select => select({
    items: [{ path: 'C:\\workspace', sessionIds: ['session-1'] }],
  }),
  ...injected,
})
assert.equal(element.type, 'button')
assert.equal(element.props['aria-label'], '在资源管理器中打开')
element.props.onClick()
await Promise.resolve()
await Promise.resolve()
assert.equal(openedPath, 'C:\\workspace')

console.log('client smoke test: ok')
