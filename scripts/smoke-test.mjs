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
  if (name === 'react') return React
  if (name === '@deepseek-ai/dsh-client-ui-primitives') {
    return { MenuAction: 'menu-action' }
  }
  throw new Error(`unexpected dependency: ${name}`)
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
      assert.ok([
        'conversation.session.header.actions',
        'sidebar.workspaces.menu.action',
      ].includes(name))
      callback()
    },
    register(options, component) {
      registrations.push({ options, component })
      return () => {}
    },
  },
}
plugin.apply(ctx)
assert.equal(registrations.length, 2)
const headerRegistration = registrations.find(({ options }) => options.id === 'dsh-open-explorer')
const menuRegistration = registrations.find(({ options }) => options.id === 'dsh-open-explorer-workspace-menu')
assert.ok(headerRegistration)
assert.ok(menuRegistration)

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
assert.equal(element.props['aria-label'], '在资源管理器中打开工作区')
element.props.onClick()
await Promise.resolve()
await Promise.resolve()
assert.equal(openedPath, 'C:\\workspace')

const closeMenu = () => { closeMenu.called = true }
closeMenu.called = false
const menuElement = menuRegistration.component({
  workspaceId: 'workspace-1',
  label: 'Workspace',
  path: 'C:\\workspace',
  close: closeMenu,
  ...menuRegistration.options.inject(),
})
assert.equal(menuElement.type, 'menu-action')
assert.equal(menuElement.props.label, '在资源管理器中打开')
menuElement.props.onClick()
await Promise.resolve()
assert.equal(closeMenu.called, true)
assert.equal(openedPath, 'C:\\workspace')

console.log('client smoke test: ok')
