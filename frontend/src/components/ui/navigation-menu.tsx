import * as React from 'react'
import { motion, useMotionValueEvent, useScroll } from 'framer-motion'
import type { Variants } from 'framer-motion'
import { BarChart3, Layers3, Menu, Microscope, UserRound } from 'lucide-react'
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
  className?: string
}

export function AnimatedNavFramer({ section, onSectionChange, className }: AnimatedNavFramerProps) {
  const [isExpanded, setExpanded] = React.useState(true)
  const { scrollY } = useScroll()
  const lastScrollY = React.useRef(0)
  const scrollPositionOnCollapse = React.useRef(0)

  useMotionValueEvent(scrollY, 'change', (latest) => {
    const previous = lastScrollY.current

    if (isExpanded && latest > previous && latest > 150) {
      setExpanded(false)
      scrollPositionOnCollapse.current = latest
    } else if (
      !isExpanded &&
      latest < previous &&
      scrollPositionOnCollapse.current - latest > EXPAND_SCROLL_THRESHOLD
    ) {
      setExpanded(true)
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
        <motion.div
          variants={{
            expanded: { opacity: 1, x: 0, rotate: 0 },
            collapsed: { opacity: 0, x: -25, rotate: -180 },
          }}
          className="flex shrink-0 items-center pl-4 pr-2 text-[#176b51]"
        >
          <Layers3 aria-hidden="true" className="size-5" />
        </motion.div>

        <div className={cn('flex items-center gap-0.5 pr-2 sm:gap-1 sm:pr-3', !isExpanded && 'pointer-events-none')}>
          {navItems.map(({ id, name, icon: Icon }) => (
            <motion.button
              key={id}
              type="button"
              aria-current={section === id ? 'page' : undefined}
              aria-label={name}
              variants={itemVariants}
              onClick={(event) => {
                event.stopPropagation()
                onSectionChange(id)
              }}
              className={cn(
                'flex shrink-0 items-center gap-1.5 rounded-full px-2 py-2 text-xs font-medium transition-colors sm:gap-2 sm:px-3 sm:text-sm',
                section === id
                  ? 'bg-[#eaf4ee] text-[#176b51]'
                  : 'text-[#718078] hover:bg-[#f4f7f4] hover:text-[#20342a]',
              )}
            >
              <Icon aria-hidden="true" className="size-4 shrink-0" />
              <span className="hidden sm:inline">{name}</span>
            </motion.button>
          ))}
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
