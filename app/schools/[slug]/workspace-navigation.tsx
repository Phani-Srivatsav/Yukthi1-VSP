"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, useSyncExternalStore } from "react";
import { SignOutButton } from "../../sign-in/session-controls";
import { WorkspaceIcon, type WorkspaceIconName } from "./workspace-icons";

export type WorkspaceLink = {
  href: string;
  label: string;
  icon: WorkspaceIconName;
  section?: string;
};

function subscribeToHash(change: () => void) {
  window.addEventListener("hashchange", change);
  return () => window.removeEventListener("hashchange", change);
}

export function WorkspaceNavigation({ school, name, profileHref, roles, links }: {
  school: string;
  name: string;
  profileHref: string;
  roles: string[];
  links: WorkspaceLink[];
}) {
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const path = usePathname();
  const hash = useSyncExternalStore(subscribeToHash, () => window.location.hash, () => "");
  const home = links[0].href;
  const active = links.find(link => link.href === path + hash)
    ?? links.find(link => link.href === path)
    ?? links.find(link => link.section && path.startsWith(home + link.section))
    ?? links.filter(link => link.href !== home && path.startsWith(link.href + "/"))
      .sort((first, second) => second.href.length - first.href.length)[0];
  const initials = name.trim().split(/\s+/).slice(0, 2).map(part => Array.from(part)[0]).join("");

  return (
    <aside className="workspace-sidebar" onKeyDown={event => {
      if (event.key === "Escape" && open) {
        setOpen(false);
        menuButton.current?.focus();
      }
    }}>
      <div className="sidebar-top">
        <div className="sidebar-brand">
          <Link className="project wordmark" href={home} onClick={() => setOpen(false)}>YuktiOne</Link>
          <p>{school}</p>
        </div>
        <button className="sidebar-toggle secondary" type="button" ref={menuButton} aria-controls="workspace-navigation" aria-expanded={open} onClick={() => setOpen(!open)}>
          <WorkspaceIcon name={open ? "close" : "menu"} />
          {open ? "Close menu" : "Menu"}
        </button>
      </div>
      <div className="sidebar-body" id="workspace-navigation" data-open={open}>
        <nav aria-label="Workspace sections">
          <ul className="sidebar-links">
            {links.map(link => {
              const current = active === link ? (link.href.includes("#") && link.href === path + hash ? "location" : "page") : undefined;
              return <li key={link.href}>
                {link.href.includes("#") ? (
                  <a className="sidebar-link" href={link.href} aria-current={current} onClick={() => setOpen(false)}><WorkspaceIcon name={link.icon} />{link.label}</a>
                ) : (
                  <Link className="sidebar-link" href={link.href} aria-current={current} onClick={() => setOpen(false)}><WorkspaceIcon name={link.icon} />{link.label}</Link>
                )}
              </li>;
            })}
          </ul>
        </nav>
        <div className="sidebar-account">
          <div className="sidebar-identity">
            <span className="sidebar-initials" aria-hidden="true">{initials}</span>
            <div><Link href={profileHref} onClick={() => setOpen(false)}><strong>{name}</strong></Link><p>{roles.join(", ")}</p></div>
          </div>
          <SignOutButton />
        </div>
      </div>
    </aside>
  );
}
