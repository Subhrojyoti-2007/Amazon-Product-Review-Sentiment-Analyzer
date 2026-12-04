import * as React from 'react'
import { motion, useMotionValueEvent, useScroll } from 'framer-motion'
import type { Variants } from 'framer-motion'
import { BarChart3, Layers3, Menu, Microscope, PanelLeft, UserRound } from 'lucide-react'
import { cn } from '@/lib/utils'

export type WorkspaceSection = 'overview' | 'evaluate' | 'analyze' | 'profile'

const navItems: { id: WorkspaceSection; name: string; icon: typeof Layers3 }[] = [
  { id: 'overview', name: 'Overview', icon: Layers3 },
  { id: 'evaluate', name: 'Evaluation', icon: BarChart3 },
  { id: 'analyze', name: 'Analyze a review', icon: Microscope },
  { id: 'profile', name: 'Profile', icon: UserRound },
]

const EXPAND_SCROLL_THRESHOLD = 80

const containerVariants: Variants = {
  expanded: {
    y: 0,
    opacity: 1,
    width: 'auto',
    transition: {
      type: 'spring',
      damping: 20,
      stiffness: 300,
      staggerChildren: 0.07,
      delayChildren: 0.1,
    },
  },
  collapsed: {
    y: 0,
    opacity: 1,
    width: '3rem',
    transition: {
      type: 'spring',
      damping: 20,
      stiffness: 300,
      when: 'afterChildren',
      staggerChildren: 0.05,
      staggerDirection: -1,
    },
  },
}

const itemVariants: Variants = {
  expanded: { opacity: 1, x: 0, scale: 1, transition: { type: 'spring', damping: 15 } },
  collapsed: { opacity: 0, x: -20, scale: 0.95, transition: { duration: 0.2 } },
}

const collapsedIconVariants: Variants = {
  expanded: { opacity: 0, scale: 0.8, transition: { duration: 0.2 } },
  collapsed: {
    opacity: 1,
    scale: 1,
    transition: { type: 'spring', damping: 15, stiffness: 300, delay: 0.15 },
  },
}

interface AnimatedNavFramerProps {
  section: WorkspaceSection
  onSectionChange: (section: WorkspaceSection) => void
  onOpenSidebar?: () => void
  sidebarOpen?: boolean
  className?: string
}

export function AnimatedNavFramer({
  section,
  onSectionChange,
  onOpenSidebar,
  sidebarOpen = false,
  className,
}: AnimatedNavFramerProps) {
  const [isExpanded, setExpanded] = React.useState(true)
  const { scrollY } = useScroll()
  const lastScrollY = React.useRef(0)
  const scrollPositionOnCollapse = React.useRef(0)

  useMotionValueEvent(scrollY, 'change', (latest) => {
    const previous = lastScrollY.current

    if (isExpanded && latest > previous && latest > 150) {
      setExpanded(false)
      scrollPositionOnCollapse.current = latest
    } else if (!isExpanded) {
      if (latest > previous) {
        scrollPositionOnCollapse.current = Math.max(scrollPositionOnCollapse.current, latest)
      } else if (latest <= 40 || scrollPositionOnCollapse.current - latest > EXPAND_SCROLL_THRESHOLD) {
        setExpanded(true)
      }
    }

    lastScrollY.current = latest
  })

  function handleNavClick() {
    if (!isExpanded) setExpanded(true)
  }

  return (
    <div className={cn('relative z-50 flex justify-center', className)}>
      <motion.nav
        aria-label="Workspace sections"
        initial={{ y: -80, opacity: 0 }}
        animate={isExpanded ? 'expanded' : 'collapsed'}
        variants={containerVariants}
        whileHover={!isExpanded ? { scale: 1.1 } : undefined}
        whileTap={!isExpanded ? { scale: 0.95 } : undefined}
        onClick={handleNavClick}
        className={cn(
          'relative flex h-12 items-center overflow-hidden rounded-full border border-[#e5ebe6] bg-white/90 shadow-lg backdrop-blur-sm',
          !isExpanded && 'cursor-pointer justify-center',
        )}
      >
        {onOpenSidebar ? (
          <motion.div
            variants={{
              expanded: { opacity: 1, x: 0 },
              collapsed: { opacity: 0, x: -25 },
            }}
            className={cn('flex shrink-0 items-center pl-2 pr-1', !isExpanded && 'pointer-events-none')}
          >
            <motion.button
              type="button"
              aria-label="Open navigation sidebar"
              aria-controls="workspace-sidebar"
              aria-expanded={sidebarOpen}
              title="Open sidebar"
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.94 }}
              onClick={(event) => {
                event.stopPropagation()
                onOpenSidebar()
              }}
              className="flex size-8 items-center justify-center rounded-full text-[#176b51] transition-colors hover:bg-[#eaf4ee]"
            >
              <PanelLeft aria-hidden="true" className="size-4" />
            </motion.button>
            <span className="ml-1.5 mr-1 h-5 w-px bg-[#e5ebe6]" aria-hidden="true" />
          </motion.div>
        ) : (
          <motion.div
            variants={{
              expanded: { opacity: 1, x: 0, rotate: 0 },
              collapsed: { opacity: 0, x: -25, rotate: -180 },
            }}
            className="flex shrink-0 items-center pl-4 pr-2 text-[#176b51]"
          >
            <Layers3 aria-hidden="true" className="size-5" />
          </motion.div>
        )}

        <div className={cn('flex items-center gap-0.5 pr-2 sm:gap-1 sm:pr-3', !isExpanded && 'pointer-events-none')}>
          {navItems.map(({ id, name, icon: Icon }) => {
            const active = section === id
            return (
              <motion.button
                key={id}
                type="button"
                aria-current={active ? 'page' : undefined}
                aria-label={name}
                variants={itemVariants}
                whileHover={isExpanded ? { y: -1 } : undefined}
                whileTap={isExpanded ? { scale: 0.97 } : undefined}
                onClick={(event) => {
                  event.stopPropagation()
                  onSectionChange(id)
                }}
                className={cn(
                  'relative flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-2 text-xs font-medium transition-colors sm:gap-2 sm:px-3.5 sm:text-sm',
                  active
                    ? 'text-[#176b51]'
                    : 'text-[#718078] hover:bg-[#f4f7f4] hover:text-[#20342a]',
                )}
              >
                {active && (
                  <motion.span
                    layoutId="animated-nav-active-pill"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-[#eaf4ee]"
                  />
                )}
                <Icon aria-hidden="true" className="relative z-10 size-4 shrink-0" />
                <span className="relative z-10 hidden sm:inline">{name}</span>
              </motion.button>
            )
          })}
        </div>

        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <motion.div variants={collapsedIconVariants}>
            <Menu aria-hidden="true" className="size-5 text-[#176b51]" />
          </motion.div>
        </div>
      </motion.nav>
    </div>
  )
}
