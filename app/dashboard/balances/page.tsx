"use client";

import { useMemo, useState } from "react";
import { Badge, Card, ErrorBox, Field, Input, PageHeader, Select, Spinner, Stat, Table, Tabs, Td } from "@/components/ui";
import { useApi } from "@/lib/hooks";
import { fecha, money } from "@/lib/format";

type Periodo = "general" | "mensual" | "semestral" | "anual" | "rango";
const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
const pad = (n: number) => String(n).padStart(2, "0");
const finDeMes = (y: number, m: number) => new Date(y, m, 0).getDate();

const TIPO: Record<string, { label: string; color: string }> = {
  ingreso: { label: "Ingreso", color: "green" },
  cheque_recibido: { label: "Cheque recibido", color: "blue" },
  gasto: { label: "Gasto", color: "red" },
  cheque_entregado: { label: "Cheque entregado", color: "orange" },
};

export default function Balances() {
  const now = new Date();
  const [vista, setVista] = useState<"periodo" | "obras">("periodo");
  const [periodo, setPeriodo] = useState<Periodo>("mensual");
  const [anio, setAnio] = useState(now.getFullYear());
  const [mes, setMes] = useState(now.getMonth() + 1);
  const [semestre, setSemestre] = useState(now.getMonth() < 6 ? 1 : 2);
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [obraId, setObraId] = useState("");
  const obras = useApi<any[]>("/api/obras");
  const porObra = useApi<any[]>(vista === "obras" ? "/api/balances/por-obra" : null);

  const qs = useMemo(() => {
    let d = "", h = "";
    if (periodo === "mensual") { d = `${anio}-${pad(mes)}-01`; h = `${anio}-${pad(mes)}-${finDeMes(anio, mes)}`; }
    if (periodo === "semestral") { d = semestre === 1 ? `${anio}-01-01` : `${anio}-07-01`; h = semestre === 1 ? `${anio}-06-30` : `${anio}-12-31`; }
    if (periodo === "anual") { d = `${anio}-01-01`; h = `${anio}-12-31`; }
    if (periodo === "rango") { d = desde; h = hasta; }
    const p = new URLSearchParams();
    if (d) p.set("desde", d);
    if (h) p.set("hasta", h);
    if (obraId) p.set("obra_id", obraId);
    return p.toString();
  }, [periodo, anio, mes, semestre, desde, hasta, obraId]);

  const bal = useApi<any>(vista === "periodo" ? `/api/balances?${qs}` : null, null);
  const anios = Array.from({ length: 8 }, (_, i) => now.getFullYear() - i);

  return (
    <div>
      <PageHeader title="Balances" subtitle="Ingresos (incluye cheques recibidos) menos gastos (incluye cheques entregados)." />
      <Tabs value={vista} onChange={setVista} tabs={[{ value: "periodo", label: "Por período" }, { value: "obras", label: "Por obra" }]} />

      {vista === "obras" ? (
        <Card>
          {porObra.loading ? <Spinner /> : porObra.error ? <div className="p-4"><ErrorBox error={porObra.error} /></div> : (
            <Table head={["Obra", "Estado", "Ingresos", "Gastos", "Saldo"]}>
              {porObra.data.map((o) => (
                <tr key={o.id}>
                  <Td className="font-medium">{o.nombre}</Td>
                  <Td>{o.estado}</Td>
                  <Td>{money(o.ingresos)}</Td>
                  <Td>{money(o.gastos)}</Td>
                  <Td className={`font-semibold ${o.balance < 0 ? "text-red-600" : "text-emerald-600"}`}>{money(o.balance)}</Td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      ) : (
        <>
          <Card className="mb-4 p-4">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
              <Field label="Período">
                <Select
                  value={periodo}
                  onChange={(e) => setPeriodo(e.target.value as Periodo)}
                  options={[
                    { value: "general", label: "General (todo)" },
                    { value: "mensual", label: "Mensual" },
                    { value: "semestral", label: "Semestral" },
                    { value: "anual", label: "Anual" },
                    { value: "rango", label: "Entre fechas" },
                  ]}
                />
              </Field>
              {["mensual", "semestral", "anual"].includes(periodo) && (
                <Field label="Año">
                  <Select value={anio} onChange={(e) => setAnio(Number(e.target.value))} options={anios.map((a) => ({ value: a, label: String(a) }))} />
                </Field>
              )}
              {periodo === "mensual" && (
                <Field label="Mes">
                  <Select value={mes} onChange={(e) => setMes(Number(e.target.value))} options={MESES.map((m, i) => ({ value: i + 1, label: m }))} />
                </Field>
              )}
              {periodo === "semestral" && (
                <Field label="Semestre">
                  <Select value={semestre} onChange={(e) => setSemestre(Number(e.target.value))} options={[{ value: 1, label: "1º (ene-jun)" }, { value: 2, label: "2º (jul-dic)" }]} />
                </Field>
              )}
              {periodo === "rango" && (
                <>
                  <Field label="Desde"><Input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} /></Field>
                  <Field label="Hasta"><Input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} /></Field>
                </>
              )}
              <Field label="Obra">
                <Select value={obraId} onChange={(e) => setObraId(e.target.value)} options={obras.data.map((o) => ({ value: o.id, label: o.nombre }))} placeholder="Todas" />
              </Field>
            </div>
          </Card>

          {bal.loading ? <Spinner /> : bal.error ? <ErrorBox error={bal.error} onRetry={bal.reload} /> : bal.data && (
            <>
              <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                <Stat label="Ingresos" value={money(bal.data.ingresos.total)} tone="green"
                  hint={`Ingresos ${money(bal.data.ingresos.ingresos)} · Cheques ${money(bal.data.ingresos.cheques_recibidos)}`} />
                <Stat label="Gastos" value={money(bal.data.gastos.total)} tone="red"
                  hint={`Gastos ${money(bal.data.gastos.gastos)} · Cheques ${money(bal.data.gastos.cheques_entregados)}`} />
                <Stat label="Saldo" value={money(bal.data.balance)} tone={bal.data.balance < 0 ? "red" : "blue"} />
              </div>
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                <Detalle titulo="Detalle de ingresos" rows={bal.data.ingresos.detalles} />
                <Detalle titulo="Detalle de gastos" rows={bal.data.gastos.detalles} />
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

function Detalle({ titulo, rows }: { titulo: string; rows: any[] }) {
  return (
    <Card>
      <h3 className="border-b border-slate-100 px-4 py-3 font-semibold text-slate-700">{titulo} ({rows.length})</h3>
      {rows.length === 0 ? <p className="p-4 text-sm text-slate-400">Sin movimientos.</p> : (
        <Table head={["Fecha", "Tipo", "Descripción", "Obra / Proveedor", "Monto"]}>
          {rows.map((r) => (
            <tr key={r.tipo + r.id}>
              <Td className="whitespace-nowrap">{fecha(r.fecha)}</Td>
              <Td><Badge color={TIPO[r.tipo]?.color}>{TIPO[r.tipo]?.label}</Badge></Td>
              <Td>{r.descripcion}</Td>
              <Td>{[r.obra_nombre, r.proveedor_nombre].filter(Boolean).join(" · ") || "—"}</Td>
              <Td className="whitespace-nowrap font-medium">{money(r.monto)}</Td>
            </tr>
          ))}
        </Table>
      )}
    </Card>
  );
}
