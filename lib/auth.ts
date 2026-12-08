"use client";

export type Rol = "admin" | "administracion" | "deposito" | "arquitecto";
export type User = { id: number; nombre: string; nombre_completo?: string | null; rol: Rol };

export const ROL_LABEL: Record<Rol, string> = {
  admin: "Admin general",
  administracion: "Administración",
  deposito: "Depósito",
  arquitecto: "Arquitecto",
};

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token");
}

export function getUser(): User | null {
  if (typeof window === "undefined") return null;
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

export function saveSession(token: string, user: User) {
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(user));
}

export function logout() {
  if (typeof window === "undefined") return;
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  if (!window.location.pathname.startsWith("/login")) window.location.href = "/login";
}

/** Secciones del panel y qué roles las ven (admin ve todo). */
export type Seccion = "inicio" | "administracion" | "deposito" | "compartido" | "admin";

export const NAV: { href: string; label: string; icon: string; seccion: Seccion }[] = [
  { href: "/dashboard", label: "Inicio", icon: "home", seccion: "inicio" },
  // Administración
  { href: "/dashboard/obras", label: "Obras", icon: "building", seccion: "administracion" },
  { href: "/dashboard/ingresos", label: "Ingresos", icon: "arrowDown", seccion: "administracion" },
  { href: "/dashboard/gastos", label: "Gastos", icon: "arrowUp", seccion: "administracion" },
  { href: "/dashboard/cheques", label: "Cheques", icon: "card", seccion: "administracion" },
  { href: "/dashboard/balances", label: "Balances", icon: "chart", seccion: "administracion" },
  // Depósito
  { href: "/dashboard/remitos", label: "Remitos", icon: "truck", seccion: "deposito" },
  { href: "/dashboard/stock", label: "Stock", icon: "boxes", seccion: "deposito" },
  { href: "/dashboard/compras", label: "Compras", icon: "cart", seccion: "deposito" },
  { href: "/dashboard/materiales", label: "Materiales", icon: "hammer", seccion: "deposito" },
  { href: "/dashboard/ubicaciones", label: "Depósitos y obras", icon: "warehouse", seccion: "deposito" },
  // Compartido
  { href: "/dashboard/proveedores", label: "Proveedores", icon: "users", seccion: "compartido" },
  // Solo admin
  { href: "/dashboard/usuarios", label: "Usuarios", icon: "shield", seccion: "admin" },
];

export function puedeVer(rol: Rol | undefined, seccion: Seccion): boolean {
  if (!rol) return false;
  if (rol === "admin") return true;
  switch (seccion) {
    case "inicio":
      return true;
    case "administracion":
      return rol === "administracion";
    case "deposito":
      return rol === "deposito";
    case "compartido":
      return rol === "administracion" || rol === "deposito";
    default:
      return false;
  }
}

export function puedeVerRuta(rol: Rol | undefined, pathname: string): boolean {
  const item = [...NAV].sort((a, b) => b.href.length - a.href.length).find((n) => pathname === n.href || pathname.startsWith(n.href + "/"));
  return item ? puedeVer(rol, item.seccion) : true;
}
