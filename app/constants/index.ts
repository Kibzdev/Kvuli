import { SiteNavLink } from '../../types';


export const SITE_NAV_LINKS: readonly SiteNavLink[] = [
  { label: "Explore", href: "/explore", order: 1 },
  { label: "Work", href: "/work", order: 2 },
  { label: "Services", href: "/services", order: 3 },
  { label: "About", href: "/about", order: 4 },
  { label: "Resources", href: "/resources", order: 5 },
  { label: "Career", href: "/careers", order: 6 },
  { label: "Contact", href: "/contact", order: 7 },
  { label: "Blog", href: "/blog", order: 8 },
] as const;

import { NavLink } from '../../types';

export const NAVIGATION: NavLink[] = [
  {
    label: "Explore",
    href: "/explore",
  },
  {
    label: "Work",
    href: "/work",
  },
  {
    label: "Services",
    href: "/services",
  },
  {
    label: "Resources",
    children: [
      {
        label: "Blog",
        href: "/blog",
      },
      {
        label: "Resources Home",
        href: "/resources",
      },
      {
        label: "Career",
        href: "/careers",
      },
    ],
  },
  {
    label: "About",
    href: "/about",
  },
  {
    label: "Contact",
    href: "/contact",
  },
] as const;