"use client"

import { adminSidebarLinks } from '@/constants';
import { cn, getInitials } from '@/lib/utils';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import React, { useEffect, useState } from 'react'
import { Avatar, AvatarFallback,  } from "@/components/ui/avatar"
import { Session } from 'next-auth';
import { ChevronsLeft, ChevronsRight } from 'lucide-react';

const COLLAPSE_KEY = "admin-sidebar-collapsed";

const Sidebar = ({session}: {session: Session}) => {
    const pathname = usePathname();
    const [collapsed, setCollapsed] = useState(false);

    useEffect(() => {
      const stored = window.localStorage.getItem(COLLAPSE_KEY);
      if (stored) setCollapsed(stored === "true");
    }, []);

    const toggleCollapsed = () => {
      setCollapsed((prev) => {
        const next = !prev;
        window.localStorage.setItem(COLLAPSE_KEY, String(next));
        return next;
      });
    };

  return (
    <div className={cn("admin-sidebar", collapsed && "admin-sidebar-collapsed")}>
       <div>
         <div className="logo">
            {collapsed ? (
               <div className="flex size-9 items-center justify-center rounded-full bg-primary-admin text-sm font-bold text-white">
                  K
               </div>
            ) : (
               <Image src="/assets/icons/logo.png" alt="Kvuli Logo" width={142} height={42}/>
            )}
         </div>

         <div className="mt-10 flex flex-col gap-5">
            {adminSidebarLinks.map((link) => {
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
