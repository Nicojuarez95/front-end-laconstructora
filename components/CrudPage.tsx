"use client";

import { ReactNode, useMemo, useState } from "react";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { Button, Card, Empty, ErrorBox, Field, Input, Modal, PageHeader, Select, Spinner, Table, Td, Textarea, toast } from "./ui";

export type FieldDef = {
  name: string;
  label: string;
  type?: "text" | "number" | "date" | "select" | "textarea" | "checkbox" | "password" | "email";
  options?: { value: any; label: string }[];
  required?: boolean;
  placeholder?: string;
  full?: boolean; // ocupa las 2 columnas
  show?: (values: any, editing: any) => boolean;
  hint?: string;
};

export type ColumnDef = {
  key: string;
  label: string;
  render?: (row: any) => ReactNode;
  className?: string;
};

type Props = {
  title: string;
  subtitle?: string;
  endpoint: string; // ej: /api/obras
  query?: string; // ej: ?estado=x
  singular: string; // "obra"
  femenino?: boolean; // "Nueva obra" en vez de "Nuevo ..."
  columns: ColumnDef[];
  fields: FieldDef[];
  defaults?: () => any;
  searchKeys?: string[];
  toForm?: (row: any) => any;
  toPayload?: (values: any, editing: any) => any;
  rowActions?: (row: any, reload: () => void) => ReactNode;
  headerExtra?: (rows: any[]) => ReactNode;
  filter?: (row: any) => boolean;
  canDelete?: boolean;
  hideHeader?: boolean;
  onChange?: () => void;
};

export default function CrudPage(p: Props) {
  const f = !!p.femenino;
  const txt = {
    nuevo: `${f ? "Nueva" : "Nuevo"} ${p.singular}`,
    creado: `${cap(p.singular)} ${f ? "creada" : "creado"}.`,
    actualizado: `${cap(p.singular)} ${f ? "actualizada" : "actualizado"}.`,
    eliminado: `${cap(p.singular)} ${f ? "eliminada" : "eliminado"}.`,
    confirmar: `¿Eliminar ${f ? "esta" : "este"} ${p.singular}? Esta acción no se puede deshacer.`,
  };
  const { data, loading, error, reload } = useApi<any[]>(p.endpoint + (p.query || ""));
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<any | null>(null);
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<any>({});
  const [saving, setSaving] = useState(false);

  const rows = useMemo(() => {
    let r = data || [];
    if (p.filter) r = r.filter(p.filter);
    const s = q.trim().toLowerCase();
    if (s && p.searchKeys) r = r.filter((x) => p.searchKeys!.some((k) => String(x[k] ?? "").toLowerCase().includes(s)));
    return r;
  }, [data, q, p.filter, p.searchKeys]);

  const openNew = () => {
    setEditing(null);
    setValues(p.defaults ? p.defaults() : {});
    setOpen(true);
  };
  const openEdit = (row: any) => {
    setEditing(row);
    const v: any = {};
    p.fields.forEach((f) => (v[f.name] = row[f.name] ?? (f.type === "checkbox" ? false : "")));
    setValues(p.toForm ? p.toForm({ ...v, ...row }) : v);
    setOpen(true);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const visibles = p.fields.filter((f) => !f.show || f.show(values, editing));
      const body: any = {};
      visibles.forEach((f) => (body[f.name] = values[f.name]));
      const payload = p.toPayload ? p.toPayload(body, editing) : body;
      if (editing) await api(`${p.endpoint}/${editing.id}`, { method: "PUT", body: payload });
      else await api(p.endpoint, { method: "POST", body: payload });
      toast(editing ? txt.actualizado : txt.creado);
      setOpen(false);
      reload();
      p.onChange?.();
    } catch (err: any) {
      toast(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (row: any) => {
    if (!confirm(txt.confirmar)) return;
    try {
      await api(`${p.endpoint}/${row.id}`, { method: "DELETE" });
      toast(txt.eliminado);
      reload();
      p.onChange?.();
    } catch (err: any) {
      toast(err.message, "error");
    }
  };

  const set = (name: string, v: any) => setValues((prev: any) => ({ ...prev, [name]: v }));

  return (
    <div>
      {!p.hideHeader && (
        <PageHeader
          title={p.title}
          subtitle={p.subtitle}
          actions={
            <Button onClick={openNew}>
              <Plus className="h-4 w-4" /> {txt.nuevo}
            </Button>
          }
        />
      )}
      {p.headerExtra && p.headerExtra(rows)}

      <Card>
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-4">
          {p.searchKeys && (
            <div className="relative w-full max-w-xs">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input placeholder="Buscar..." value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
            </div>
          )}
          <span className="text-xs text-slate-400">{rows.length} registro(s)</span>
          {p.hideHeader && (
            <Button className="ml-auto" size="sm" onClick={openNew}>
              <Plus className="h-4 w-4" /> {txt.nuevo}
            </Button>
          )}
        </div>
        {loading ? (
          <Spinner />
        ) : error ? (
          <div className="p-4">
            <ErrorBox error={error} onRetry={reload} />
          </div>
        ) : rows.length === 0 ? (
          <Empty />
        ) : (
          <Table head={[...p.columns.map((c) => c.label), ""]}>
            {rows.map((row) => (
              <tr key={row.id} className="hover:bg-slate-50">
                {p.columns.map((c) => (
                  <Td key={c.key} className={c.className}>
                    {c.render ? c.render(row) : row[c.key] ?? "—"}
                  </Td>
                ))}
                <Td className="whitespace-nowrap text-right">
                  <div className="flex justify-end gap-1">
                    {p.rowActions && p.rowActions(row, reload)}
                    <Button variant="ghost" size="sm" onClick={() => openEdit(row)} title="Editar">
                      <Pencil className="h-4 w-4" />
                    </Button>
                    {p.canDelete !== false && (
                      <Button variant="ghost" size="sm" onClick={() => remove(row)} title="Eliminar" className="hover:!text-red-600">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? `Editar ${p.singular}` : txt.nuevo}>
        <form onSubmit={save} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {p.fields
            .filter((f) => !f.show || f.show(values, editing))
            .map((f) => (
              <Field key={f.name} label={f.label + (f.required ? " *" : "")} hint={f.hint} className={f.full || f.type === "textarea" ? "sm:col-span-2" : ""}>
                {f.type === "select" ? (
                  <Select
                    value={values[f.name] ?? ""}
                    onChange={(e) => set(f.name, e.target.value)}
                    options={f.options || []}
                    placeholder={f.placeholder ?? "Seleccionar..."}
                    required={f.required}
                  />
                ) : f.type === "textarea" ? (
                  <Textarea value={values[f.name] ?? ""} onChange={(e) => set(f.name, e.target.value)} placeholder={f.placeholder} />
                ) : f.type === "checkbox" ? (
                  <input type="checkbox" className="h-5 w-5 rounded" checked={!!values[f.name]} onChange={(e) => set(f.name, e.target.checked)} />
                ) : (
                  <Input
                    type={f.type || "text"}
                    step={f.type === "number" ? "any" : undefined}
                    value={values[f.name] ?? ""}
                    onChange={(e) => set(f.name, e.target.value)}
                    placeholder={f.placeholder}
                    required={f.required}
                  />
                )}
              </Field>
            ))}
          <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving}>
              Guardar
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
