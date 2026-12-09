"use client";

import { useState } from "react";
import { Boxes, Copy, MessageCircle, RefreshCw } from "lucide-react";
import CrudPage from "@/components/CrudPage";
import { Badge, Button, Card, Empty, Modal, PageHeader, Spinner, Table, Tabs, Td, toast } from "@/components/ui";
import { api } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { num } from "@/lib/format";

const linkObra = (token: string) => `${window.location.origin}/obra/${token}`;

export default function Ubicaciones() {
  const [tab, setTab] = useState<"obra" | "deposito" | "proveedor">("obra");
  const [verStock, setVerStock] = useState<any>(null);

  const copiar = async (r: any) => {
    await navigator.clipboard.writeText(linkObra(r.token));
    toast("Link copiado. Compartilo con el encargado.");
  };
  const whatsapp = (r: any) => {
    const tel = String(r.encargado_telefono || "").replace(/\D/g, "");
    const txt = `Hola${r.encargado_nombre ? " " + r.encargado_nombre : ""}! Este es el link de la obra "${r.nombre}" para recibir y enviar remitos de La Constructora:\n${linkObra(r.token)}`;
    window.open(`https://wa.me/${tel}?text=${encodeURIComponent(txt)}`, "_blank");
  };
  const regenerar = async (r: any, reload: () => void) => {
    if (!confirm("Se generará un link nuevo y el anterior dejará de funcionar. ¿Continuar?")) return;
    try {
      await api(`/api/ubicaciones/${r.id}/regenerar-link`, { method: "POST" });
      toast("Link regenerado. Compartí el nuevo con el encargado.");
      reload();
    } catch (e: any) {
      toast(e.message, "error");
    }
  };

  const stockBtn = (r: any) => (
    <Button variant="secondary" size="sm" onClick={() => setVerStock(r)} title="Ver stock">
      <Boxes className="h-4 w-4" /> Stock
    </Button>
  );

  return (
    <div>
      <PageHeader
        title="Depósitos y obras"
        subtitle="Lugares donde hay materiales. Las obras de acá son de inventario (no son las obras contables)."
      />
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "obra", label: "Obras" },
          { value: "deposito", label: "Depósitos" },
          { value: "proveedor", label: "Stock en proveedores" },
        ]}
      />

      {tab === "obra" && (
        <CrudPage
          key="obra"
          hideHeader
          title="Obras"
          endpoint="/api/ubicaciones"
          query="?tipo=obra"
          singular="obra"
          femenino
          searchKeys={["nombre", "direccion", "encargado_nombre"]}
          defaults={() => ({ tipo: "obra", estado: "activa" })}
          toPayload={(v) => ({ ...v, tipo: "obra" })}
          rowActions={(r, reload) => (
            <>
              {stockBtn(r)}
              <Button variant="secondary" size="sm" onClick={() => copiar(r)} title="Copiar link del encargado">
                <Copy className="h-4 w-4" /> Link
              </Button>
              <Button variant="secondary" size="sm" onClick={() => whatsapp(r)} title="Enviar link por WhatsApp" className="!text-emerald-700">
                <MessageCircle className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => regenerar(r, reload)} title="Regenerar link (anula el anterior)">
                <RefreshCw className="h-4 w-4" />
              </Button>
            </>
          )}
          columns={[
            { key: "nombre", label: "Obra", className: "font-medium" },
            { key: "direccion", label: "Dirección" },
            { key: "encargado_nombre", label: "Encargado", render: (r) => [r.encargado_nombre, r.encargado_telefono].filter(Boolean).join(" · ") || "—" },
            { key: "items_en_stock", label: "Ítems en obra" },
            {
              key: "remitos_por_recibir",
              label: "Por recibir",
              render: (r) => (r.remitos_por_recibir ? <Badge color="amber">{r.remitos_por_recibir} remito(s)</Badge> : "—"),
            },
            { key: "estado", label: "Estado", render: (r) => <Badge color={r.estado === "activa" ? "green" : "gray"}>{r.estado}</Badge> },
          ]}
          fields={[
            { name: "nombre", label: "Nombre de la obra", required: true, full: true },
            { name: "direccion", label: "Dirección", full: true },
            { name: "encargado_nombre", label: "Encargado" },
            { name: "encargado_telefono", label: "Teléfono del encargado", placeholder: "Ej: 5492921000000", hint: "Con código de país, para mandarle el link por WhatsApp." },
            { name: "estado", label: "Estado", type: "select", placeholder: undefined, options: [{ value: "activa", label: "Activa" }, { value: "finalizada", label: "Finalizada" }] },
            { name: "descripcion", label: "Notas", type: "textarea" },
          ]}
        />
      )}

      {tab === "deposito" && (
        <CrudPage
          key="deposito"
          hideHeader
          title="Depósitos"
          endpoint="/api/ubicaciones"
          query="?tipo=deposito"
          singular="depósito"
          searchKeys={["nombre", "direccion"]}
          defaults={() => ({ tipo: "deposito", estado: "activa" })}
          toPayload={(v) => ({ ...v, tipo: "deposito" })}
          rowActions={(r) => stockBtn(r)}
          columns={[
            { key: "nombre", label: "Depósito", className: "font-medium" },
            { key: "direccion", label: "Dirección" },
            { key: "encargado_nombre", label: "Responsable" },
            { key: "items_en_stock", label: "Ítems en stock" },
            {
              key: "remitos_por_recibir",
              label: "Por aprobar",
              render: (r) => (r.remitos_por_recibir ? <Badge color="amber">{r.remitos_por_recibir} remito(s)</Badge> : "—"),
            },
          ]}
          fields={[
            { name: "nombre", label: "Nombre", required: true, full: true },
            { name: "direccion", label: "Dirección", full: true },
            { name: "encargado_nombre", label: "Responsable" },
            { name: "encargado_telefono", label: "Teléfono" },
            { name: "descripcion", label: "Notas", type: "textarea" },
          ]}
        />
      )}

      {tab === "proveedor" && <StockProveedores onVer={setVerStock} />}

      {verStock && <StockModal ubic={verStock} onClose={() => setVerStock(null)} />}
    </div>
  );
}

function StockProveedores({ onVer }: { onVer: (u: any) => void }) {
  const { data, loading } = useApi<any[]>("/api/ubicaciones?tipo=proveedor");
  if (loading) return <Spinner />;
  return (
    <Card>
      <p className="border-b border-slate-100 p-4 text-sm text-slate-500">
        Materiales comprados que todavía están en el proveedor. Para traerlos, hacé un remito con origen en el proveedor.
      </p>
      {data.length === 0 ? (
        <Empty text="Todavía no hay compras cargadas." />
      ) : (
        <Table head={["Proveedor", "Ítems con stock", ""]}>
          {data.map((u) => (
            <tr key={u.id}>
              <Td className="font-medium">{u.nombre}</Td>
              <Td>{u.items_en_stock}</Td>
              <Td className="text-right">
                <Button variant="secondary" size="sm" onClick={() => onVer(u)}>
                  <Boxes className="h-4 w-4" /> Ver stock
                </Button>
              </Td>
            </tr>
          ))}
        </Table>
      )}
    </Card>
  );
}

function StockModal({ ubic, onClose }: { ubic: any; onClose: () => void }) {
  const { data, loading } = useApi<any>(`/api/ubicaciones/${ubic.id}`, null);
  return (
    <Modal open onClose={onClose} title={`Stock en ${ubic.nombre}`}>
      {loading || !data ? (
        <Spinner />
      ) : data.stock.length === 0 ? (
        <Empty text="Sin stock." />
      ) : (
        <Table head={["Material", "Tipo", "Cantidad"]}>
          {data.stock.map((s: any) => (
            <tr key={s.material_id}>
              <Td className="font-medium">{s.nombre}</Td>
              <Td><Badge color={s.tipo === "herramienta" ? "purple" : "blue"}>{s.tipo}</Badge></Td>
              <Td>{num(s.cantidad)} {s.unidad}</Td>
            </tr>
          ))}
        </Table>
      )}
    </Modal>
  );
}
