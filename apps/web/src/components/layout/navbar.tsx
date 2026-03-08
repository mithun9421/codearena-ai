'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Code2, Trophy, LayoutDashboard, BookOpen, LogOut, User } from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';
import { clsx } from 'clsx';

const navLinks = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/problems', label: 'Problems', icon: BookOpen },
  { href: '/contests', label: 'Contests', icon: Trophy },
];

export function Navbar() {
  const pathname = usePathname();
  const { user, logout } = useAuthStore();

  return (
    <nav className="h-16 bg-dark-800 border-b border-dark-600 flex items-center px-6">
      {/* Logo */}
      <Link href="/" className="flex items-center gap-2 mr-8">
        <Code2 className="w-6 h-6 text-brand-500" />
        <span className="font-bold text-lg text-white">CodeArena AI</span>
      </Link>

      {/* Nav links */}
      <div className="flex items-center gap-1 flex-1">
        {navLinks.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={clsx(
              'flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors',
              pathname.startsWith(href)
                ? 'bg-brand-600/20 text-brand-400'
                : 'text-dark-300 hover:text-white hover:bg-dark-700',
            )}
          >
            <Icon className="w-4 h-4" />
            {label}
          </Link>
        ))}
      </div>

      {/* User menu */}
      <div className="flex items-center gap-3">
        {user ? (
          <>
            <div className="flex items-center gap-2 text-sm text-dark-200">
              <User className="w-4 h-4" />
              <span>{user.name}</span>
              <span className="text-brand-400 font-mono">{user.rating}</span>
            </div>
            <button
              onClick={logout}
              className="flex items-center gap-1 text-sm text-dark-400 hover:text-white transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </>
        ) : (
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="px-3 py-1.5 text-sm text-dark-200 hover:text-white transition-colors"
            >
              Login
            </Link>
            <Link
              href="/signup"
              className="px-3 py-1.5 text-sm bg-brand-600 text-white rounded-md hover:bg-brand-700 transition-colors"
            >
              Sign Up
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
}
