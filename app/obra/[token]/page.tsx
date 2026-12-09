"use client";

import { use, useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Ban, Boxes, History, PackageCheck, RefreshCw, Send } from "lucide-react";
import { Badge, Button, Card, Empty, Field, Input, Select, Spinner, Table, Td, Textarea, toast } from "@/components/ui";
import { EstadoRemito, ItemLine, ItemsEditor, PrintButton, RecibirForm, RemitoView } from "@/components/remitos";
import { api } from "@/lib/api";
import { fechaHora, num } from "@/lib/format";

type Vista = "recibir" | "enviar" | "stock" | "historial";

export default function PortalObra({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const base = `/api/publico/obra/${encodeURIComponent(token)}`;
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [vista, setVista] = useState<Vista>("recibir");
  const [detalle, setDetalle] = useState<any>(null);
  const [nombre, setNombre] = useState("");

  const cargar = useCallback(async () => {
    try {
      const d = await api(base, { auth: false });
      setData(d);
      setError("");
      setNombre((n) => n || localStorage.getItem("encargado_nombre") || d.obra.encargado_nombre || "");
    } catch (e: any) {
      setError(e.message);
    }
  }, [base]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const guardarNombre = (n: string) => {
    setNombre(n);
    localStorage.setItem("encargado_nombre", n);
  };

  if (error)
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 p-6">
        <Card className="max-w-sm p-6 text-center">
          <p className="text-lg font-semibold text-slate-800">No se pudo abrir la obra</p>
          <p className="mt-2 text-sm text-slate-500">{error}</p>
        </Card>
      </div>
    );
  if (!data) return <Spinner />;

  const historial = [...data.recibidos, ...data.enviados].sort((a, b) => +new Date(b.fecha_envio) - +new Date(a.fecha_envio));

  const tabs: { v: Vista; label: string; icon: any; badge?: number }[] = [
    { v: "recibir", label: "Recibir", icon: PackageCheck, badge: data.pendientes.length },
    { v: "enviar", label: "Enviar", icon: Send },
    { v: "stock", label: "Stock", icon: Boxes },
    { v: "historial", label: "Historial", icon: History },
  ];

  return (
    <div className="min-h-screen bg-slate-100 pb-24">
      <header className="bg-slate-900 px-4 pb-5 pt-4 text-white no-print">
        <div className="mx-auto flex max-w-3xl items-center justify-between">
          <img src="/logo-transparente.png" alt="La Constructora" className="h-7" />
          <button onClick={cargar} className="rounded-lg p-2 text-slate-300 hover:bg-slate-800" aria-label="Actualizar">
            <RefreshCw className="h-5 w-5" />
          </button>
        </div>
        <div className="mx-auto mt-4 max-w-3xl">
          <p className="text-xs uppercase tracking-wider text-teal-300">Portal del encargado</p>
          <h1 className="text-2xl font-bold">{data.obra.nombre}</h1>
          {data.obra.direccion && <p className="text-sm text-slate-400">{data.obra.direccion}</p>}
          {data.obra.estado !== "activa" && <Badge color="gray">Obra finalizada</Badge>}
        </div>
      </header>

      <main className="mx-auto max-w-3xl p-4">
        {detalle ? (
          <Card className="p-4">
            <button className="mb-4 flex items-center gap-1 text-sm font-medium text-blue-600 no-print" onClick={() => setDetalle(null)}>
              <ArrowLeft className="h-4 w-4" /> Volver
            </button>
            <RemitoView r={detalle} />
            <div className="mt-4 flex justify-end"><PrintButton /></div>
          </Card>
        ) : (
          <>
            {vista === "recibir" && (
              <div className="space-y-4">
                <h2 className="text-lg font-semibold text-slate-700">Remitos que llegan a la obra</h2>
                {data.pendientes.length === 0 ? (
                  <Card><Empty text="No hay remitos pendientes de recibir." /></Card>
                ) : (
                  data.pendientes.map((r: any) => (
                    <Card key={r.id} className="p-4">
                      <div className="mb-3 flex items-start justify-between">
                        <div>
                          <p className="font-mono text-sm font-semibold">{r.numero}</p>
                          <p className="text-sm text-slate-600">Desde: <b>{r.origen_nombre}</b></p>
                          <p className="text-xs text-slate-400">{fechaHora(r.fecha_envio)} · {r.creado_por}</p>
                          {r.transportista && <p className="text-xs text-slate-500">Transporta: {r.transportista}</p>}
                          {r.observaciones && <p className="mt-1 text-xs text-slate-500">“{r.observaciones}”</p>}
                        </div>
                        <EstadoRemito estado={r.estado} />
                      </div>
                      <RecibirForm
                        remito={r}
                        defaultNombre={nombre}
                        onSubmit={async (body) => {
                          guardarNombre(body.recibido_por);
                          const res = await api(`${base}/remitos/${r.id}/recibir`, { method: "POST", body, auth: false });
                          toast(res.estado === "rechazado" ? "Remito rechazado." : "¡Recepción confirmada!");
                          cargar();
                        }}
                      />
                    </Card>
                  ))
                )}
              </div>
            )}

            {vista === "enviar" && (
              <EnviarADeposito
                data={data}
                base={base}
                nombre={nombre}
                onNombre={guardarNombre}
                onDone={(r) => {
                  cargar();
                  setDetalle(r);
                }}
              />
            )}

            {vista === "stock" && (
              <Card>
                <h2 className="border-b border-slate-100 p-4 font-semibold text-slate-700">Materiales y herramientas en la obra</h2>
                {data.stock.length === 0 ? <Empty text="La obra no tiene stock registrado." /> : (
                  <Table head={["Material", "Cantidad"]}>
                    {data.stock.map((s: any) => (
                      <tr key={s.material_id}>
                        <Td className="font-medium">
                          {s.nombre} {s.tipo === "herramienta" && <Badge color="purple">herramienta</Badge>}
                        </Td>
                        <Td className="whitespace-nowrap">{num(s.cantidad)} {s.unidad}</Td>
                      </tr>
                    ))}
                  </Table>
                )}
              </Card>
            )}

            {vista === "historial" && (
              <Card>
                <h2 className="border-b border-slate-100 p-4 font-semibold text-slate-700">Historial de remitos</h2>
                {historial.length === 0 ? <Empty /> : (
                  <ul className="divide-y divide-slate-100">
                    {historial.map((r: any) => {
                      const entra = r.destino_id === data.obra.id;
                      return (
                        <li key={r.id} className="flex items-center justify-between gap-3 p-4">
                          <button
                            className="flex-1 text-left"
                            onClick={async () => setDetalle(await api(`${base}/remitos/${r.id}`, { auth: false }))}
                          >
                            <p className="font-mono text-sm font-semibold">{r.numero} <Badge color={entra ? "green" : "orange"}>{entra ? "entrada" : "salida"}</Badge></p>
                            <p className="text-sm text-slate-600">{entra ? `Desde ${r.origen_nombre}` : `Hacia ${r.destino_nombre}`}</p>
                            <p className="text-xs text-slate-400">{fechaHora(r.fecha_envio)}</p>
                          </button>
                          <div className="flex flex-col items-end gap-2">
                            <EstadoRemito estado={r.estado} />
                            {!entra && r.estado === "pendiente" && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={async () => {
                                  if (!confirm("¿Anular este remito? Los materiales vuelven al stock de la obra.")) return;
                                  try {
                                    await api(`${base}/remitos/${r.id}/anular`, { method: "POST", auth: false });
                                    toast("Remito anulado.");
                                    cargar();
                                  } catch (e: any) {
                                    toast(e.message, "error");
                                  }
                                }}
                              >
                                <Ban className="h-4 w-4" /> Anular
                              </Button>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Card>
            )}
          </>
        )}
      </main>

      <nav className="fixed inset-x-0 bottom-0 border-t border-slate-200 bg-white no-print">
        <div className="mx-auto grid max-w-3xl grid-cols-4">
          {tabs.map((t) => (
            <button
              key={t.v}
              onClick={() => {
                setVista(t.v);
                setDetalle(null);
              }}
              className={`relative flex flex-col items-center gap-1 py-3 text-xs font-medium ${vista === t.v ? "text-teal-600" : "text-slate-500"}`}
            >
              <t.icon className="h-5 w-5" />
              {t.label}
              {!!t.badge && (
                <span className="absolute right-1/4 top-2 rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">{t.badge}</span>
              )}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

function EnviarADeposito({ data, base, nombre, onNombre, onDone }: any) {
  const [destino, setDestino] = useState(data.depositos.length === 1 ? String(data.depositos[0].id) : "");
  const [items, setItems] = useState<ItemLine[]>([{ material_id: "", cantidad: "" }]);
  const [transportista, setTransportista] = useState("");
  const [obs, setObs] = useState("");
  const [loading, setLoading] = useState(false);
  const mats = useMemo(
    () => data.stock.map((s: any) => ({ id: s.material_id, nombre: s.nombre, unidad: s.unidad, disponible: s.cantidad })),
    [data.stock]
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim()) return toast("Poné tu nombre para firmar el remito.", "error");
    setLoading(true);
    try {
      const r = await api(`${base}/remitos`, {
        method: "POST",
        auth: false,
        body: { destino_id: destino, items, transportista, observaciones: obs, firmado_por: nombre },
      });
      toast(`Remito ${r.numero} enviado al depósito.`);
      setItems([{ material_id: "", cantidad: "" }]);
      setObs("");
      onDone(r);
    } catch (err: any) {
      toast(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  if (data.obra.estado !== "activa") return <Card className="p-6 text-sm text-slate-500">La obra está finalizada.</Card>;

  return (
    <Card className="p-4">
      <h2 className="mb-1 text-lg font-semibold text-slate-700">Enviar al depósito</h2>
      <p className="mb-4 text-sm text-slate-500">Para devolver materiales o herramientas. El depósito lo controla cuando llega.</p>
      {data.stock.length === 0 ? (
        <Empty text="La obra no tiene stock para enviar." />
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Field label="Depósito de destino *">
            <Select value={destino} onChange={(e) => setDestino(e.target.value)} options={data.depositos.map((d: any) => ({ value: d.id, label: d.nombre }))} placeholder="Elegir..." required />
          </Field>
          <ItemsEditor items={items} onChange={setItems} materiales={mats} limitToAvailable />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Tu nombre (firma) *">
              <Input value={nombre} onChange={(e) => onNombre(e.target.value)} />
            </Field>
            <Field label="Transporta / chofer">
              <Input value={transportista} onChange={(e) => setTransportista(e.target.value)} />
            </Field>
          </div>
          <Field label="Observaciones">
            <Textarea rows={2} value={obs} onChange={(e) => setObs(e.target.value)} />
          </Field>
          <Button type="submit" loading={loading} className="w-full">
            <Send className="h-4 w-4" /> Enviar remito
          </Button>
        </form>
      )}
    </Card>
  );
}
