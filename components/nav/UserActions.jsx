'use client'
import { ArrowRight } from 'lucide-react'
import NavButton from './NavButton'

export default function UserActions({ className = '', invert = false }) {
  return (
    <div className={`hidden md:flex items-center gap-2 ${className}`}>
      <NavButton href="/login" variant="ghost" ariaLabel="Login to your Procur account" invert={invert}>
        Login
      </NavButton>
      <NavButton
        href="/get-started"
        variant="primary"
        icon={<ArrowRight className="h-4 w-4" />}
        ariaLabel="Get started with Procur"
      >
        Get Started
      </NavButton>
    </div>
  )
}
