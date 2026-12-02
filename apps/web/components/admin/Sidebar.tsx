"use client"

import { adminNavSections } from '@/constants';
import { meetsMinRole } from '@/lib/admin/access';
import { cn, getInitials } from '@/lib/utils';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import React, { useSyncExternalStore } from 'react'
import { Avatar, AvatarFallback,  } from "@/components/ui/avatar"
import { Session } from 'next-auth';
import { ChevronsLeft, ChevronsRight } from 'lucide-react';

const COLLAPSE_KEY = "admin-sidebar-collapsed";
const COLLAPSE_EVENT = "admin-sidebar-collapse";

const subscribeCollapse = (onStoreChange: () => void) => {
  const onStorage = (event: StorageEvent) => {
    if (event.key === COLLAPSE_KEY) onStoreChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(COLLAPSE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(COLLAPSE_EVENT, onStoreChange);
  };
};

const getCollapsedSnapshot = () =>
  window.localStorage.getItem(COLLAPSE_KEY) === "true";

const getCollapsedServerSnapshot = () => false;

const Sidebar = ({session}: {session: Session}) => {
    const pathname = usePathname();
    const collapsed = useSyncExternalStore(
      subscribeCollapse,
      getCollapsedSnapshot,
      getCollapsedServerSnapshot,
    );

    const toggleCollapsed = () => {
      const next = !collapsed;
      window.localStorage.setItem(COLLAPSE_KEY, String(next));
      window.dispatchEvent(new Event(COLLAPSE_EVENT));
    };

  return (
    <div className={cn("admin-sidebar", collapsed && "admin-sidebar-collapsed")}>
       {/* flex-1 + min-h-0 lets this block fill the space above the fixed
           user/toggle/footer rows below, and shrink below its content's
           natural height — the two things a flex child needs before an
           overflow-y-auto descendant will actually scroll instead of just
           pushing the sidebar's own height past the viewport. */}
       <div className="flex min-h-0 flex-1 flex-col">
         <div className="logo">
            {collapsed ? (
               <div className="flex size-9 items-center justify-center rounded-full bg-primary-admin text-sm font-bold text-white">
                  K
               </div>
            ) : (
               <Image src="/assets/icons/logo.png" alt="Kvuli Logo" width={142} height={42}/>
            )}
         </div>

         <div className="mt-4 flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto pr-1">
            {adminNavSections.map((group) => {
                const visibleItems = group.items.filter((link) =>
                  meetsMinRole(session?.user?.role, link.minRole)
                );

                // A Sales-only user, e.g., should see no Content section at
                // all — not rendered, not just disabled (see IA doc §1).
                if (visibleItems.length === 0) return null;

                return (
                  <div key={group.section ?? "__root"} className="flex flex-col gap-1">
                    {group.section && (
                      <p className={cn(
                        "px-5 pb-1 text-xs font-semibold uppercase tracking-wide text-light-500",
                        collapsed && "hidden"
                      )}>
                        {group.section}
                      </p>
                    )}
                    <div className="flex flex-col gap-1">
                      {visibleItems.map((link) => {
                        const isSelected =
                        (link.href !=='/admin' &&
                             pathname.includes(link.href) &&
                             (link.href.length > 1 ) ||
                             pathname === link.href
                        );

                        const Icon = link.icon;

                        return (
                             <Link href ={link.href} key={link.href} title={collapsed ? link.label : undefined}>
                                <div className={cn(
                                 "link",
                                 isSelected && "bg-primary shadow-sm",
                                )}
                                >
                                    <Icon
                                       className={cn(
                                          "size-5 shrink-0",
                                          isSelected ? "text-white" : "text-primary"
                                       )}
                                    />
                                    <p className={cn(
                                      isSelected ? "text-white":"text-primary",
                                      collapsed && "hidden"
                                    )}>{link.label}</p>
                                </div>
                             </Link>
                        )
                      })}
                    </div>
                  </div>
                );
            })}
         </div>
       </div>

       <div className="user">
         <Avatar>
            <AvatarFallback className="bg-secondary">{getInitials(session?.user?.name || "IN")}
                     </AvatarFallback>
                   </Avatar>
                   <div className={cn("flex flex-col max-md:hidden", collapsed && "hidden")}>
                     <p className="font-semibold text-primary">{session?.user?.name}</p>
                     <p className='text-light-500 text-xs'>{session?.user?.email}</p>
                   </div>
       </div>

       <button
         type="button"
         onClick={toggleCollapsed}
         aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
         className="sidebar-toggle"
       >
         {collapsed ? <ChevronsRight className="size-4" /> : <ChevronsLeft className="size-4" />}
         <span className={cn(collapsed && "hidden")}>Collapse</span>
       </button>

       <div className={cn(collapsed && "hidden")}>
        <p className="text-sm text-muted-foreground">© 2024 Kvuli. All rights reserved.</p>
       </div>
    </div>
  )
}

export default Sidebar;
