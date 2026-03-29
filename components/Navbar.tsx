"use client";
import Link from "next/link";
import { useState } from "react";
import { SITE_NAV_LINKS } from "../constants";
import { Avatar, AvatarFallback,  } from "@/components/ui/avatar"
import { Session } from "next-auth";
import { getInitials } from "@/lib/utils";

  

export default function Navbar({ session}: {session: Session}) {
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMobileItem, setOpenMobileItem] = useState<string | null>(null);

  const navLinks = [...SITE_NAV_LINKS].sort((a, b) => a.order - b.order);

  return (
    <header className="bg-surface fixed top-0 z-50 w-full">
      <nav
        className=" mx-auto flex h-16 max-w-7xl items-center  justify-between px-6"
        aria-label="Primary Navigation"
      >
        <Link href="/" className="text-lg font-bold text-primary">
          Kvuli
        </Link>

        <ul className=" hidden md:flex items-center gap-8">
          {navLinks.map((link) => (
            <li key={link.label}>
              <Link
                href={link.href}
                className="text-sm font-medium text-primary tracking-wide transition"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
        <li className="list-none">
          <Link href="my-profile">
          <Avatar>
            <AvatarFallback className="bg-secondary">{getInitials(session?.user?.name || "IN")}

            </AvatarFallback>
          </Avatar>
          
          </Link>
        </li>
           {/* Mobile toggle*/}
        <button
            className="md:hidden"
            aria-label="Open Menu"
            aria-controls="mobile-menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
          >
            ☰
        </button>
        {mobileOpen && (
             <div id="mobile-menu" 
               className="md:hidden  fixed inset-0 top-0   z-50 bg-secondary">
              <ul className="flex flex-col items-center font-medium  overflow-y-auto tracking-widest text-white bg-secondary h-full">

               <button  
                  aria-label="Close Menu"
                  className="absolute top-4 right-4 text-2xl bg-primary rounded-full w-10 h-10"
                  onClick={()=>setMobileOpen(false)}
               >
                 ✕ 
               </button>

              {NAVIGATION.map((item) => (
                <li key={item.label} className="">
                  {item.href ? (
                    <Link
                      href={item.href}
                      className="block px-4 py-3"
                      onClick={() => setMobileOpen(false)}
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <>
                      <button
                        className="w-full text-left px-4 py-3 font-medium"
                        onClick={() =>
                          setOpenMobileItem(
                            openMobileItem === item.label ? null : item.label,
                          )
                        }
                        aria-expanded={openMobileItem === item.label}
                      >
                        {item.label}
                      </button>

                      {openMobileItem === item.label && (
                        <ul className="pl-6 ">
                          {item.children?.map((child) => (
                            <li key={child.label}>
                              <Link
                                href={child.href}
                                className="block px-4 py-2"
                                onClick={() => setMobileOpen(false)}
                              >
                                {child.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </>
                  )}
                </li>
              ))}
              
            </ul>
          </div>
        )}

      </nav>
    </header>
  );
}
