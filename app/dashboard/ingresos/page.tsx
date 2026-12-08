"use client";

import CrudPage from "@/components/CrudPage";
import { Badge, Stat } from "@/components/ui";
import { useApi } from "@/lib/hooks";
import { fecha, hoy, money } from "@/lib/format";

export default function Ingresos() {
  const obras = useApi<any[]>("/api/obras");
  return (
    <CrudPage
      title="Ingresos"
      endpoint="/api/ingresos"
      singular="ingreso"
      searchKeys={["descripcion", "obra_nombre", "forma_pago", "cheque_numero"]}
      defaults={() => ({ fecha: hoy(), forma_pago: "transferencia" })}
      headerExtra={(rows) => (
        <div className="mb-4 max-w-xs">
          <Stat label="Total (filtrado)" value={money(rows.reduce((a, r) => a + r.monto, 0))} tone="green" />
        </div>
      )}
      columns={[
        { key: "fecha", label: "Fecha", render: (r) => fecha(r.fecha) },
        { key: "descripcion", label: "Descripción" },
        { key: "obra_nombre", label: "Obra" },
        { key: "forma_pago", label: "Forma de pago", render: (r) => <Badge color="blue">{r.forma_pago}{r.cheque_numero ? ` #${r.cheque_numero}` : ""}</Badge> },
        { key: "monto", label: "Monto", render: (r) => <span className="font-semibold text-emerald-600">{money(r.monto)}</span> },
      ]}
      fields={[
        { name: "monto", label: "Monto", type: "number", required: true },
        { name: "fecha", label: "Fecha", type: "date", required: true },
        { name: "obra_id", label: "Obra", type: "select", options: obras.data.map((o) => ({ value: o.id, label: o.nombre })), placeholder: "Sin obra" },
        {
          name: "forma_pago",
          label: "Forma de pago",
          type: "select",
          required: true,
          placeholder: undefined,
          options: [
            { value: "transferencia", label: "Transferencia" },
            { value: "efectivo", label: "Efectivo" },
            { value: "cheque", label: "Cheque" },
          ],
        },
        {
          name: "cheque_numero",
          label: "Nº de cheque",
          show: (v) => v.forma_pago === "cheque",
          hint: "Si el cheque también está cargado en Cheques, no se cuenta dos veces en el balance.",
        },
        { name: "descripcion", label: "Descripción", type: "textarea" },
      ]}
    />
  );
}
