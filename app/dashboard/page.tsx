"use client";

import Link from "next/link";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { getUser, puedeVer, User, ROL_LABEL } from "@/lib/auth";
import { useApi } from "@/lib/hooks";
import { fecha, money, num } from "@/lib/format";
import { Badge, Card, ErrorBox, Spinner, Stat, Table, Td } from "@/components/ui";
import { EstadoRemito } from "@/components/remitos";

export default function Inicio() {
  const [user, setUser] = useState<User | null>(null);
  useEffect(() => setUser(getUser()), []);
  if (!user) return null;

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Hola, {user.nombre_completo || user.nombre}</h1>
        <p className="text-sm text-slate-500">{ROL_LABEL[user.rol]}</p>
      </div>
      {puedeVer(user.rol, "administracion") && <ResumenAdministracion />}
      {puedeVer(user.rol, "deposito") && <ResumenDeposito />}
    </div>
  );
}

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-4 text-lg font-semibold text-slate-700">{titulo}</h2>
      {children}
    </section>
  );
}

function ResumenAdministracion() {
  const bal = useApi<any>("/api/balances", null);
  const porObra = useApi<any[]>("/api/balances/por-obra");
  const venc = useApi<any[]>("/api/vencimientos?dias=30");
  if (bal.loading || porObra.loading || venc.loading) return <Spinner />;
  if (bal.error) return <ErrorBox error={bal.error} onRetry={bal.reload} />;
  const activas = porObra.data.filter((o) => o.estado === "En progreso");

  return (
    <Seccion titulo="Administración">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Balance general" value={money(bal.data?.balance)} tone={bal.data?.balance < 0 ? "red" : "green"} />
        <Stat label="Ingresos totales" value={money(bal.data?.ingresos.total)} tone="blue" />
        <Stat label="Gastos totales" value={money(bal.data?.gastos.total)} />
        <Stat label="Obras en progreso" value={activas.length} hint={`${porObra.data.length} en total`} />
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h3 className="font-semibold text-slate-700">Cheques que vencen en 30 días</h3>
            <Link href="/dashboard/cheques" className="text-xs font-medium text-blue-600">Ver cheques</Link>
          </div>
          {venc.data.length === 0 ? (
            <p className="p-4 text-sm text-slate-400">Sin vencimientos próximos.</p>
          ) : (
            <Table head={["Fecha", "Tipo", "Cheque", "Monto"]}>
              {venc.data.slice(0, 8).map((c) => (
                <tr key={c.tipo + c.id}>
                  <Td>{fecha(c.fecha)}</Td>
                  <Td><Badge color={c.tipo === "recibido" ? "green" : "orange"}>{c.tipo}</Badge></Td>
                  <Td>#{c.numero} · {c.banco}</Td>
                  <Td className="font-medium">{money(c.monto)}</Td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
        <Card>
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h3 className="font-semibold text-slate-700">Balance por obra (en progreso)</h3>
            <Link href="/dashboard/balances" className="text-xs font-medium text-blue-600">Ver balances</Link>
          </div>
          {activas.length === 0 ? (
            <p className="p-4 text-sm text-slate-400">No hay obras en progreso.</p>
          ) : (
            <Table head={["Obra", "Ingresos", "Gastos", "Saldo"]}>
              {activas.slice(0, 8).map((o) => (
                <tr key={o.id}>
                  <Td className="font-medium">{o.nombre}</Td>
                  <Td>{money(o.ingresos)}</Td>
                  <Td>{money(o.gastos)}</Td>
                  <Td className={`font-semibold ${o.balance < 0 ? "text-red-600" : "text-emerald-600"}`}>{money(o.balance)}</Td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      </div>
    </Seccion>
  );
}

function ResumenDeposito() {
  const { data, loading, error, reload } = useApi<any>("/api/resumen-deposito", null);
  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  return (
    <Seccion titulo="Depósito">
      {data.por_aprobar_en_deposito > 0 && (
        <Link
          href="/dashboard/remitos"
          className="mb-4 flex items-center justify-between rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-800 transition hover:bg-amber-100"
        >
          <span className="flex items-center gap-2 font-medium">
            <AlertTriangle className="h-5 w-5" /> Tenés {data.por_aprobar_en_deposito} remito(s) llegando al depósito para controlar y aprobar.
          </span>
          <ArrowRight className="h-5 w-5" />
        </Link>
      )}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Remitos pendientes" value={data.remitos_pendientes} tone={data.remitos_pendientes ? "amber" : "slate"} />
        <Stat label="Obras activas" value={data.obras_activas} />
        <Stat label="Depósitos" value={data.depositos} />
        <Stat label="Materiales" value={data.materiales} />
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h3 className="font-semibold text-slate-700">Últimos remitos</h3>
            <Link href="/dashboard/remitos" className="text-xs font-medium text-blue-600">Ver todos</Link>
          </div>
          {data.ultimos_remitos.length === 0 ? (
            <p className="p-4 text-sm text-slate-400">Todavía no hay remitos.</p>
          ) : (
            <Table head={["Nº", "Origen → Destino", "Estado"]}>
              {data.ultimos_remitos.map((r: any) => (
                <tr key={r.id}>
                  <Td className="whitespace-nowrap font-mono text-xs">{r.numero}</Td>
                  <Td>{r.origen_nombre} → {r.destino_nombre}</Td>
                  <Td><EstadoRemito estado={r.estado} /></Td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
        <Card>
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h3 className="font-semibold text-slate-700">Bajo stock mínimo (en depósitos)</h3>
            <Link href="/dashboard/materiales" className="text-xs font-medium text-blue-600">Ver materiales</Link>
          </div>
          {data.bajo_minimo.length === 0 ? (
            <p className="p-4 text-sm text-slate-400">Todo en orden.</p>
          ) : (
            <Table head={["Material", "En depósito", "Mínimo"]}>
              {data.bajo_minimo.map((m: any) => (
                <tr key={m.id}>
                  <Td className="font-medium">{m.nombre}</Td>
                  <Td className="text-red-600">{num(m.stock_deposito)} {m.unidad}</Td>
                  <Td>{num(m.stock_minimo)}</Td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      </div>
    </Seccion>
  );
}
