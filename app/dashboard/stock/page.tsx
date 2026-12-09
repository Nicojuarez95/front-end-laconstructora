"use client";

import { useMemo, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Badge, Button, Card, Empty, ErrorBox, Field, Input, Modal, PageHeader, Select, Spinner, Table, Tabs, Td, toast } from "@/components/ui";
import { api } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { TIPO_UBIC, TIPO_UBIC_PLURAL, fechaHora, num } from "@/lib/format";

const TIPO_MOV: Record<string, { label: string; color: string }> = {
  compra: { label: "Compra", color: "blue" },
  remito_salida: { label: "Salida (remito)", color: "orange" },
  remito_entrada: { label: "Entrada (remito)", color: "green" },
  devolucion: { label: "Devolución", color: "purple" },
  ajuste: { label: "Ajuste", color: "gray" },
};

export default function Stock() {
  const [tab, setTab] = useState<"stock" | "movimientos">("stock");
  const [ubic, setUbic] = useState("");
  const [mat, setMat] = useState("");
  const [q, setQ] = useState("");
  const [ajuste, setAjuste] = useState(false);
  const ubicaciones = useApi<any[]>("/api/ubicaciones");
  const materiales = useApi<any[]>("/api/materiales");

  const params = new URLSearchParams();
  if (ubic) params.set("ubicacion_id", ubic);
  if (mat) params.set("material_id", mat);
  const stock = useApi<any[]>(tab === "stock" ? `/api/stock?${params}` : null);
  const movs = useApi<any[]>(tab === "movimientos" ? `/api/stock/movimientos?${params}` : null);

  const ubicOpts = ubicaciones.data.map((u) => ({ value: u.id, label: u.nombre, group: TIPO_UBIC_PLURAL[u.tipo] }));
  const matOpts = materiales.data.map((m) => ({ value: m.id, label: `${m.nombre} (${m.unidad})` }));

  const filas = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? stock.data.filter((r) => `${r.material_nombre} ${r.ubicacion_nombre} ${r.codigo || ""}`.toLowerCase().includes(s)) : stock.data;
  }, [stock.data, q]);

  return (
    <div>
      <PageHeader
        title="Stock"
        subtitle="Dónde está cada material y herramienta."
        actions={
          <Button onClick={() => setAjuste(true)}>
            <SlidersHorizontal className="h-4 w-4" /> Ajustar stock
          </Button>
        }
      />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: "stock", label: "Stock actual" }, { value: "movimientos", label: "Historial de movimientos" }]} />
      <Card className="mb-4 grid grid-cols-1 gap-3 p-4 sm:grid-cols-3">
        <Field label="Ubicación">
          <Select value={ubic} onChange={(e) => setUbic(e.target.value)} options={ubicOpts} placeholder="Todas" />
        </Field>
        <Field label="Material">
          <Select value={mat} onChange={(e) => setMat(e.target.value)} options={matOpts} placeholder="Todos" />
        </Field>
        {tab === "stock" && (
          <Field label="Buscar">
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Material, ubicación, código..." />
          </Field>
        )}
      </Card>

      <Card>
        {tab === "stock" ? (
          stock.loading ? <Spinner /> : stock.error ? <div className="p-4"><ErrorBox error={stock.error} /></div> : filas.length === 0 ? <Empty text="Sin stock para esos filtros." /> : (
            <Table head={["Material", "Tipo", "Ubicación", "Cantidad"]}>
              {filas.map((r) => (
                <tr key={`${r.ubicacion_id}-${r.material_id}`}>
                  <Td className="font-medium">{r.material_nombre}{r.codigo && <span className="ml-2 font-mono text-xs text-slate-400">{r.codigo}</span>}</Td>
                  <Td><Badge color={r.material_tipo === "herramienta" ? "purple" : "blue"}>{r.material_tipo}</Badge></Td>
                  <Td>
                    {r.ubicacion_nombre} <span className="text-xs text-slate-400">({TIPO_UBIC[r.ubicacion_tipo]})</span>
                  </Td>
                  <Td className="font-semibold">{num(r.cantidad)} {r.unidad}</Td>
                </tr>
              ))}
            </Table>
          )
        ) : movs.loading ? <Spinner /> : movs.data.length === 0 ? <Empty /> : (
          <Table head={["Fecha", "Material", "Ubicación", "Movimiento", "Cantidad", "Usuario / nota"]}>
            {movs.data.map((m) => (
              <tr key={m.id}>
                <Td className="whitespace-nowrap">{fechaHora(m.fecha)}</Td>
                <Td className="font-medium">{m.material_nombre}</Td>
                <Td>{m.ubicacion_nombre}</Td>
                <Td><Badge color={TIPO_MOV[m.tipo]?.color}>{TIPO_MOV[m.tipo]?.label}</Badge>{m.remito_id && <span className="ml-1 whitespace-nowrap font-mono text-xs text-slate-400">R-{String(m.remito_id).padStart(6, "0")}</span>}</Td>
                <Td className={`whitespace-nowrap font-semibold ${m.cantidad < 0 ? "text-red-600" : "text-emerald-600"}`}>{m.cantidad > 0 ? "+" : ""}{num(m.cantidad)} {m.unidad}</Td>
                <Td className="text-xs text-slate-500">{[m.usuario, m.nota].filter(Boolean).join(" · ")}</Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      {ajuste && (
        <AjusteModal
          ubicOpts={ubicOpts}
          matOpts={matOpts}
          onClose={() => setAjuste(false)}
          onDone={() => {
            stock.reload();
            movs.reload();
          }}
        />
      )}
    </div>
  );
}

function AjusteModal({ ubicOpts, matOpts, onClose, onDone }: any) {
  const [v, setV] = useState({ ubicacion_id: "", material_id: "", cantidad: "", nota: "" });
  const [actual, setActual] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const cargarActual = async (u: string, m: string) => {
    setActual(null);
    if (!u || !m) return;
    const r = await api(`/api/stock?ubicacion_id=${u}&material_id=${m}`).catch(() => []);
    setActual(r[0]?.cantidad || 0);
  };
  const set = (k: string, val: string) => {
    const nv = { ...v, [k]: val };
    setV(nv);
    if (k === "ubicacion_id" || k === "material_id") cargarActual(nv.ubicacion_id, nv.material_id);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api("/api/stock/ajuste", { method: "POST", body: v });
      toast("Stock ajustado.");
      onDone();
      onClose();
    } catch (err: any) {
      toast(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open onClose={onClose} title="Ajustar stock">
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-slate-500">Para cargar el inventario inicial o corregir después de un conteo. Indicá la cantidad <b>real</b> que hay.</p>
        <Field label="Ubicación *">
          <Select value={v.ubicacion_id} onChange={(e) => set("ubicacion_id", e.target.value)} options={ubicOpts} placeholder="Elegir..." required />
        </Field>
        <Field label="Material *">
          <Select value={v.material_id} onChange={(e) => set("material_id", e.target.value)} options={matOpts} placeholder="Elegir..." required />
        </Field>
        <Field label="Cantidad real *" hint={actual !== null ? `Hoy figura: ${num(actual)}` : undefined}>
          <Input type="number" step="any" min="0" value={v.cantidad} onChange={(e) => set("cantidad", e.target.value)} required />
        </Field>
        <Field label="Motivo">
          <Input value={v.nota} onChange={(e) => set("nota", e.target.value)} placeholder="Inventario inicial, rotura, conteo..." />
        </Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button type="submit" loading={loading}>Guardar ajuste</Button>
        </div>
      </form>
    </Modal>
  );
}
