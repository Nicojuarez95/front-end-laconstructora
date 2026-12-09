"use client";

import CrudPage from "@/components/CrudPage";
import { Badge } from "@/components/ui";
import { useApi } from "@/lib/hooks";
import { fecha, hoy, money } from "@/lib/format";

const ESTADOS = ["En progreso", "Pausada", "Finalizada"];

export default function Obras() {
  const bal = useApi<any[]>("/api/balances/por-obra");
  const saldo = new Map(bal.data.map((b) => [b.id, b.balance]));
  return (
    <CrudPage
      title="Obras"
      subtitle="Obras para la parte contable (ingresos, gastos y balances)."
      endpoint="/api/obras"
      singular="obra"
      femenino
      searchKeys={["nombre", "ubicacion", "cuit"]}
      onChange={bal.reload}
      defaults={() => ({ estado: "En progreso", fecha_inicio: hoy() })}
      columns={[
        { key: "nombre", label: "Nombre", className: "font-medium" },
        { key: "ubicacion", label: "Ubicación" },
        { key: "cuit", label: "CUIT cliente" },
        { key: "fecha_inicio", label: "Inicio", render: (r) => fecha(r.fecha_inicio) },
        { key: "estado", label: "Estado", render: (r) => <Badge color={r.estado === "En progreso" ? "blue" : r.estado === "Finalizada" ? "green" : "amber"}>{r.estado}</Badge> },
        {
          key: "saldo",
          label: "Saldo",
          render: (r) => {
            const s = saldo.get(r.id) ?? 0;
            return <span className={`font-semibold ${s < 0 ? "text-red-600" : "text-emerald-600"}`}>{money(s)}</span>;
          },
        },
      ]}
      fields={[
        { name: "nombre", label: "Nombre", required: true, full: true },
        { name: "ubicacion", label: "Ubicación" },
        { name: "cuit", label: "CUIT del cliente" },
        { name: "fecha_inicio", label: "Fecha de inicio", type: "date" },
        { name: "estado", label: "Estado", type: "select", options: ESTADOS.map((e) => ({ value: e, label: e })), placeholder: undefined },
        { name: "descripcion", label: "Descripción", type: "textarea" },
      ]}
    />
  );
}
