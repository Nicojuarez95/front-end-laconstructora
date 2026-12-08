"use client";

import CrudPage from "@/components/CrudPage";
import { Badge } from "@/components/ui";
import { num } from "@/lib/format";

export default function Materiales() {
  return (
    <CrudPage
      title="Materiales y herramientas"
      subtitle="Catálogo. El stock se carga con compras, remitos o ajustes."
      endpoint="/api/materiales"
      singular="material"
      searchKeys={["nombre", "codigo", "tipo", "descripcion"]}
      defaults={() => ({ tipo: "material", unidad: "unidad", stock_minimo: 0, activo: true })}
      columns={[
        { key: "codigo", label: "Código", className: "font-mono text-xs" },
        { key: "nombre", label: "Nombre", className: "font-medium" },
        { key: "tipo", label: "Tipo", render: (r) => <Badge color={r.tipo === "herramienta" ? "purple" : "blue"}>{r.tipo}</Badge> },
        {
          key: "stock_deposito",
          label: "En depósitos",
          render: (r) => (
            <span className={r.stock_minimo > 0 && r.stock_deposito < r.stock_minimo ? "font-semibold text-red-600" : ""}>
              {num(r.stock_deposito)} {r.unidad}
            </span>
          ),
        },
        { key: "stock_total", label: "Total (todas las ubic.)", render: (r) => `${num(r.stock_total)} ${r.unidad}` },
        { key: "stock_minimo", label: "Mínimo", render: (r) => (r.stock_minimo ? num(r.stock_minimo) : "—") },
        { key: "activo", label: "", render: (r) => (!r.activo ? <Badge>inactivo</Badge> : null) },
      ]}
      fields={[
        { name: "nombre", label: "Nombre", required: true, full: true },
        { name: "tipo", label: "Tipo", type: "select", placeholder: undefined, options: [{ value: "material", label: "Material" }, { value: "herramienta", label: "Herramienta" }] },
        { name: "unidad", label: "Unidad", placeholder: "unidad, bolsa, m², m³, kg, rollo..." },
        { name: "codigo", label: "Código interno" },
        { name: "stock_minimo", label: "Stock mínimo en depósito", type: "number", hint: "Avisa en el inicio cuando baja de este valor." },
        { name: "descripcion", label: "Descripción", type: "textarea" },
        { name: "activo", label: "Activo", type: "checkbox", show: (_v, editing) => !!editing },
      ]}
    />
  );
}
