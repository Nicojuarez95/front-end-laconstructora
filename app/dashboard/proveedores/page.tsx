"use client";

import CrudPage from "@/components/CrudPage";

export default function Proveedores() {
  return (
    <CrudPage
      title="Proveedores"
      subtitle="Compartido entre Administración (gastos, cheques) y Depósito (compras)."
      endpoint="/api/proveedores"
      singular="proveedor"
      searchKeys={["nombre", "cuit", "localidad", "telefono"]}
      columns={[
        { key: "nombre", label: "Nombre", className: "font-medium" },
        { key: "cuit", label: "CUIT" },
        { key: "telefono", label: "Teléfono" },
        { key: "email", label: "Email" },
        { key: "localidad", label: "Localidad" },
      ]}
      fields={[
        { name: "nombre", label: "Nombre", required: true, full: true },
        { name: "cuit", label: "CUIT" },
        { name: "telefono", label: "Teléfono" },
        { name: "email", label: "Email", type: "email" },
        { name: "localidad", label: "Localidad" },
      ]}
    />
  );
}
