"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowDownCircle, ArrowUpCircle, BarChart3, Boxes, Building2, CreditCard, Hammer, Home, LogOut, Menu,
  ShieldCheck, ShoppingCart, Truck, Users, Warehouse, X,
} from "lucide-react";
import { NAV, ROL_LABEL, User, getUser, getToken, logout, puedeVer, puedeVerRuta } from "@/lib/auth";
import { Spinner } from "@/components/ui";

const ICONS: Record<string, any> = {
  home: Home, building: Building2, arrowDown: ArrowDownCircle, arrowUp: ArrowUpCircle, card: CreditCard, chart: BarChart3,
  truck: Truck, boxes: Boxes, cart: ShoppingCart, hammer: Hammer, warehouse: Warehouse, users: Users, shield: ShieldCheck,
};

const GRUPOS: { seccion: string; titulo: string | null }[] = [
  { seccion: "inicio", titulo: null },
  { seccion: "administracion", titulo: "Administración" },
  { seccion: "deposito", titulo: "Depósito" },
  { seccion: "compartido", titulo: "General" },
  { seccion: "admin", titulo: "Sistema" },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const u = getUser();
    if (!u || !getToken()) {
      router.replace("/login");
      return;
    }
    setUser(u);
  }, [router]);

  // Si entra a una sección que su rol no ve, vuelve al inicio
  useEffect(() => {
    if (user && !puedeVerRuta(user.rol, pathname)) router.replace("/dashboard");
    setOpen(false);
  }, [user, pathname, router]);

  if (!user) return <Spinner />;
  const permitido = puedeVerRuta(user.rol, pathname);

  const nav = (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {GRUPOS.map((g) => {
        const items = NAV.filter((n) => n.seccion === g.seccion && puedeVer(user.rol, n.seccion));
        if (!items.length) return null;
        return (
          <div key={g.seccion}>
            {g.titulo && <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">{g.titulo}</p>}
            {items.map((n) => {
              const Icon = ICONS[n.icon];
              const active = n.href === "/dashboard" ? pathname === n.href : pathname.startsWith(n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
                    active ? "bg-teal-500/15 font-semibold text-teal-300" : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4" /> {n.label}
                </Link>
              );
            })}
          </div>
        );
      })}
    </nav>
  );

  const sidebar = (
    <aside className="flex h-full w-64 flex-col bg-slate-900 text-white">
      <div className="flex h-16 items-center justify-between border-b border-slate-800 px-4">
        <img src="/logo-transparente.png" alt="La Constructora" className="h-8" />
        <button className="rounded p-1 text-slate-400 lg:hidden" onClick={() => setOpen(false)} aria-label="Cerrar menú">
          <X className="h-5 w-5" />
        </button>
      </div>
      {nav}
      <div className="border-t border-slate-800 p-4">
        <p className="truncate text-sm font-semibold">{user.nombre_completo || user.nombre}</p>
        <p className="mb-3 text-xs text-slate-400">{ROL_LABEL[user.rol]}</p>
        <button
          onClick={logout}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-800 px-3 py-2 text-sm text-slate-200 transition hover:bg-red-600 hover:text-white"
        >
          <LogOut className="h-4 w-4" /> Cerrar sesión
        </button>
      </div>
    </aside>
  );

  return (
    <div className="flex h-screen overflow-hidden">
      <div className="hidden lg:block no-print">{sidebar}</div>
      {open && (
        <div className="fixed inset-0 z-40 flex lg:hidden no-print">
          {sidebar}
          <div className="flex-1 bg-black/50" onClick={() => setOpen(false)} />
        </div>
      )}
      <main className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-14 items-center gap-3 border-b border-slate-200 bg-white px-4 lg:hidden no-print">
          <button onClick={() => setOpen(true)} className="rounded p-1 text-slate-600" aria-label="Abrir menú">
            <Menu className="h-6 w-6" />
          </button>
          <span className="font-semibold text-slate-800">La Constructora</span>
        </header>
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">{permitido ? children : <Spinner />}</div>
        </div>
      </main>
    </div>
  );
}
