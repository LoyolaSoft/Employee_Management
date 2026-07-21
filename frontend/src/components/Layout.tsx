import { useRouter } from 'next/router';
import Link from 'next/link';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '@/store';
import { logOut } from '@/store/authSlice';
import { toggleTheme, toggleSidebar, setSidebarOpen } from '@/store/uiSlice';
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  CalendarDays,
  FolderKanban,
  MessageSquare,
  LogOut,
  Sun,
  Moon,
  Menu,
  ChevronLeft,
  Activity,
  FileSpreadsheet,
  Loader2,
  Shield,
  Clock
} from 'lucide-react';
import React, { useState, useEffect } from 'react';
import NotificationBell from './NotificationBell';

interface LayoutProps {
  children: React.ReactNode;
  title: string;
}

export default function Layout({ children, title }: LayoutProps) {
  const router = useRouter();
  const dispatch = useDispatch();
  const { user } = useSelector((state: RootState) => state.auth);
  const { theme, sidebarOpen } = useSelector((state: RootState) => state.ui);
  const [loadingPath, setLoadingPath] = useState<string | null>(null);

  useEffect(() => {
    // Check initial window width to auto-close sidebar on mobile
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      dispatch(setSidebarOpen(false));
    }

    const handleStart = (url: string) => {
      const cleanUrl = url.split('?')[0];
      setLoadingPath(cleanUrl);
    };
    const handleComplete = () => {
      setLoadingPath(null);
    };

    router.events.on('routeChangeStart', handleStart);
    router.events.on('routeChangeComplete', handleComplete);
    router.events.on('routeChangeError', handleComplete);

    return () => {
      router.events.off('routeChangeStart', handleStart);
      router.events.off('routeChangeComplete', handleComplete);
      router.events.off('routeChangeError', handleComplete);
    };
  }, [router]);

  const handleLogout = () => {
    dispatch(logOut());
    router.push('/login');
  };

  const iconMap: Record<string, any> = {
    LayoutDashboard,
    Users,
    CalendarCheck,
    CalendarDays,
    FolderKanban,
    FileSpreadsheet,
    MessageSquare,
    Shield,
    Clock
  };

  const navItems = (user?.menuItems || []).map(item => ({
    name: item.name,
    path: item.path,
    icon: iconMap[item.icon] || LayoutDashboard
  }));

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background text-foreground font-sans">
      
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-30 bg-background/80 backdrop-blur-sm md:hidden" 
          onClick={() => dispatch(toggleSidebar())}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed md:relative z-40 flex h-full flex-col border-r border-border bg-card transition-transform transition-width duration-300 ${
          sidebarOpen ? 'translate-x-0 w-64' : '-translate-x-full md:translate-x-0 w-64 md:w-20'
        }`}
      >
        {/* Sidebar Header */}
        <div className="flex h-16 items-center justify-between px-4 border-b border-border">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-white shadow-md shadow-primary/20">
              <Activity className="h-5 w-5" />
            </div>
            {sidebarOpen && (
              <span className="font-outfit text-lg font-bold tracking-tight bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
                WorkDesk
              </span>
            )}
          </div>
          {sidebarOpen && (
            <button
              onClick={() => dispatch(toggleSidebar())}
              className="rounded-lg p-1.5 hover:bg-muted text-muted-foreground transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Sidebar Nav Items */}
        <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = router.pathname === item.path || (item.path !== '/' && router.pathname.startsWith(item.path));
            const isItemLoading = loadingPath === item.path;
            const Icon = item.icon;

            return (
              <Link key={item.name} href={item.path}>
                <a
                  onClick={() => {
                    if (window.innerWidth < 768 && sidebarOpen) {
                      dispatch(toggleSidebar());
                    }
                  }}
                  className={`menu-item-click-anim relative flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition-all-300 ${
                    sidebarOpen && !isActive ? 'menu-item-hover-shift' : ''
                  } ${
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/15'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  {/* Active line indicator */}
                  {isActive && (
                    <div className="absolute left-0 top-3 bottom-3 w-1 rounded-r-full bg-primary-foreground" />
                  )}
                  
                  {isItemLoading ? (
                    <Loader2 className="h-5 w-5 animate-menu-spin shrink-0" />
                  ) : (
                    <Icon className={`h-5 w-5 shrink-0 transition-transform duration-200 ${
                      isActive ? 'scale-110' : 'group-hover:scale-110'
                    }`} />
                  )}
                  
                  {sidebarOpen && (
                    <span className="font-outfit tracking-wide">{item.name}</span>
                  )}

                  {/* Loading indicator on right if sidebar open */}
                  {sidebarOpen && isItemLoading && (
                    <span className="ml-auto text-xs bg-primary-foreground/20 text-current px-1.5 py-0.5 rounded-md animate-pulse">
                      Loading
                    </span>
                  )}
                </a>
              </Link>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-border bg-card">
          <button
            onClick={() => {
              if (window.innerWidth < 768 && sidebarOpen) {
                dispatch(toggleSidebar());
              }
              handleLogout();
            }}
            className="menu-item-click-anim flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium text-red-500 hover:bg-red-500/10 transition-all-300"
          >
            <LogOut className="h-5 w-5 shrink-0" />
            {sidebarOpen && <span className="font-outfit tracking-wide">Sign Out</span>}
          </button>
        </div>
      </aside>


      {/* Main Content Area */}
      <div className="flex flex-1 flex-col overflow-hidden bg-background">
        
        {/* Topbar */}
        <header className="flex h-16 items-center justify-between border-b border-border bg-card px-6">
          <div className="flex items-center gap-4">
            {!sidebarOpen && (
              <button
                onClick={() => dispatch(toggleSidebar())}
                className="rounded-lg p-1.5 hover:bg-muted text-muted-foreground transition-colors"
              >
                <Menu className="h-5 w-5" />
              </button>
            )}
            <h2 className="text-xl font-bold font-outfit tracking-tight text-foreground">
              {title}
            </h2>
          </div>

          <div className="flex items-center gap-4">
            {/* Notification Bell */}
            <NotificationBell />

            {/* Theme Toggle */}
            <button
              onClick={() => dispatch(toggleTheme())}
              className="rounded-lg p-2 border border-border text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-500" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Profile widget */}
            {user && (
              <Link href="/profile">
                <a className="flex items-center gap-3 pl-4 border-l border-border hover:opacity-80 transition-opacity">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary font-bold">
                    {user.firstName[0]}
                    {user.lastName[0]}
                  </div>
                  <div className="hidden md:flex flex-col text-left">
                    <span className="text-sm font-semibold text-foreground">
                      {user.firstName} {user.lastName}
                    </span>
                    <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                      {user.role}
                    </span>
                  </div>
                </a>
              </Link>
            )}
          </div>
        </header>

        {/* Content body */}
        <main className="flex-1 overflow-y-auto p-8 bg-background relative">
          {children}
        </main>
      </div>

    </div>
  );
}
