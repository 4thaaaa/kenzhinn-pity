"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/", label: "Ringkasan" },
  { href: "/wishes", label: "Wishes" },
  { href: "/showcase", label: "Showcase" },
  { href: "/target", label: "Target" },
];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Menu utama"
      className="fixed inset-x-0 bottom-4 z-10 flex justify-center px-2"
    >
      <ul className="flex gap-1 rounded-full border border-ink/10 bg-white/90 p-1.5 shadow-lg shadow-ink/5 backdrop-blur">
        {items.map((it) => {
          const active = pathname === it.href;
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                aria-current={active ? "page" : undefined}
                className={`block rounded-full px-2.5 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:px-5 ${
                  active ? "bg-blue-600 text-white" : "text-slate hover:text-ink"
                }`}
              >
                {it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}