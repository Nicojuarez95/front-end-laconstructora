"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Image from "next/image";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [user, setUser] = useState<{ nombre: string } | null>(null);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    const token = localStorage.getItem("token");

    if (storedUser && token) {
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        router.push("/login");
      }
    } else {
      router.push("/login");
    }
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    router.push("/login");
  };

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <aside className="w-64 bg-gray-900 text-white flex flex-col shadow-lg transition-all">
        {/* Logo */}
        <div className="flex items-center justify-center h-20 border-b border-gray-700">
          <h1 className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-500">
            🏗️ La Constructora
          </h1>
        </div>

        {/* Links */}
        <nav className="flex flex-col mt-6 flex-1 px-4 space-y-2">
          <Link
            href="/dashboard"
            className="px-3 py-2 rounded-xl hover:bg-gray-800 transition-all"
          >
            🏠 Inicio
          </Link>
          <Link
            href="/dashboard/obras"
            className="px-3 py-2 rounded-xl hover:bg-gray-800 transition-all"
          >
            🏗️ Obras
          </Link>
          <Link
            href="/dashboard/proveedores"
            className="px-3 py-2 rounded-xl hover:bg-gray-800 transition-all"
          >
            📦 Proveedores
          </Link>
          <Link
            href="/dashboard/ingresos"
            className="px-3 py-2 rounded-xl hover:bg-gray-800 transition-all"
          >
            💰 Ingresos
          </Link>
          <Link
            href="/dashboard/gastos"
            className="px-3 py-2 rounded-xl hover:bg-gray-800 transition-all"
          >
            💸 Gastos
          </Link>
          <Link
            href="/dashboard/cheques"
            className="px-3 py-2 rounded-xl hover:bg-gray-800 transition-all"
          >
            🏦 Cheques
          </Link>
          <Link
            href="/dashboard/balances"
            className="px-3 py-2 rounded-xl hover:bg-gray-800 transition-all"
          >
            📊 Balances
          </Link>
        </nav>

        {/* Footer */}
        <div className="border-t border-gray-700 px-4 py-4">
          {user && (
            <p className="text-sm mb-3 text-gray-300">
              👋 Hola, <span className="font-semibold">{user.nombre}</span>
            </p>
          )}
          <button
            onClick={handleLogout}
            className="w-full bg-red-600 hover:bg-red-700 transition-all px-3 py-2 rounded-xl text-sm font-medium shadow-md"
          >
            🔒 Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col">
        {/* Topbar */}
        <header className="h-16 bg-white shadow flex items-center justify-between px-6">
          <h2 className="text-xl font-semibold text-gray-800">
            📋 Panel de Control
          </h2>
          {user && (
            <span className="text-gray-600 text-sm">Usuario: {user.nombre}</span>
          )}
        </header>

        {/* Content */}
        <div className="flex-1 p-6 overflow-y-auto">{children}</div>
      </main>
    </div>
  );
}
