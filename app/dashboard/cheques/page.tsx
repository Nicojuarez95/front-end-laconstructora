"use client";

import { useState } from "react";
import { Repeat } from "lucide-react";
import CrudPage from "@/components/CrudPage";
import { Badge, Button, Field, Input, Modal, PageHeader, Select, Tabs, Textarea, toast } from "@/components/ui";
import { api } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { fecha, hoy, money } from "@/lib/format";

const COLOR: Record<string, string> = {
  "en cartera": "blue", depositado: "purple", cobrado: "green", rechazado: "red", endosado: "orange", entregado: "amber", anulado: "gray",
};

export default function Cheques() {
  const [tab, setTab] = useState<"recibidos" | "entregados">("recibidos");
  const [key, setKey] = useState(0);
  const obras = useApi<any[]>("/api/obras");
  const provs = useApi<any[]>("/api/proveedores");
  const venc = useApi<any[]>("/api/vencimientos?dias=30");
  const [endoso, setEndoso] = useState<any>(null);

  const obraOpts = obras.data.map((o) => ({ value: o.id, label: o.nombre }));
  const provOpts = provs.data.map((o) => ({ value: o.id, label: o.nombre }));
  const refrescar = () => {
    setKey((k) => k + 1);
    venc.reload();
  };

  return (
    <div>
      <PageHeader title="Cheques" subtitle="Recibidos de clientes (suman como ingreso) y entregados a proveedores (suman como gasto)." />
      {venc.data.length > 0 && (
        <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <b>{venc.data.length}</b> cheque(s) vencen en los próximos 30 días:{" "}
          {venc.data.slice(0, 5).map((c) => `#${c.numero} (${fecha(c.fecha)}, ${money(c.monto)})`).join(" · ")}
        </div>
      )}
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "recibidos", label: "Cheques recibidos" },
          { value: "entregados", label: "Cheques entregados" },
        ]}
      />
      {tab === "recibidos" ? (
        <CrudPage
          key={"r" + key}
          hideHeader
          title="Cheques recibidos"
          endpoint="/api/cheques-recibidos"
          singular="cheque recibido"
          searchKeys={["numero", "banco", "obra_nombre", "estado", "proveedor_nombre"]}
          onChange={refrescar}
          defaults={() => ({ estado: "en cartera", fecha_emision: hoy() })}
          rowActions={(r) =>
            r.estado === "en cartera" && (
              <Button variant="secondary" size="sm" onClick={() => setEndoso(r)} title="Endosar a un proveedor">
                <Repeat className="h-4 w-4" /> Endosar
              </Button>
            )
          }
          columns={[
            { key: "numero", label: "Número", className: "font-mono" },
            { key: "banco", label: "Banco" },
            { key: "monto", label: "Monto", render: (r) => <b>{money(r.monto)}</b> },
            { key: "fecha_cobro", label: "Cobro", render: (r) => fecha(r.fecha_cobro) },
            { key: "obra_nombre", label: "Obra" },
            { key: "estado", label: "Estado", render: (r) => <Badge color={COLOR[r.estado]}>{r.estado}{r.estado === "endosado" && r.proveedor_nombre ? ` → ${r.proveedor_nombre}` : ""}</Badge> },
          ]}
          fields={[
            { name: "numero", label: "Número", required: true },
            { name: "banco", label: "Banco", required: true },
            { name: "monto", label: "Monto", type: "number", required: true },
            { name: "fecha_emision", label: "Fecha de emisión", type: "date" },
            { name: "fecha_cobro", label: "Fecha de cobro", type: "date", required: true },
            {
              name: "estado",
              label: "Estado",
              type: "select",
              placeholder: undefined,
              options: ["en cartera", "depositado", "cobrado", "rechazado", "endosado"].map((e) => ({ value: e, label: e })),
            },
            { name: "obra_id", label: "Obra", type: "select", options: obraOpts, placeholder: "Sin obra" },
            { name: "descripcion", label: "Descripción", type: "textarea" },
          ]}
        />
      ) : (
        <CrudPage
          key={"e" + key}
          hideHeader
          title="Cheques entregados"
          endpoint="/api/cheques-entregados"
          singular="cheque entregado"
          searchKeys={["numero", "banco", "proveedor_nombre", "estado"]}
          onChange={refrescar}
          defaults={() => ({ estado: "entregado", fecha_emision: hoy() })}
          columns={[
            { key: "numero", label: "Número", className: "font-mono" },
            { key: "banco", label: "Banco" },
            { key: "monto", label: "Monto", render: (r) => <b>{money(r.monto)}</b> },
            { key: "fecha_vencimiento", label: "Vencimiento", render: (r) => fecha(r.fecha_vencimiento) },
            { key: "proveedor_nombre", label: "Proveedor" },
            {
              key: "estado",
              label: "Estado",
              render: (r) => (
                <span className="flex gap-1">
                  <Badge color={COLOR[r.estado]}>{r.estado}</Badge>
                  {r.cheque_recibido_id && <Badge color="orange">endoso</Badge>}
                </span>
              ),
            },
          ]}
          fields={[
            { name: "numero", label: "Número", required: true },
            { name: "banco", label: "Banco", required: true },
            { name: "monto", label: "Monto", type: "number", required: true },
            { name: "proveedor_id", label: "Proveedor", type: "select", options: provOpts, required: true },
            { name: "fecha_emision", label: "Fecha de emisión", type: "date" },
            { name: "fecha_vencimiento", label: "Fecha de vencimiento", type: "date", required: true },
            { name: "estado", label: "Estado", type: "select", placeholder: undefined, options: ["entregado", "cobrado", "anulado"].map((e) => ({ value: e, label: e })) },
            { name: "obra_id", label: "Obra", type: "select", options: obraOpts, placeholder: "Sin obra" },
            { name: "descripcion", label: "Descripción", type: "textarea" },
          ]}
        />
      )}

      {endoso && <EndosoModal cheque={endoso} provOpts={provOpts} onClose={() => setEndoso(null)} onDone={refrescar} />}
    </div>
  );
}

function EndosoModal({ cheque, provOpts, onClose, onDone }: any) {
  const [v, setV] = useState({ proveedor_id: "", fecha_vencimiento: cheque.fecha_cobro, descripcion: "" });
  const [loading, setLoading] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api(`/api/cheques-recibidos/${cheque.id}/endosar`, { method: "POST", body: v });
      toast("Cheque endosado. Se registró como cheque entregado.");
      onDone();
      onClose();
    } catch (err: any) {
      toast(err.message, "error");
    } finally {
      setLoading(false);
    }
  };
  return (
    <Modal open onClose={onClose} title={`Endosar cheque #${cheque.numero} (${money(cheque.monto)})`}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Proveedor *">
          <Select value={v.proveedor_id} onChange={(e) => setV({ ...v, proveedor_id: e.target.value })} options={provOpts} placeholder="Elegir..." required />
        </Field>
        <Field label="Fecha de vencimiento">
          <Input type="date" value={v.fecha_vencimiento} onChange={(e) => setV({ ...v, fecha_vencimiento: e.target.value })} />
        </Field>
        <Field label="Descripción">
          <Textarea value={v.descripcion} onChange={(e) => setV({ ...v, descripcion: e.target.value })} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button type="submit" loading={loading}>Endosar</Button>
        </div>
      </form>
    </Modal>
  );
}
