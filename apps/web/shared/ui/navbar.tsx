'use client';

import { useQuery } from '@apollo/client/react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';

import { useAuth } from '../../core/auth/auth-context';
import { MY_CART_QUERY } from '../../lib/graphql';
import type { MyCartData } from '../../lib/graphql-types';

export function Navbar() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const { data } = useQuery(MY_CART_QUERY, { skip: !user });

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  if (!user) return null;

  const cartCount = ((data as MyCartData | undefined)?.myCart?.items ?? []).reduce(
    (sum, item) => sum + item.quantity,
    0,
  );

  const links = [
    { href: '/restaurants', label: 'Restaurants' },
    { href: '/cart', label: 'Cart', badge: cartCount },
  ];

  if (user.role !== 'MEMBER') {
    links.push({ href: '/orders', label: 'Orders' });
  }

  if (user.role === 'ADMIN') {
    links.push({ href: '/payments', label: 'Payments' });
  }

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-8">
            <Link href="/restaurants" className="text-xl font-bold text-orange-600 tracking-tight">
              🍕 Full-stack
            </Link>
            <div className="hidden sm:flex items-center gap-1">
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-3 py-2 rounded-lg text-sm font-medium ${
                    pathname === link.href
                      ? 'bg-orange-50 text-orange-700'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <span>{link.label}</span>
                    {typeof link.badge === 'number' && (
                      <span
                        className={`min-w-5 h-5 px-1 inline-flex items-center justify-center rounded-full text-[11px] font-semibold ${
                          link.badge > 0
                            ? 'bg-orange-600 text-white'
                            : 'bg-slate-200 text-slate-500'
                        }`}
                      >
                        {link.badge}
                      </span>
                    )}
                  </span>
                </Link>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-sm font-medium text-slate-900">{user.name}</span>
              <span className="text-xs text-slate-500">
                {user.role}
                {user.country ? ` · ${user.country}` : ''}
              </span>
            </div>
            <button
              onClick={handleLogout}
              className="text-sm text-slate-500 hover:text-red-600 px-3 py-1.5 rounded-lg hover:bg-red-50 font-medium"
            >
              Logout
            </button>
          </div>
        </div>
        <div className="sm:hidden flex gap-1 pb-2 overflow-x-auto">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                pathname === link.href
                  ? 'bg-orange-50 text-orange-700'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <span>{link.label}</span>
                {typeof link.badge === 'number' && (
                  <span
                    className={`min-w-4 h-4 px-1 inline-flex items-center justify-center rounded-full text-[10px] font-semibold ${
                      link.badge > 0 ? 'bg-orange-600 text-white' : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {link.badge}
                  </span>
                )}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
}
