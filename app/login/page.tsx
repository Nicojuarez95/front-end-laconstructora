"use client";

import { useEffect, useState } from "react";
import { LogIn } from "lucide-react";
import { api } from "@/lib/api";
import { getToken, saveSession } from "@/lib/auth";
import { Button, Field, Input } from "@/components/ui";

export default function Login() {
  const [nombre, setNombre] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (getToken()) window.location.href = "/dashboard";
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const data = await api("/api/auth/login", { method: "POST", body: { nombre, password }, auth: false });
      saveSession(data.token, data.user);
      window.location.href = "/dashboard";
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-900 p-4">
      <div className="w-full max-w-sm rounded-3xl bg-white p-8 shadow-2xl">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 w-fit rounded-xl bg-slate-900 px-4 py-3">
            <img src="/logo-transparente.png" alt="La Constructora" className="h-8" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Iniciar sesión</h1>
          <p className="mt-1 text-sm text-slate-500">Ingresá con tu usuario</p>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Usuario">
            <Input autoFocus autoCapitalize="none" autoComplete="username" value={nombre} onChange={(e) => setNombre(e.target.value)} required />
          </Field>
          <Field label="Contraseña">
            <Input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </Field>
          {error && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-600">{error}</p>}
          <Button type="submit" loading={loading} className="w-full">
            <LogIn className="h-4 w-4" /> Ingresar
          </Button>
        </form>
      </div>
    </div>
  );
}
