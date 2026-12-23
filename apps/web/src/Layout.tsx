import { useState, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { api } from './api';
import { UpdatePrompt } from './UpdatePrompt';

const links = [
  { href: '/', label: 'Ma cave' },
  { href: '/sortir', label: 'Sortir une bouteille' },
  { href: '/vins/nouveau', label: 'Ajouter un vin' },
  { href: '/degustations', label: 'Dégustations' },
];

async function logout() {
  if (!confirm('Se déconnecter de Vinono sur cet appareil ?')) return;
  await api.logout().catch(() => undefined);
  window.location.assign('/');
}

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const linkClass = (href: string) =>
    `rounded-xl px-3 py-3 text-lg font-semibold whitespace-nowrap ${
      location === href ? 'bg-white/20 text-white' : 'text-white/90 hover:bg-white/10'
    }`;

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 bg-wine-800 text-white shadow-md">
        <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-2">
          <Link href="/" className="flex items-center gap-3" onClick={() => setMenuOpen(false)}>
            <img src="/logo.svg" alt="" className="size-11" />
            <span className="text-2xl font-bold">Vinono</span>
          </Link>
          <nav className="ml-auto hidden gap-1 lg:flex" aria-label="Menu principal">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className={linkClass(link.href)}>
                {link.label}
              </Link>
            ))}
            <button
              type="button"
              className="rounded-xl px-3 py-3 text-lg font-semibold whitespace-nowrap text-white/70 hover:bg-white/10"
              onClick={() => void logout()}
            >
              Se déconnecter
            </button>
          </nav>
          <button
            type="button"
            className="ml-auto flex size-14 items-center justify-center rounded-xl hover:bg-white/10 lg:hidden"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <svg
              viewBox="0 0 24 24"
              className="size-8"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            >
              {menuOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
        {menuOpen && (
          <nav
            className="flex flex-col gap-1 border-t border-white/20 px-4 py-3 lg:hidden"
            aria-label="Menu principal"
          >
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={linkClass(link.href)}
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            <button
              type="button"
              className="rounded-xl px-4 py-3 text-left text-lg font-semibold text-white/70 hover:bg-white/10"
              onClick={() => void logout()}
            >
              Se déconnecter
            </button>
          </nav>
        )}
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-6">
        {children}
      </main>

      <UpdatePrompt />
    </div>
  );
}
