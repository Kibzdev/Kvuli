import {
  LayoutDashboard,
  FolderKanban,
  Briefcase,
  Users,
  UsersRound,
  BookOpen,
  FileText,
  Library,
  Settings,
} from 'lucide-react';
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
  firstName: "First Name",
  email: "Email",
  password: "Password",
  jobTitle:"Job Title",

};
export const FIELD_TYPES = {
  firstName: "text",
  email: "email",
  password: "password",
  JobTitle:"text",
};

export const adminSidebarLinks = [
  {
    label: "Home",
    href: "/admin",
    icon: LayoutDashboard,
  },
  {
    label: "Projects",
    href: "/admin/projects",
    icon: FolderKanban,
  },
  {
    label: "Services",
    href: "/admin/services",
    icon: Briefcase,
  },
  {
    label: "Users",
    href: "/admin/users",
    icon: Users,
  },
  {
    label: "Teams",
    href: "/admin/teams",
    icon: UsersRound,
  },
  {
    label: "Knowledge Base",
    href: "/admin/knowledge",
    icon: BookOpen,
  },
  {
    label: "White Papers",
    href: "/admin/resources/white-papers",
    icon: FileText,
  },
  {
    label: "Resources",
    href: "/admin/resources",
    icon: Library,
  },
  {
    label: "Settings",
    href: "/admin/settings",
    icon: Settings,
  },
];