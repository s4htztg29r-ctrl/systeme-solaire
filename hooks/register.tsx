import type { Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene'

const { theme, problems } = makeColors({
  label: 'Système solaire',
  only: 'dark',
  roles: { accent: '#FFB23A', danger: '#E8604C', success: '#4CAF63', warning: '#FFC857', pro: '#8C8CF0' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0B1020',
        'surface-1': '#11172B',
        'surface-2': '#161D34',
        'surface-3': '#1B233D',
        'text-primary': '#F2F5FF',
        'text-secondary': '#CBD3EA',
        'text-muted': '#A3AECD',
      },
    },
  },
})

const LOOK: ThemeSetArgs = {
  colors: theme,
  overrideColorScheme: 'dark',
  // Pas de voile : les pixels restent nets.
  backdrop: { scene: 'systeme-solaire', glass: false },
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))
    if (unpainted !== undefined) $.ui.toast(unpainted)

    const set = await $.theme.set(LOOK)
    if (!set.isDrawn) $.ui.status(set.reason)

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') return next(e)
    if (e.props.scene !== 'systeme-solaire') return next(e)

    const { Svg } = $.ui.resolve(e)
    return (
      <Svg
        source={SCENE}
        alt="Le Soleil en pixels sur le bord gauche, les huit planètes sur le bord droit"
        isInteractive
      />
    )
  })
}
