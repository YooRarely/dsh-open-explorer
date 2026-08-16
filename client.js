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
    const { MenuAction } = require('@deepseek-ai/dsh-client-ui-primitives')
    const SLOT = 'conversation.session.header.actions'
    const WORKSPACE_MENU_SLOT = 'sidebar.workspaces.menu.action'
    const ID = 'dsh-open-explorer'
    const MENU_ID = 'dsh-open-explorer-workspace-menu'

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

      if (targetPath === undefined || targetPath === '') return null

      const label = failed
        ? '打开工作区失败，点击重试'
        : '在资源管理器中打开工作区'
      const style = {
        ...baseButtonStyle,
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
          onClick: open,
          style,
          title: label,
          type: 'button',
        },
        React.createElement(FolderIcon, { failed }),
      )
    }

    function OpenWorkspaceMenuAction(props) {
      const open = () => {
        props.close()
        Promise.resolve(props.openWorkspace(props.path)).catch(() => {})
      }
      return React.createElement(MenuAction, {
        icon: React.createElement(FolderIcon, null),
        label: '在资源管理器中打开',
        onClick: open,
      })
    }

    return {
      inject: ['slots', 'connection'],
      apply(ctx) {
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
        ctx.slots.inject(WORKSPACE_MENU_SLOT, () => ctx.slots.register({
          name: WORKSPACE_MENU_SLOT,
          id: MENU_ID,
          order: 30,
          inject: injectOpenWorkspace,
        }, OpenWorkspaceMenuAction))
      },
    }
  },
})
