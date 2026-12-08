"use client";

import CrudPage from "@/components/CrudPage";
import { Badge } from "@/components/ui";
import { ROL_LABEL } from "@/lib/auth";
import { fecha } from "@/lib/format";

const ROLES = [
  { value: "admin", label: "Admin general (ve todo)" },
  { value: "administracion", label: "Administración (contabilidad y saldos)" },
  { value: "deposito", label: "Depósito (stock, compras y remitos)" },
];

export default function Usuarios() {
  return (
    <CrudPage
      title="Usuarios"
      subtitle="Quién entra al sistema y qué ve cada uno."
      endpoint="/api/usuarios"
      singular="usuario"
      searchKeys={["nombre", "nombre_completo", "rol"]}
      defaults={() => ({ rol: "deposito", activo: true })}
      toPayload={(v, editing) => {
        const out = { ...v };
        if (editing && !out.password) delete out.password;
        return out;
      }}
      columns={[
        { key: "nombre", label: "Usuario", className: "font-mono" },
        { key: "nombre_completo", label: "Nombre" },
        { key: "rol", label: "Rol", render: (r) => <Badge color={r.rol === "admin" ? "purple" : r.rol === "administracion" ? "blue" : "amber"}>{ROL_LABEL[r.rol as keyof typeof ROL_LABEL]}</Badge> },
        { key: "activo", label: "Estado", render: (r) => <Badge color={r.activo ? "green" : "gray"}>{r.activo ? "activo" : "deshabilitado"}</Badge> },
        { key: "created_at", label: "Alta", render: (r) => fecha(r.created_at) },
      ]}
      fields={[
        { name: "nombre", label: "Usuario (para ingresar)", required: true },
        { name: "nombre_completo", label: "Nombre y apellido" },
        { name: "rol", label: "Rol", type: "select", required: true, options: ROLES, placeholder: undefined, full: true },
        {
          name: "password",
          label: "Contraseña",
          type: "password",
          show: () => true,
          hint: "Mínimo 6 caracteres. Al editar, dejala vacía para no cambiarla.",
        },
        { name: "activo", label: "Activo", type: "checkbox", show: (_v, editing) => !!editing },
      ]}
    />
  );
}
