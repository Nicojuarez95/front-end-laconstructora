// Espacio no separable: el "$" nunca queda solo en una línea en tablas angostas
export const money = (n: any) =>
  "$\u00A0" +
  (Number(n) || 0).toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const num = (n: any) => (Number(n) || 0).toLocaleString("es-AR", { maximumFractionDigits: 3 });

/** 'YYYY-MM-DD' -> 'DD/MM/YYYY' sin problemas de zona horaria */
export const fecha = (d: any) => {
  if (!d) return "—";
  const s = String(d).slice(0, 10);
  const [y, m, day] = s.split("-");
  return y && m && day ? `${day}/${m}/${y}` : s;
};

export const fechaHora = (d: any) =>
  d ? new Date(d).toLocaleString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";

export const hoy = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const ESTADO_REMITO: Record<string, { label: string; color: string }> = {
  pendiente: { label: "Pendiente", color: "amber" },
  recibido: { label: "Recibido", color: "green" },
  recibido_con_diferencias: { label: "Recibido c/ diferencias", color: "orange" },
  rechazado: { label: "Rechazado", color: "red" },
  anulado: { label: "Anulado", color: "gray" },
};

export const TIPO_UBIC: Record<string, string> = { deposito: "Depósito", obra: "Obra", proveedor: "Proveedor" };

export const TIPO_UBIC_PLURAL: Record<string, string> = { deposito: "Depósitos", obra: "Obras", proveedor: "Stock en proveedores" };
