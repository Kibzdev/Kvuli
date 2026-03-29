"use client"

import { adminSidebarLinks } from '@/constants';
import { cn, getInitials } from '@/lib/utils';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import React from 'react'
import { Avatar, AvatarFallback,  } from "@/components/ui/avatar"
import { Session } from 'next-auth';

const Sidebar = ({session}: {session: Session}) => {
    const pathname = usePathname();
  return (
    <div className="admin-sidebar">
       <div>
         <div>
            <Image src="/assets/icons/logo.png" alt="Kvuli Logo" width={142} height={42}/>
         </div>

         <div className="mt-10 flex flex-col gap-5">
            {adminSidebarLinks.map((link) => {
                const isSelected = 
                (link.href !=='/admin' &&
                     pathname.includes(link.href) &&
                     (link.href.length > 1 ) || 
                     pathname === link.href
                );
                
                return (
                     <Link href ={link.href} key={link.href}>
                        <div className={cn(
                         "link",
                         isSelected && "bg-primary shadow-sm",
                        )}
                        >
                            <div className="relative size-5">
                               <Image 
                                  src={link.icon}
                                  alt={`${link.label} Icon`}
                                  fill className={`${isSelected ? "brightess-0 invert" : ""}`}
                                  />
                            </div>
                            <p className={cn(isSelected ? "text-white":"text-primary")}>{link.label}</p>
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
                   <div className="flex flex-col  max-md:hidden">
                     <p className="font-semibold text-primary">{session?.user?.name}</p>
                     <p className='text-light-500 text-xs'>{session?.user?.email}</p>
                   </div>
       </div>

       <div>
        <p className="text-sm text-muted-foreground">© 2024 Kvuli. All rights reserved.</p>
       </div>
    </div>
  )
}

export default Sidebar;
