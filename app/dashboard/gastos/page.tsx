"use client";

import CrudPage from "@/components/CrudPage";
import { Stat } from "@/components/ui";
import { useApi } from "@/lib/hooks";
import { fecha, hoy, money } from "@/lib/format";

export default function Gastos() {
  const obras = useApi<any[]>("/api/obras");
  const provs = useApi<any[]>("/api/proveedores");
  return (
    <CrudPage
      title="Gastos"
      endpoint="/api/gastos"
      singular="gasto"
      searchKeys={["descripcion", "obra_nombre", "proveedor_nombre"]}
      defaults={() => ({ fecha: hoy() })}
      headerExtra={(rows) => (
        <div className="mb-4 max-w-xs">
          <Stat label="Total (filtrado)" value={money(rows.reduce((a, r) => a + r.monto, 0))} tone="red" />
        </div>
      )}
      columns={[
        { key: "fecha", label: "Fecha", render: (r) => fecha(r.fecha) },
        { key: "descripcion", label: "Descripción" },
        { key: "obra_nombre", label: "Obra" },
        { key: "proveedor_nombre", label: "Proveedor" },
        { key: "monto", label: "Monto", render: (r) => <span className="font-semibold text-red-600">{money(r.monto)}</span> },
      ]}
      fields={[
        { name: "monto", label: "Monto", type: "number", required: true },
        { name: "fecha", label: "Fecha", type: "date", required: true },
        { name: "obra_id", label: "Obra", type: "select", options: obras.data.map((o) => ({ value: o.id, label: o.nombre })), placeholder: "Sin obra", hint: "Obra o proveedor: al menos uno." },
        { name: "proveedor_id", label: "Proveedor", type: "select", options: provs.data.map((o) => ({ value: o.id, label: o.nombre })), placeholder: "Sin proveedor" },
        { name: "descripcion", label: "Descripción", type: "textarea" },
      ]}
    />
  );
}
