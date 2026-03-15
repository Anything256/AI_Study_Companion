// components/layout/AppShell.tsx
'use client';

import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, MessageSquare, FileText, Layers, BrainCircuit,
  CalendarDays, HelpCircle, Search, Settings, ChevronLeft,
  Menu, X, Sparkles, Bell, LogOut, User, Moon, Sun, BookOpen,
  Trophy, Zap
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { cn } from '@/lib/utils';

const navItems = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'AI Chat', href: '/chat', icon: MessageSquare, badge: 'AI' },
  { label: 'Notes Library', href: '/notes', icon: FileText },
  { label: 'Flashcards', href: '/flashcards', icon: Layers },
  { label: 'Quizzes', href: '/quizzes', icon: BrainCircuit },
  { label: 'Study Planner', href: '/planner', icon: CalendarDays },
  { label: 'Doubt Solver', href: '/doubt', icon: HelpCircle, badge: 'AI' },
];

const bottomItems = [
  { label: 'Search', href: '/search', icon: Search },
  { label: 'Profile', href: '/profile', icon: User },
  { label: 'Settings', href: '/settings', icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);
  useEffect(() => { setMobileOpen(false); }, [pathname]);

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Mobile overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 z-40 md:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 72 : 240 }}
        transition={{ duration: 0.25, ease: 'easeInOut' }}
        className={cn(
          'hidden md:flex flex-col h-full border-r border-border/50 bg-card/30 backdrop-blur-xl',
          'relative z-30 shrink-0'
        )}
      >
        <SidebarContent collapsed={collapsed} pathname={pathname} bottomItems={bottomItems} navItems={navItems} />
        
        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3.5 top-20 h-7 w-7 rounded-full border border-border bg-card
                     flex items-center justify-center shadow-sm hover:bg-accent transition-colors z-10"
        >
          <motion.div animate={{ rotate: collapsed ? 180 : 0 }} transition={{ duration: 0.2 }}>
            <ChevronLeft className="h-3.5 w-3.5 text-muted-foreground" />
          </motion.div>
        </button>
      </motion.aside>

      {/* Mobile Sidebar */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.aside
            initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="fixed left-0 top-0 h-full w-[240px] z-50 md:hidden border-r border-border bg-card"
          >
            <SidebarContent collapsed={false} pathname={pathname} bottomItems={bottomItems} navItems={navItems} />
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="h-14 border-b border-border/50 flex items-center gap-3 px-4 bg-card/20 backdrop-blur-sm shrink-0">
          <button
            onClick={() => setMobileOpen(true)}
            className="md:hidden p-2 rounded-lg hover:bg-accent transition-colors"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="flex-1 flex items-center gap-2">
            <PageTitle pathname={pathname} />
          </div>

          <div className="flex items-center gap-1.5">
            {/* Search */}
            <Link href="/search">
              <button className="p-2 rounded-lg hover:bg-accent transition-colors">
                <Search className="h-4.5 w-4.5 text-muted-foreground" />
              </button>
            </Link>

            {/* Notifications */}
            <button className="relative p-2 rounded-lg hover:bg-accent transition-colors">
              <Bell className="h-4.5 w-4.5 text-muted-foreground" />
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-primary" />
            </button>

            {/* Theme toggle */}
            {mounted && (
              <button
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="p-2 rounded-lg hover:bg-accent transition-colors"
              >
                {theme === 'dark'
                  ? <Sun className="h-4.5 w-4.5 text-muted-foreground" />
                  : <Moon className="h-4.5 w-4.5 text-muted-foreground" />
                }
              </button>
            )}

            {/* User avatar */}
            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-primary to-purple-500
                            flex items-center justify-center text-white text-xs font-semibold cursor-pointer
                            hover:opacity-90 transition-opacity">
              S
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto main-content">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="h-full"
          >
            {children}
          </motion.div>
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-card/80 backdrop-blur-xl
                      border-t border-border z-30 flex items-center justify-around px-2 py-2">
        {navItems.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active = pathname.startsWith(item.href);
          return (
            <Link key={item.href} href={item.href}>
              <div className={cn(
                'flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-colors',
                active ? 'text-primary' : 'text-muted-foreground'
              )}>
                <Icon className="h-5 w-5" />
                <span className="text-[10px] font-medium">{item.label.split(' ')[0]}</span>
              </div>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

function SidebarContent({ collapsed, pathname, navItems, bottomItems }: any) {
  return (
    <div className="flex flex-col h-full py-4">
      {/* Logo */}
      <div className={cn('flex items-center gap-2.5 px-4 mb-6', collapsed && 'justify-center px-0')}>
        <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-primary to-purple-500
                        flex items-center justify-center shrink-0 shadow-lg shadow-primary/20">
          <Sparkles className="h-4 w-4 text-white" />
        </div>
        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: 'auto' }}
              exit={{ opacity: 0, width: 0 }}
              className="overflow-hidden whitespace-nowrap"
            >
              <span className="font-semibold text-sm tracking-tight">Study Companion</span>
              <span className="text-[10px] text-primary font-medium block -mt-0.5">AI-Powered</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Upgrade banner */}
      <AnimatePresence>
        {!collapsed && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="mx-3 mb-4 p-3 rounded-xl bg-gradient-to-r from-primary/10 to-purple-500/10
                       border border-primary/20 cursor-pointer hover:border-primary/40 transition-colors"
          >
            <div className="flex items-center gap-2">
              <Zap className="h-3.5 w-3.5 text-primary shrink-0" />
              <span className="text-xs font-medium text-primary">Upgrade to Premium</span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">Unlimited AI access</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main nav */}
      <nav className="flex-1 px-2 space-y-0.5">
        {navItems.map((item: any) => {
          const Icon = item.icon;
          const active = pathname.startsWith(item.href);
          return (
            <Link key={item.href} href={item.href}>
              <motion.div
                whileHover={{ x: collapsed ? 0 : 2 }}
                className={cn(
                  'sidebar-item',
                  active && 'active',
                  collapsed && 'justify-center px-0'
                )}
              >
                <Icon className={cn('h-4.5 w-4.5 shrink-0', active ? 'text-primary' : '')} />
                <AnimatePresence>
                  {!collapsed && (
                    <motion.span
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      className="text-sm flex-1"
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>
                {!collapsed && item.badge && (
                  <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-md font-medium">
                    {item.badge}
                  </span>
                )}
              </motion.div>
            </Link>
          );
        })}
      </nav>

      {/* Bottom nav */}
      <div className="px-2 space-y-0.5 border-t border-border/50 pt-3 mt-3">
        {bottomItems.map((item: any) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link key={item.href} href={item.href}>
              <div className={cn('sidebar-item', active && 'active', collapsed && 'justify-center px-0')}>
                <Icon className="h-4 w-4 shrink-0" />
                <AnimatePresence>
                  {!collapsed && (
                    <motion.span
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      className="text-sm"
                    >{item.label}</motion.span>
                  )}
                </AnimatePresence>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

const pageTitles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/chat': 'AI Chat',
  '/notes': 'Notes Library',
  '/flashcards': 'Flashcards',
  '/quizzes': 'Quizzes',
  '/planner': 'Study Planner',
  '/doubt': 'Doubt Solver',
  '/search': 'Search',
  '/profile': 'Profile',
  '/settings': 'Settings',
};

function PageTitle({ pathname }: { pathname: string }) {
  const match = Object.entries(pageTitles).find(([key]) => pathname.startsWith(key));
  const title = match?.[1] || 'Dashboard';
  return <h1 className="text-sm font-semibold">{title}</h1>;
}
