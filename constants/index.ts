import { SiteNavLink } from '../types';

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



export const FIELD_NAMES = {
  fullName: "Full Name",
  email: "Email",
  password: "Password",

};
export const FIELD_TYPES = {
  fullName: "text",
  email: "email",
  password: "password",
};