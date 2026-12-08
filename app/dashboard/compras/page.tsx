"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, Plus, Trash2, Truck } from "lucide-react";
import { Button, Card, Empty, ErrorBox, Field, Input, Modal, PageHeader, Select, Spinner, Table, Td, Textarea, toast } from "@/components/ui";
import { ItemLine, ItemsEditor } from "@/components/remitos";
import { api } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { fecha, hoy, money, num } from "@/lib/format";

export default function Compras() {
  const { data, loading, error, reload } = useApi<any[]>("/api/compras");
  const [nueva, setNueva] = useState(false);
  const [ver, setVer] = useState<number | null>(null);

  const eliminar = async (c: any) => {
    if (!confirm(`¿Eliminar la compra #${c.id}? Se descuenta el stock del proveedor (solo si todavía está ahí).`)) return;
    try {
      await api(`/api/compras/${c.id}`, { method: "DELETE" });
      toast("Compra eliminada.");
      reload();
    } catch (e: any) {
      toast(e.message, "error");
    }
  };

  return (
    <div>
      <PageHeader
        title="Compras a proveedores"
        subtitle="Lo comprado queda como stock en el proveedor hasta que se retira con un remito."
        actions={
          <Button onClick={() => setNueva(true)}>
            <Plus className="h-4 w-4" /> Nueva compra
          </Button>
        }
      />
      <Card>
        {loading ? <Spinner /> : error ? <div className="p-4"><ErrorBox error={error} onRetry={reload} /></div> : data.length === 0 ? <Empty text="No hay compras cargadas." /> : (
          <Table head={["Nº", "Fecha", "Proveedor", "Comprobante", "Ítems", "Total", ""]}>
            {data.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50">
                <Td className="font-mono text-xs">#{c.id}</Td>
                <Td>{fecha(c.fecha)}</Td>
                <Td className="font-medium">{c.proveedor_nombre}</Td>
                <Td>{c.numero_comprobante || "—"}</Td>
                <Td>{c.cantidad_items}</Td>
                <Td className="font-semibold">{money(c.total)}</Td>
                <Td className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="sm" onClick={() => setVer(c.id)} title="Ver detalle"><Eye className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="sm" onClick={() => eliminar(c)} title="Eliminar" className="hover:!text-red-600"><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      {nueva && <NuevaCompra onClose={() => setNueva(false)} onDone={reload} />}
      {ver && <VerCompra id={ver} onClose={() => setVer(null)} />}
    </div>
  );
}

function NuevaCompra({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const provs = useApi<any[]>("/api/proveedores");
  const mats = useApi<any[]>("/api/materiales");
  const [v, setV] = useState({ proveedor_id: "", fecha: hoy(), numero_comprobante: "", observaciones: "" });
  const [items, setItems] = useState<ItemLine[]>([{ material_id: "", cantidad: "", precio_unitario: "" }]);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api("/api/compras", { method: "POST", body: { ...v, items } });
      toast("Compra cargada. El material quedó en stock del proveedor.");
      onDone();
      onClose();
    } catch (err: any) {
      toast(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open onClose={onClose} title="Nueva compra" wide>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field label="Proveedor *">
            <Select value={v.proveedor_id} onChange={(e) => setV({ ...v, proveedor_id: e.target.value })} options={provs.data.map((p) => ({ value: p.id, label: p.nombre }))} placeholder="Elegir..." required />
          </Field>
          <Field label="Fecha">
            <Input type="date" value={v.fecha} onChange={(e) => setV({ ...v, fecha: e.target.value })} />
          </Field>
          <Field label="Nº factura / comprobante">
            <Input value={v.numero_comprobante} onChange={(e) => setV({ ...v, numero_comprobante: e.target.value })} />
          </Field>
        </div>
        {provs.data.length === 0 && !provs.loading && (
          <p className="text-sm text-amber-700">No hay proveedores. <Link className="underline" href="/dashboard/proveedores">Crear uno</Link>.</p>
        )}
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Materiales comprados</p>
          {mats.data.length === 0 && !mats.loading ? (
            <p className="text-sm text-amber-700">Primero cargá materiales en <Link className="underline" href="/dashboard/materiales">Materiales</Link>.</p>
          ) : (
            <ItemsEditor items={items} onChange={setItems} materiales={mats.data} withPrice />
          )}
        </div>
        <Field label="Observaciones">
          <Textarea value={v.observaciones} onChange={(e) => setV({ ...v, observaciones: e.target.value })} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button type="submit" loading={loading}>Guardar compra</Button>
        </div>
      </form>
    </Modal>
  );
}

function VerCompra({ id, onClose }: { id: number; onClose: () => void }) {
  const { data, loading } = useApi<any>(`/api/compras/${id}`, null);
  return (
    <Modal open onClose={onClose} title={`Compra #${id}`} wide>
      {loading || !data ? <Spinner /> : (
        <div className="space-y-4 text-sm">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <p><b>Proveedor:</b><br />{data.proveedor_nombre}</p>
            <p><b>Fecha:</b><br />{fecha(data.fecha)}</p>
            <p><b>Comprobante:</b><br />{data.numero_comprobante || "—"}</p>
            <p><b>Cargó:</b><br />{data.usuario_nombre || "—"}</p>
          </div>
          <Table head={["Material", "Cantidad", "P. unitario", "Subtotal"]}>
            {data.items.map((i: any) => (
              <tr key={i.id}>
                <Td className="font-medium">{i.material_nombre}</Td>
                <Td>{num(i.cantidad)} {i.unidad}</Td>
                <Td>{money(i.precio_unitario)}</Td>
                <Td>{money(i.cantidad * i.precio_unitario)}</Td>
              </tr>
            ))}
          </Table>
          <p className="text-right text-base font-bold">Total: {money(data.total)}</p>
          {data.observaciones && <p><b>Observaciones:</b> {data.observaciones}</p>}
          <div className="flex justify-end">
            <Link href="/dashboard/remitos?nuevo=1">
              <Button variant="secondary"><Truck className="h-4 w-4" /> Retirar con un remito</Button>
            </Link>
          </div>
        </div>
      )}
    </Modal>
  );
}
