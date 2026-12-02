'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/context/LanguageContext';

export const BASE_NAV_LINKS = [
  { label: 'Home', key: 'nav.home', href: '/' },
  { label: 'Explore', key: 'nav.explore', href: '/explore' },
  { label: 'Crowd Status', key: 'nav.crowdStatus', href: '/crowd-status' },
  { label: 'About', key: 'nav.about', href: '/about' },
];

/**
 * ANVAYA Navigation Links Primitive
 * Renders active-state aware links for desktop and mobile navigation with role awareness.
 */
export default function NavigationLinks({
  onLinkClick,
  orientation = 'horizontal',
  className = '',
}) {
  const pathname = usePathname();
  const { user, isAuthenticated } = useAuth();
  const { t } = useLanguage();
  const isVertical = orientation === 'vertical';

  let links = [...BASE_NAV_LINKS];

  // Dynamic links based on role
  if (isAuthenticated && user) {
    if (user.role === 'admin') {
      links.push({ label: 'Admin Portal', key: 'nav.adminPortal', href: '/admin' });
    } else {
      links.push({ label: 'My Bookings', key: 'nav.myBookings', href: '/dashboard' });
      links.push({ label: 'Refunds', key: 'nav.refunds', href: '/account/refunds' });
      links.push({ label: 'My Profile', key: 'nav.myProfile', href: '/profile' });
    }
  }

  return (
    <ul
      className={`${
        isVertical ? 'flex flex-col space-y-2' : 'flex items-center space-x-1 lg:space-x-2'
      } ${className}`}
    >
      {links.map((link) => {
        const isActive =
          link.href === '/'
            ? pathname === '/'
            : pathname?.startsWith(link.href);

        return (
          <li key={link.href}>
            <Link
              href={link.href}
              onClick={onLinkClick}
              className={`block text-xs uppercase tracking-widest font-semibold transition-all duration-150 rounded-md px-3 py-2 select-none ${
                isVertical
                  ? 'text-sm py-3 px-4 border-b border-heritage-sandstone/15'
                  : ''
              } ${
                isActive
                  ? 'text-heritage-green bg-heritage-sandstone-100/60 font-bold'
                  : 'text-heritage-charcoal-700 hover:text-heritage-green hover:bg-heritage-sandstone-50'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              {t(link.key, link.label)}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
