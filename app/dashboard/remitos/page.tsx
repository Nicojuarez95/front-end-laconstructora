"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Ban, Eye, PackageCheck, Plus } from "lucide-react";
import { Badge, Button, Card, Empty, ErrorBox, Field, Input, Modal, PageHeader, Select, Spinner, Table, Tabs, Td, Textarea, toast } from "@/components/ui";
import { EstadoRemito, ItemLine, ItemsEditor, PrintButton, RecibirForm, RemitoView } from "@/components/remitos";
import { api } from "@/lib/api";
import { getUser } from "@/lib/auth";
import { useApi } from "@/lib/hooks";
import { ESTADO_REMITO, TIPO_UBIC, TIPO_UBIC_PLURAL, fechaHora } from "@/lib/format";

export default function RemitosPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <Remitos />
    </Suspense>
  );
}

function Remitos() {
  const sp = useSearchParams();
  const [tab, setTab] = useState<"aprobar" | "todos">("aprobar");
  const [estado, setEstado] = useState("");
  const [ubic, setUbic] = useState("");
  const [nuevo, setNuevo] = useState(sp.get("nuevo") === "1");
  const [ver, setVer] = useState<number | null>(null);
  const ubicaciones = useApi<any[]>("/api/ubicaciones");

  const qs = tab === "aprobar" ? "estado=pendiente&destino_tipo=deposito" : new URLSearchParams({ ...(estado && { estado }), ...(ubic && { ubicacion_id: ubic }) }).toString();
  const { data, loading, error, reload } = useApi<any[]>(`/api/remitos?${qs}`);

  return (
    <div>
      <PageHeader
        title="Remitos digitales"
        subtitle="Movimientos de materiales y herramientas entre proveedores, depósitos y obras."
        actions={
          <Button onClick={() => setNuevo(true)}>
            <Plus className="h-4 w-4" /> Nuevo remito
          </Button>
        }
      />
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "aprobar", label: "Llegando al depósito (a controlar)" },
          { value: "todos", label: "Todos los remitos" },
        ]}
      />
      {tab === "todos" && (
        <Card className="mb-4 grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
          <Field label="Estado">
            <Select value={estado} onChange={(e) => setEstado(e.target.value)} options={Object.entries(ESTADO_REMITO).map(([k, v]) => ({ value: k, label: v.label }))} placeholder="Todos" />
          </Field>
          <Field label="Ubicación (origen o destino)">
            <Select value={ubic} onChange={(e) => setUbic(e.target.value)} options={ubicaciones.data.map((u) => ({ value: u.id, label: u.nombre, group: TIPO_UBIC_PLURAL[u.tipo] }))} placeholder="Todas" />
          </Field>
        </Card>
      )}

      <Card>
        {loading ? <Spinner /> : error ? <div className="p-4"><ErrorBox error={error} onRetry={reload} /></div> : data.length === 0 ? (
          <Empty text={tab === "aprobar" ? "No hay remitos pendientes de llegar al depósito." : "No hay remitos."} />
        ) : (
          <Table head={["Nº", "Enviado", "Origen", "Destino", "Ítems", "Emitió", "Estado", ""]}>
            {data.map((r) => (
              <tr key={r.id} className="cursor-pointer hover:bg-slate-50" onClick={() => setVer(r.id)}>
                <Td className="whitespace-nowrap font-mono text-xs">{r.numero}</Td>
                <Td className="whitespace-nowrap">{fechaHora(r.fecha_envio)}</Td>
                <Td>{r.origen_nombre} <span className="text-xs text-slate-400">({TIPO_UBIC[r.origen_tipo]})</span></Td>
                <Td>{r.destino_nombre} <span className="text-xs text-slate-400">({TIPO_UBIC[r.destino_tipo]})</span></Td>
                <Td>{r.cantidad_items}</Td>
                <Td className="text-xs">{r.creado_por}</Td>
                <Td><EstadoRemito estado={r.estado} /></Td>
                <Td className="text-right">
                  {r.estado === "pendiente" && r.destino_tipo === "deposito" ? (
                    <Button size="sm" variant="success"><PackageCheck className="h-4 w-4" /> Controlar</Button>
                  ) : (
                    <Button size="sm" variant="ghost"><Eye className="h-4 w-4" /></Button>
                  )}
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      {nuevo && <NuevoRemito ubicaciones={ubicaciones.data} onClose={() => setNuevo(false)} onDone={(id) => { reload(); ubicaciones.reload(); setVer(id); }} />}
      {ver && <VerRemito id={ver} onClose={() => setVer(null)} onChange={() => { reload(); ubicaciones.reload(); }} />}
    </div>
  );
}

function NuevoRemito({ ubicaciones, onClose, onDone }: { ubicaciones: any[]; onClose: () => void; onDone: (id: number) => void }) {
  const [v, setV] = useState({ origen_id: "", destino_id: "", transportista: "", observaciones: "" });
  const [items, setItems] = useState<ItemLine[]>([{ material_id: "", cantidad: "" }]);
  const [stock, setStock] = useState<any[]>([]);
  const [cargandoStock, setCargandoStock] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setStock([]);
    setItems([{ material_id: "", cantidad: "" }]);
    if (!v.origen_id) return;
    let vigente = true; // si cambian el origen antes de que responda, se ignora la respuesta vieja
    setCargandoStock(true);
    api(`/api/ubicaciones/${v.origen_id}`)
      .then((u) => vigente && setStock(u.stock))
      .catch((e) => vigente && toast(e.message, "error"))
      .finally(() => vigente && setCargandoStock(false));
    return () => { vigente = false; };
  }, [v.origen_id]);

  const activas = ubicaciones.filter((u) => u.estado === "activa");
  const origenes = activas.map((u) => ({ value: u.id, label: u.nombre, group: TIPO_UBIC_PLURAL[u.tipo] }));
  const destinos = activas.filter((u) => u.tipo !== "proveedor" && String(u.id) !== v.origen_id).map((u) => ({ value: u.id, label: u.nombre, group: TIPO_UBIC_PLURAL[u.tipo] }));
  const mats = useMemo(() => stock.map((s) => ({ id: s.material_id, nombre: s.nombre, unidad: s.unidad, disponible: s.cantidad })), [stock]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const r = await api("/api/remitos", { method: "POST", body: { ...v, items } });
      toast(`Remito ${r.numero} enviado. Queda pendiente hasta que lo reciban.`);
      onDone(r.id);
      onClose();
    } catch (err: any) {
      toast(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open onClose={onClose} title="Nuevo remito" wide>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Sale de (origen) *" hint="Depósito, obra o stock en proveedor">
            <Select value={v.origen_id} onChange={(e) => setV({ ...v, origen_id: e.target.value })} options={origenes} placeholder="Elegir..." required />
          </Field>
          <Field label="Va a (destino) *">
            <Select value={v.destino_id} onChange={(e) => setV({ ...v, destino_id: e.target.value })} options={destinos} placeholder="Elegir..." required />
          </Field>
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Materiales y herramientas</p>
          {!v.origen_id ? (
            <p className="text-sm text-slate-400">Elegí el origen para ver qué hay disponible.</p>
          ) : cargandoStock ? (
            <p className="text-sm text-slate-400">Cargando lo disponible en el origen...</p>
          ) : stock.length === 0 ? (
            <p className="text-sm text-amber-700">El origen no tiene stock.</p>
          ) : (
            <ItemsEditor items={items} onChange={setItems} materiales={mats} limitToAvailable />
          )}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Transporta / chofer">
            <Input value={v.transportista} onChange={(e) => setV({ ...v, transportista: e.target.value })} />
          </Field>
          <Field label="Observaciones">
            <Textarea rows={1} value={v.observaciones} onChange={(e) => setV({ ...v, observaciones: e.target.value })} />
          </Field>
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button type="submit" loading={loading} disabled={!stock.length}>Enviar remito</Button>
        </div>
      </form>
    </Modal>
  );
}

function VerRemito({ id, onClose, onChange }: { id: number; onClose: () => void; onChange: () => void }) {
  const { data: r, loading, reload } = useApi<any>(`/api/remitos/${id}`, null);
  const [recibir, setRecibir] = useState(false);
  const user = getUser();

  const anular = async () => {
    if (!confirm("¿Anular el remito? El stock vuelve al origen.")) return;
    try {
      await api(`/api/remitos/${id}/anular`, { method: "POST" });
      toast("Remito anulado.");
      reload();
      onChange();
    } catch (e: any) {
      toast(e.message, "error");
    }
  };

  return (
    <Modal open onClose={onClose} title={r ? `Remito ${r.numero}` : "Remito"} wide>
      {loading || !r ? <Spinner /> : (
        <div className="space-y-5">
          <RemitoView r={r} />
          {r.estado === "pendiente" && recibir ? (
            <div className="rounded-2xl border border-emerald-200 p-4">
              <RecibirForm
                remito={r}
                defaultNombre={user?.nombre_completo || user?.nombre || ""}
                onSubmit={async (body) => {
                  const res = await api(`/api/remitos/${id}/recibir`, { method: "POST", body });
                  toast(res.estado === "rechazado" ? "Remito rechazado. El stock volvió al origen." : "Recepción confirmada. Stock actualizado.");
                  setRecibir(false);
                  reload();
                  onChange();
                }}
              />
            </div>
          ) : (
            <div className="flex flex-wrap justify-end gap-2 no-print">
              {r.estado === "pendiente" && (
                <>
                  <Button variant="secondary" onClick={anular}><Ban className="h-4 w-4" /> Anular</Button>
                  <Button variant="success" onClick={() => setRecibir(true)}><PackageCheck className="h-4 w-4" /> Controlar y recibir</Button>
                </>
              )}
              <PrintButton />
            </div>
          )}
          {r.estado === "pendiente" && r.destino_tipo === "obra" && !recibir && (
            <p className="text-xs text-slate-500 no-print">
              <Badge color="blue">Tip</Badge> Lo normal es que el encargado lo reciba desde su link de obra.
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}
