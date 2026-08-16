/*
 * Browser bundle for dsh-open-explorer.
 *
 * This file is intentionally a small prebuilt CommonJS-style bundle. DSH's
 * client module loader provides the require function and consumes the factory
 * through window.__ModuleLoader__.
 */

globalThis.__ModuleLoader__.load({
  id: 'dsh-open-explorer',
  factory(require) {
    const React = require('react')
    const SLOT = 'conversation.session.header.actions'
    const ID = 'dsh-open-explorer'

    const baseButtonStyle = {
      alignItems: 'center',
      background: 'transparent',
      border: '0',
      borderRadius: '6px',
      color: 'var(--dsw-alias-label-tertiary)',
      display: 'inline-flex',
      height: '28px',
      justifyContent: 'center',
      padding: '4px',
      width: '28px',
    }

    function FolderIcon({ failed }) {
      return React.createElement(
        'svg',
        {
          'aria-hidden': 'true',
          fill: 'none',
          height: '18',
          viewBox: '0 0 24 24',
          width: '18',
        },
        React.createElement('path', {
          d: 'M3.5 7.5h6l1.7 2h9.3v8.2a1.8 1.8 0 0 1-1.8 1.8H5.3a1.8 1.8 0 0 1-1.8-1.8V7.5Z',
          stroke: failed ? 'var(--dsw-alias-label-negative, #d14)' : 'currentColor',
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          strokeWidth: '1.7',
        }),
        React.createElement('path', {
          d: 'M3.5 7.5V6.2a1.7 1.7 0 0 1 1.7-1.7h4l1.7 2h5.4',
          stroke: failed ? 'var(--dsw-alias-label-negative, #d14)' : 'currentColor',
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          strokeWidth: '1.7',
        }),
      )
    }

    function OpenExplorerAction(props) {
      const items = props.useWorkspaces(state => state.items)
      const session = props.useSessions(state => state.byId[props.sessionId])
      const workspace = items.find(item => item.sessionIds.includes(props.sessionId))
      const targetPath = workspace?.path ?? session?.cwd
      const [pending, setPending] = React.useState(false)
      const [failed, setFailed] = React.useState(false)
      const [highlighted, setHighlighted] = React.useState(false)

      if (targetPath === undefined || targetPath === '') return null

      const label = failed
        ? '打开失败，点击重试'
        : '在资源管理器中打开'
      const style = {
        ...baseButtonStyle,
        color: highlighted
          ? 'var(--dsw-alias-label-secondary)'
          : 'var(--dsw-alias-label-tertiary)',
        cursor: pending ? 'wait' : 'pointer',
        opacity: pending ? 0.55 : 1,
      }

      const open = () => {
        if (pending) return
        setPending(true)
        setFailed(false)
        Promise.resolve()
          .then(() => props.openWorkspace(targetPath))
          .then(
            () => { setPending(false) },
            () => { setPending(false); setFailed(true) },
          )
      }

      return React.createElement(
        'button',
        {
          'aria-busy': pending || undefined,
          'aria-label': label,
          disabled: pending,
          onBlur: () => setHighlighted(false),
          onClick: open,
          onFocus: () => setHighlighted(true),
          onMouseEnter: () => setHighlighted(true),
          onMouseLeave: () => setHighlighted(false),
          style,
          title: label,
          type: 'button',
        },
        React.createElement(FolderIcon, { failed }),
      )
    }

    // The current npm DSH workspace package renders its ellipsis menu internally
    // and does not expose a menu-item Slot. This guarded bridge adds one item by
    // using the stable ARIA roles/names of that public browser UI. It is a
    // best-effort adapter: if a future DSH changes those semantics, the normal
    // header action remains available instead of taking over the workspace UI.
    function installWorkspaceMenuBridge(ctx, openWorkspace) {
      const doc = globalThis.document
      const Observer = globalThis.MutationObserver
      if (doc === undefined || typeof Observer !== 'function') return () => {}

      let disposed = false
      let cleanup = () => {}

      const mount = () => {
        if (disposed || doc.body === null) return

        let workspaceItems = []
        let workspaceRequest
        let selectedWorkspace

        const refreshWorkspaces = () => {
          if (workspaceRequest !== undefined) return workspaceRequest
          const api = ctx.connection?.api?.workspace
          if (api === undefined || typeof api.list !== 'function') return Promise.resolve()
          workspaceRequest = Promise.resolve()
            .then(() => api.list({}))
            .then(response => {
              if (response?.result?.ok === true) {
                workspaceItems = response.result.value?.items ?? []
              }
            })
            .catch(() => {})
            .finally(() => { workspaceRequest = undefined })
          return workspaceRequest
        }

        const resolveWorkspacePath = name => {
          if (name === '') return undefined
          const exact = workspaceItems.filter(item => item?.title === name)
          if (exact.length === 1) return exact[0].path
          return undefined
        }

        const isWorkspaceAction = button => {
          const label = button?.getAttribute?.('aria-label') ?? ''
          return (label.includes('工作区') && label.includes('操作'))
            || label.startsWith('Workspace actions for ')
        }

        const workspaceRow = button => button?.closest?.('[role="treeitem"]')

        const workspaceName = row => {
          if (row === null || row === undefined) return ''
          const titleNode = Array.from(row.querySelectorAll('span')).find(span => {
            const classes = (span.getAttribute('class') ?? '').split(/\s+/)
            return classes.some(token => token.endsWith('_title'))
          })
          if (titleNode !== undefined) return titleNode.textContent?.trim() ?? ''
          const spans = Array.from(row.querySelectorAll('span'))
            .map(span => span.textContent?.trim() ?? '')
            .filter(Boolean)
          if (spans.length > 0) return spans[spans.length - 1]
          return row.textContent?.trim() ?? ''
        }

        const menuLabels = menu => Array.from(menu.querySelectorAll('[role="menuitem"]'))
          .map(item => item.textContent?.trim() ?? '')

        const workspaceRowMenuIsOpen = row => {
          if (row === null || row === undefined) return false
          return Array.from(row.classList).some(token => token.endsWith('_menuOpen'))
        }

        const isWorkspaceMenu = menu => {
          if (workspaceRowMenuIsOpen(selectedWorkspace?.row)) return true
          const labels = menuLabels(menu)
          const hasRename = labels.includes('重命名') || labels.includes('Rename')
          const hasDelete = labels.includes('删除工作区') || labels.includes('Delete workspace')
          return hasRename && hasDelete
        }

        const setItemLabel = (button, label) => {
          const spans = Array.from(button.querySelectorAll('span'))
            .filter(span => (span.textContent?.trim() ?? '') !== '')
          if (spans.length > 0) spans[spans.length - 1].textContent = label
          else button.textContent = label
        }

        const setFolderIcon = button => {
          const icon = Array.from(button.querySelectorAll('span'))
            .find(span => (span.textContent?.trim() ?? '') === '')
          if (icon === undefined || typeof doc.createElementNS !== 'function') return
          const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg')
          svg.setAttribute('aria-hidden', 'true')
          svg.setAttribute('fill', 'none')
          svg.setAttribute('height', '16')
          svg.setAttribute('viewBox', '0 0 16 16')
          svg.setAttribute('width', '16')
          const path = doc.createElementNS('http://www.w3.org/2000/svg', 'path')
          path.setAttribute('d', 'M5.19629 1.57104C5.81144 1.5711 6.38623 1.8786 6.72754 2.39038L7.19922 3.09839C7.28454 3.22635 7.42824 3.30344 7.58203 3.30347H12.1699C13.5039 3.30348 14.5859 4.38548 14.5859 5.71948V6.62671C15.2694 7.02689 15.6605 7.85012 15.4385 8.68726L14.3848 12.658C14.1037 13.7164 13.1449 14.4527 12.0498 14.4529H2.91699C1.51651 14.4529 0.451662 13.2814 0.501954 11.9519V3.98706C0.501954 2.65305 1.58396 1.57104 2.91797 1.57104H5.19629ZM3.7793 7.75562C3.30994 7.75562 2.89883 8.07153 2.77832 8.52515L1.91602 11.7722C1.74167 12.4291 2.23734 13.073 2.91699 13.073H12.0498C12.5191 13.0728 12.9304 12.757 13.0508 12.3035L14.1045 8.33374C14.1819 8.04202 13.9619 7.756 13.6602 7.75562H3.7793ZM2.91797 2.9519C2.34625 2.9519 1.88281 3.41534 1.88281 3.98706V7.2937C2.33068 6.7269 3.02249 6.37476 3.7793 6.37476H13.2051V5.71948C13.2051 5.14777 12.7416 4.68434 12.1699 4.68433H7.58203C6.96675 4.6843 6.39209 4.37595 6.05078 3.86401L5.5791 3.15601C5.49379 3.02821 5.34995 2.95196 5.19629 2.9519H2.91797Z')
          path.setAttribute('fill', 'currentColor')
          svg.appendChild(path)
          if (typeof icon.replaceChildren === 'function') icon.replaceChildren(svg)
          else {
            icon.textContent = ''
            icon.appendChild(svg)
          }
        }

        const closeMenu = () => {
          const KeyboardEventCtor = globalThis.KeyboardEvent
          if (typeof KeyboardEventCtor !== 'function') return
          doc.dispatchEvent(new KeyboardEventCtor('keydown', {
            bubbles: true,
            key: 'Escape',
          }))
        }

        const injectMenuItem = menu => {
          if (!isWorkspaceMenu(menu) || selectedWorkspace === undefined) return
          if (menu.querySelector('[data-dsh-open-explorer-menu="true"]') !== null) return
          const path = resolveWorkspacePath(selectedWorkspace.name)
          if (path === undefined || path === '') return

          const source = menu.querySelector('[role="menuitem"]')
          if (source === null) return
          const wrapper = source.parentElement?.cloneNode(true)
          const item = wrapper?.querySelector?.('[role="menuitem"]')
          if (wrapper === null || wrapper === undefined || item === null || item === undefined) return

          const english = selectedWorkspace.english
          const normalLabel = english ? 'Open in File Explorer' : '在资源管理器中打开'
          const failedLabel = english ? 'Open failed — click to retry' : '打开失败，点击重试'
          wrapper.dataset.dshOpenExplorerMenu = 'true'
          item.disabled = false
          item.removeAttribute('aria-haspopup')
          item.removeAttribute('aria-expanded')
          item.setAttribute('aria-label', normalLabel)
          setFolderIcon(item)
          setItemLabel(item, normalLabel)
          item.addEventListener('click', event => {
            event.preventDefault()
            event.stopPropagation()
            item.disabled = true
            Promise.resolve()
              .then(() => openWorkspace(path))
              .then(
                () => closeMenu(),
                error => {
                  item.disabled = false
                  item.setAttribute('aria-label', failedLabel)
                  setItemLabel(item, failedLabel)
                  globalThis.console?.error?.('[dsh-open-explorer] workspace menu open failed', error)
                },
              )
          }, { capture: true })

          const viewport = menu.querySelector('[role="presentation"]')
          if (viewport === null) return
          const deleteItem = Array.from(viewport.children).find(child => {
            const label = child.querySelector?.('[role="menuitem"]')?.textContent?.trim() ?? ''
            return label === '删除工作区' || label === 'Delete workspace'
          })
          viewport.insertBefore(wrapper, deleteItem ?? null)
        }

        const injectOpenMenus = () => {
          if (selectedWorkspace === undefined) return
          for (const menu of doc.querySelectorAll('[role="menu"]')) injectMenuItem(menu)
        }

        const rememberWorkspace = event => {
          const target = event.target
          const button = target?.closest?.('button')
          if (!isWorkspaceAction(button)) return
          const row = workspaceRow(button)
          selectedWorkspace = {
            row,
            name: workspaceName(row),
            english: (button.getAttribute('aria-label') ?? '').startsWith('Workspace actions for '),
          }
          refreshWorkspaces().then(injectOpenMenus, () => {})
        }

        const observer = new Observer(injectOpenMenus)
        doc.addEventListener('pointerdown', rememberWorkspace, true)
        doc.addEventListener('click', rememberWorkspace, true)
        observer.observe(doc.body, { childList: true, subtree: true })
        injectOpenMenus()

        cleanup = () => {
          observer.disconnect()
          doc.removeEventListener('pointerdown', rememberWorkspace, true)
          doc.removeEventListener('click', rememberWorkspace, true)
          for (const item of doc.querySelectorAll('[data-dsh-open-explorer-menu="true"]')) item.remove()
        }
      }

      if (doc.body !== null) {
        mount()
        return () => {
          disposed = true
          cleanup()
        }
      }

      const schedule = globalThis.setTimeout
      const cancel = globalThis.clearTimeout
      if (typeof schedule !== 'function') return () => {}
      const id = schedule(mount, 0)
      return () => {
        disposed = true
        if (typeof cancel === 'function') cancel(id)
        cleanup()
      }
    }

    return {
      inject: ['slots', 'connection'],
      apply(ctx) {
        // Use the documented Host RPC rather than WorkspaceRuntime.openPath.
        // Optional UI plugins may wrap the latter to open an in-app sidebar;
        // this action must always hand the path to the host OS instead.
        const openWorkspace = async path => {
          const response = await ctx.connection.api.host.openPath({ path })
          if (!response.result.ok) throw new Error(response.result.error.message)
        }
        const injectOpenWorkspace = () => ({ openWorkspace })

        ctx.slots.inject(SLOT, () => ctx.slots.register({
          name: SLOT,
          id: ID,
          order: 30,
          inject: injectOpenWorkspace,
        }, OpenExplorerAction))
        ctx.effect(() => installWorkspaceMenuBridge(ctx, openWorkspace), 'dsh-open-explorer: workspace menu bridge')
      },
    }
  },
})
