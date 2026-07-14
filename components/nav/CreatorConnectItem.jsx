'use client'
/**
 * Creator Connect nav item — a direct link with a small "New" badge and a
 * tooltip.  Uses shadcn's Tooltip primitive for accessibility (auto adds
 * aria-describedby + delay behaviour).
 */
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'
import NavItem from './NavItem'

export default function CreatorConnectItem({ href = '/creator-connect', active = false, invert = false }) {
  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <NavItem href={href} active={active} badge="New" invert={invert}>
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className={cn('h-4 w-4', invert ? 'text-amber-300' : 'text-blue-600')} aria-hidden="true" />
              Creator Connect
            </span>
          </NavItem>
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={8} className="bg-slate-900 text-white text-xs px-3 py-1.5 rounded-lg shadow-lg">
          Connect with creators to promote your products.
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
