'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { BarChart3, TrendingUp, AlertTriangle, Lightbulb, MessageSquare, LogOut, Menu, X } from 'lucide-react'

const navigationModules = [
  { href: '/dashboard', label: 'Dashboard', icon: BarChart3 },
  { href: '/dashboard/analysis', label: 'Analysis Engine', icon: TrendingUp },
  { href: '/dashboard/bias-detection', label: 'Bias Detection', icon: AlertTriangle },
  { href: '/dashboard/nudges', label: 'Nudge Engine', icon: Lightbulb },
  { href: '/dashboard/feedback', label: 'Feedback Loop', icon: MessageSquare },
]

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [user, setUser] = useState<{ email: string } | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    const getUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      setUser(user)
    }
    getUser()
  }, [supabase])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      {/* Top Navigation Bar */}
      <header className="fixed top-0 left-0 right-0 bg-gradient-to-r from-primary via-purple-500 to-accent border-b border-primary/20 z-50 backdrop-blur-xl shadow-lg shadow-primary/10 animate-fade-in-down">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link href="/dashboard" className="flex items-center gap-2 flex-shrink-0">
              <div className="w-8 h-8 bg-primary-foreground rounded-lg flex items-center justify-center font-bold text-primary">
                FN
              </div>
              <span className="font-bold text-primary-foreground hidden sm:inline">FinNudge</span>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center gap-1">
              {navigationModules.map((module) => {
                const Icon = module.icon
                const isActive =
                  pathname === module.href || pathname.startsWith(module.href + '/')
                return (
                  <Link key={module.href} href={module.href}>
                    <Button
                      variant={isActive ? 'default' : 'ghost'}
                      size="sm"
                      className={`gap-2 transition-smooth ${
                        isActive
                          ? 'bg-primary-foreground text-primary shadow-lg shadow-white/20 scale-105'
                          : 'text-primary-foreground hover:bg-white/10 hover:translate-y-[-2px]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span className="text-sm font-medium">{module.label}</span>
                    </Button>
                  </Link>
                )
              })}
            </nav>

            {/* Right Section */}
            <div className="flex items-center gap-3">
              {/* Mobile Menu Button */}
              <Button
                variant="ghost"
                size="sm"
                className="lg:hidden text-primary-foreground"
                onClick={() => setMenuOpen(!menuOpen)}
              >
                {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </Button>

              {/* User Dropdown */}
              <div className="hidden sm:flex items-center gap-3 border-l border-primary-foreground/20 pl-3">
                <div className="text-right">
                  <p className="text-xs text-primary-foreground/70">Account</p>
                  <p className="text-sm font-medium text-primary-foreground truncate max-w-[150px]">
                    {user?.email || 'User'}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-primary-foreground hover:bg-primary/20"
                  onClick={handleLogout}
                >
                  <LogOut className="w-4 h-4" />
                </Button>
              </div>

              {/* Mobile Logout */}
              <Button
                variant="ghost"
                size="sm"
                className="lg:hidden text-primary-foreground hover:bg-primary/20"
                onClick={handleLogout}
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Mobile Navigation Menu */}
          {menuOpen && (
            <nav className="lg:hidden pb-4 space-y-2 border-t border-primary-foreground/20">
              {navigationModules.map((module) => {
                const Icon = module.icon
                const isActive =
                  pathname === module.href || pathname.startsWith(module.href + '/')
                return (
                  <Link
                    key={module.href}
                    href={module.href}
                    onClick={() => setMenuOpen(false)}
                  >
                    <Button
                      variant={isActive ? 'default' : 'ghost'}
                      size="sm"
                      className={`w-full justify-start gap-3 ${
                        isActive
                          ? 'bg-primary-foreground text-primary'
                          : 'text-primary-foreground hover:bg-primary/20'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{module.label}</span>
                    </Button>
                  </Link>
                )
              })}
            </nav>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="pt-20 min-h-screen bg-background animate-fade-in-up">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </div>
      </main>
    </div>
  )
}
