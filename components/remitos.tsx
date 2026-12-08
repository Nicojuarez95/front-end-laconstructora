"use client";

import { useState } from "react";
import { Plus, Printer, Trash2, CheckCircle2, XCircle } from "lucide-react";
import { Badge, Button, Field, Input, Select, Textarea, Table, Td, toast } from "./ui";
import { ESTADO_REMITO, TIPO_UBIC, fecha, fechaHora, money, num } from "@/lib/format";

export type MaterialOpt = { id: number; nombre: string; unidad: string; disponible?: number; tipo?: string };
export type ItemLine = { material_id: string | number; cantidad: string | number; precio_unitario?: string | number };

export function EstadoRemito({ estado }: { estado: string }) {
  const e = ESTADO_REMITO[estado] || { label: estado, color: "gray" };
  return <Badge color={e.color}>{e.label}</Badge>;
}

/** Editor de líneas de materiales (para remitos y compras). */
export function ItemsEditor({
  items,
  onChange,
  materiales,
  withPrice,
  limitToAvailable,
}: {
  items: ItemLine[];
  onChange: (items: ItemLine[]) => void;
  materiales: MaterialOpt[];
  withPrice?: boolean;
  limitToAvailable?: boolean;
}) {
  const upd = (i: number, k: keyof ItemLine, v: any) => onChange(items.map((it, j) => (j === i ? { ...it, [k]: v } : it)));
  const byId = new Map(materiales.map((m) => [String(m.id), m]));
  const total = items.reduce((a, it) => a + (Number(it.cantidad) || 0) * (Number(it.precio_unitario) || 0), 0);

  return (
    <div className="space-y-2">
      {items.map((it, i) => {
        const m = byId.get(String(it.material_id));
        const excede = limitToAvailable && m && Number(it.cantidad) > (m.disponible || 0);
        return (
          <div key={i} className="grid grid-cols-12 items-start gap-2 rounded-xl bg-slate-50 p-2">
            <div className={withPrice ? "col-span-12 sm:col-span-6" : "col-span-12 sm:col-span-8"}>
              <Select
                value={it.material_id}
                onChange={(e) => upd(i, "material_id", e.target.value)}
                placeholder="Elegir material o herramienta..."
                options={materiales.map((mm) => ({
                  value: mm.id,
                  label: `${mm.nombre}${limitToAvailable ? ` — disp: ${num(mm.disponible)} ${mm.unidad}` : ` (${mm.unidad})`}`,
                }))}
                required
              />
            </div>
            <div className={withPrice ? "col-span-5 sm:col-span-2" : "col-span-9 sm:col-span-3"}>
              <Input
                type="number"
                step="any"
                min="0"
                placeholder="Cant."
                value={it.cantidad}
                onChange={(e) => upd(i, "cantidad", e.target.value)}
                className={excede ? "!border-red-500" : ""}
                required
              />
              {excede && <span className="text-xs text-red-600">Supera lo disponible</span>}
            </div>
            {withPrice && (
              <div className="col-span-5 sm:col-span-3">
                <Input type="number" step="any" min="0" placeholder="$ unitario" value={it.precio_unitario ?? ""} onChange={(e) => upd(i, "precio_unitario", e.target.value)} />
              </div>
            )}
            <div className="col-span-2 flex justify-end sm:col-span-1">
              <Button type="button" variant="ghost" size="sm" onClick={() => onChange(items.filter((_, j) => j !== i))} title="Quitar">
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        );
      })}
      <div className="flex items-center justify-between">
        <Button type="button" variant="secondary" size="sm" onClick={() => onChange([...items, { material_id: "", cantidad: "", precio_unitario: "" }])}>
          <Plus className="h-4 w-4" /> Agregar línea
        </Button>
        {withPrice && <span className="text-sm font-semibold text-slate-700">Total: {money(total)}</span>}
      </div>
    </div>
  );
}

/** Vista del remito (imprimible). */
export function RemitoView({ r }: { r: any }) {
  const recibido = r.estado !== "pendiente" && r.estado !== "anulado";
  return (
    <div className="print-area space-y-4 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">La Constructora SRL · Remito digital</p>
          <p className="text-2xl font-bold text-slate-800">{r.numero}</p>
          <p className="text-slate-500">Enviado: {fechaHora(r.fecha_envio)}</p>
        </div>
        <EstadoRemito estado={r.estado} />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-xs font-semibold uppercase text-slate-500">Origen</p>
          <p className="font-semibold">{r.origen_nombre}</p>
          <p className="text-xs text-slate-500">{TIPO_UBIC[r.origen_tipo]}</p>
        </div>
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-xs font-semibold uppercase text-slate-500">Destino</p>
          <p className="font-semibold">{r.destino_nombre}</p>
          <p className="text-xs text-slate-500">
            {TIPO_UBIC[r.destino_tipo]}
            {r.destino_direccion ? ` · ${r.destino_direccion}` : ""}
          </p>
        </div>
      </div>
      <Table head={["Material / herramienta", "Enviado", ...(recibido ? ["Recibido"] : [])]}>
        {(r.items || []).map((it: any) => (
          <tr key={it.id}>
            <Td>
              {it.material_nombre}
              {it.material_tipo === "herramienta" && <span className="ml-2"><Badge color="purple">herramienta</Badge></span>}
            </Td>
            <Td className="whitespace-nowrap">
              {num(it.cantidad)} {it.unidad}
            </Td>
            {recibido && (
              <Td className={`whitespace-nowrap ${it.cantidad_recibida !== it.cantidad ? "font-semibold text-orange-600" : ""}`}>
                {num(it.cantidad_recibida)} {it.unidad}
              </Td>
            )}
          </tr>
        ))}
      </Table>
      <div className="grid grid-cols-1 gap-2 text-slate-600 sm:grid-cols-2">
        <p><b>Emitido por:</b> {r.creado_por}</p>
        {r.transportista && <p><b>Transporta:</b> {r.transportista}</p>}
        {r.observaciones && <p className="sm:col-span-2"><b>Observaciones:</b> {r.observaciones}</p>}
        {r.fecha_recepcion && (
          <p><b>{r.estado === "rechazado" ? "Rechazado" : "Recibido"} por:</b> {r.recibido_por} · {fechaHora(r.fecha_recepcion)}</p>
        )}
        {r.observaciones_recepcion && <p className="sm:col-span-2"><b>Obs. recepción:</b> {r.observaciones_recepcion}</p>}
      </div>
      <div className="hidden grid-cols-2 gap-10 pt-16 print:grid">
        <p className="border-t border-slate-400 pt-1 text-center text-xs">Firma entrega</p>
        <p className="border-t border-slate-400 pt-1 text-center text-xs">Firma recepción</p>
      </div>
    </div>
  );
}

export function PrintButton() {
  return (
    <Button variant="secondary" onClick={() => window.print()} className="no-print">
      <Printer className="h-4 w-4" /> Imprimir / PDF
    </Button>
  );
}

/** Formulario para controlar y aceptar (o rechazar) un remito que llega. */
export function RecibirForm({
  remito,
  onSubmit,
  defaultNombre = "",
}: {
  remito: any;
  onSubmit: (body: any) => Promise<void>;
  defaultNombre?: string;
}) {
  const [cant, setCant] = useState<Record<number, string>>(() => Object.fromEntries(remito.items.map((i: any) => [i.id, String(i.cantidad)])));
  const [recibidoPor, setRecibidoPor] = useState(defaultNombre);
  const [obs, setObs] = useState("");
  const [loading, setLoading] = useState<"" | "ok" | "rech">("");

  const enviar = async (rechazar: boolean) => {
    if (!recibidoPor.trim()) return toast("Indicá quién recibe.", "error");
    if (rechazar && !confirm("¿Rechazar el remito? Todo vuelve al origen.")) return;
    setLoading(rechazar ? "rech" : "ok");
    try {
      await onSubmit({
        rechazar,
        recibido_por: recibidoPor,
        observaciones_recepcion: obs,
        items: remito.items.map((i: any) => ({ id: i.id, cantidad_recibida: Number(cant[i.id] || 0) })),
      });
    } catch (e: any) {
      toast(e.message, "error");
    } finally {
      setLoading("");
    }
  };

  const hayDiferencias = remito.items.some((i: any) => Number(cant[i.id]) !== i.cantidad);

  return (
    <div className="space-y-4 no-print">
      <p className="text-sm text-slate-600">Controlá lo que llegó. Si falta algo, corregí la cantidad recibida.</p>
      <div className="space-y-2">
        {remito.items.map((i: any) => (
          <div key={i.id} className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
            <div className="flex-1">
              <p className="font-medium text-slate-800">{i.material_nombre}</p>
              <p className="text-xs text-slate-500">
                Enviado: {num(i.cantidad)} {i.unidad}
              </p>
            </div>
            <div className="w-28">
              <Input type="number" step="any" min="0" max={i.cantidad} value={cant[i.id]} onChange={(e) => setCant({ ...cant, [i.id]: e.target.value })} />
            </div>
          </div>
        ))}
      </div>
      {hayDiferencias && (
        <p className="rounded-lg bg-orange-50 p-2 text-xs text-orange-700">Hay diferencias: el remito quedará como “Recibido con diferencias”.</p>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Recibe (nombre) *">
          <Input value={recibidoPor} onChange={(e) => setRecibidoPor(e.target.value)} />
        </Field>
        <Field label="Observaciones">
          <Input value={obs} onChange={(e) => setObs(e.target.value)} placeholder="Opcional" />
        </Field>
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="danger" onClick={() => enviar(true)} loading={loading === "rech"} disabled={!!loading}>
          <XCircle className="h-4 w-4" /> Rechazar
        </Button>
        <Button variant="success" onClick={() => enviar(false)} loading={loading === "ok"} disabled={!!loading}>
          <CheckCircle2 className="h-4 w-4" /> Confirmar recepción
        </Button>
      </div>
    </div>
  );
}

export function resumenItems(r: any) {
  return `${r.cantidad_items} ítem(s) · ${fecha(r.fecha_envio)}`;
}
