/**
 * Sidebar Component
 *
 * Left sidebar navigation for the Tokens page. Includes navigation items,
 * footer links, and copyright notice.
 */

import { useLocation, useNavigate } from 'react-router-dom'
import { useThemeMode } from '../theme/ThemeModeContext'
import { Tabs } from '../../components/adapters/Tabs'
import { genericLayerProperty } from '../../core/css/cssVarBuilder'
import { SidebarFooter } from './SidebarFooter'

type SidebarNavItem = 'color' | 'font' | 'opacity' | 'size'

export function Sidebar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { mode } = useThemeMode()

  // Determine current sub-route for navigation highlighting
  const getCurrentNavItem = (): SidebarNavItem => {
    if (location.pathname.includes('/tokens')) {
      // Check URL pathname to determine which section
      if (location.pathname === '/tokens/font') return 'font'
      if (location.pathname === '/tokens/opacity') return 'opacity'
      return 'color' // default (including /tokens)
    }
    return 'color'
  }

  const currentNavItem = getCurrentNavItem()

  const layer0Surface = genericLayerProperty(0, 'surface')
  const layer0BorderSize = genericLayerProperty(0, 'border-size')
  const layer0BorderColor = genericLayerProperty(0, 'border-color')

  const handleNavClick = (value: string | null) => {
    const item = (value || 'color') as SidebarNavItem
    // Navigate using path-based routes
    if (item === 'color') {
      navigate('/tokens')
    } else if (item === 'opacity') {
      navigate('/tokens/opacity')
    } else if (item === 'size') {
      navigate('/tokens/opacity') // Both opacity and size use the same route
    } else {
      navigate('/tokens/font')
    }
  }

  const navItems: Array<{ key: SidebarNavItem; label: string }> = [
    { key: 'color', label: 'Color' },
    { key: 'font', label: 'Font' },
    { key: 'opacity', label: 'Opacity & Size' },
  ]

  return (
    <aside
      style={{
        width: '252px',
        alignSelf: 'stretch',
        backgroundColor: `var(${layer0Surface})`,
        borderRightWidth: `var(${layer0BorderSize})`,
        borderRightStyle: 'solid',
        borderRightColor: `var(${layer0BorderColor})`,
        display: 'flex',
        flexDirection: 'column',
        // 48px left and right margins - using spacer-xl which should be 48px (tokens.size.3x)
        paddingLeft: 'var(--recursica_brand_dimensions_general_xl)',
        paddingRight: 'var(--recursica_brand_dimensions_general_xl)',
        paddingTop: 'var(--recursica_brand_dimensions_general_xl)',
        paddingBottom: 'var(--recursica_brand_dimensions_general_xl)',
        flexShrink: 0,
        position: 'relative',
      }}
    >
      {/* Navigation Items */}
      <nav
        style={{
          flex: 1,
          minHeight: 0,
          overflow: 'auto',
          marginTop: '60px',
          marginBottom: '60px',
        }}
      >
        <Tabs
          value={currentNavItem}
          variant="default"
          orientation="vertical"
          layer="layer-0"
          onChange={handleNavClick}
          style={{ flex: 1, display: 'flex', flexDirection: 'column' }}
        >
          <Tabs.List style={{ flexDirection: 'column', flex: 1 }}>
            {navItems.map((item) => (
              <Tabs.Tab key={item.key} value={item.key}>
                {item.label}
              </Tabs.Tab>
            ))}
          </Tabs.List>
        </Tabs>
      </nav>

      <SidebarFooter />
    </aside>
  )
}
