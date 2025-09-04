"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function DashboardPage() {
  const router = useRouter();

  useEffect(() => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("token");
      if (!token) {
        router.replace("/login");
      }
    }
  }, [router]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6 bg-gray-100">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-800">
          ¡Bienvenido al Panel de Control!
        </h1>
        <p className="mt-4 text-lg text-gray-600">
          Aquí puedes ver un resumen de tus datos.
        </p>
      </div>
    </main>
  );
}