"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

const ChequesPage = () => {
  const [chequesRecibidos, setChequesRecibidos] = useState([]);
  const [chequesEntregados, setChequesEntregados] = useState([]);
  const [obras, setObras] = useState([]);
  const [proveedores, setProveedores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [editingCheque, setEditingCheque] = useState(null);
  const [tipoCheque, setTipoCheque] = useState('recibido');
  const [isEndorsing, setIsEndorsing] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedCheque, setSelectedCheque] = useState(null);
  const router = useRouter();

  const [formValues, setFormValues] = useState({
    numero: '',
    banco: '',
    monto: '',
    fechaEmision: '',
    fechaVencimiento: '',
    fechaCobro: '',
    estado: '',
    proveedor: '',
    obra: '',
    descripcion: '',
    chequeRecibidoId: '',
  });

  const [filterEstado, setFilterEstado] = useState('');
  const [filterProveedor, setFilterProveedor] = useState('');
  const [filterObra, setFilterObra] = useState('');

  const getToken = () => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('token');
    }
    return null;
  };

  const fetchData = async () => {
    const token = getToken();
    if (!token) {
      router.push('/login');
      return;
    }

    try {
      const [recibidosRes, entregadosRes, obrasRes, proveedoresRes] = await Promise.all([
        fetch('http://localhost:8000/api/cheques', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('http://localhost:8000/api/chequesEntregados', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('http://localhost:8000/api/obras', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('http://localhost:8000/api/proveedores', { headers: { 'Authorization': `Bearer ${token}` } }),
      ]);

      if (!recibidosRes.ok || !entregadosRes.ok || !obrasRes.ok || !proveedoresRes.ok) {
        throw new Error('Error al obtener los datos.');
      }

      const [recibidosData, entregadosData, obrasData, proveedoresData] = await Promise.all([
        recibidosRes.json(),
        entregadosRes.json(),
        obrasRes.json(),
        proveedoresRes.json(),
      ]);

      setChequesRecibidos(recibidosData);
      setChequesEntregados(entregadosData);
      setObras(obrasData);
      setProveedores(proveedoresData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormValues({ ...formValues, [name]: value });
  };

  const handleTypeChange = (type) => {
    setTipoCheque(type);
    setEditingCheque(null);
    setIsEndorsing(false);
    setFormValues({
      numero: '', banco: '', monto: '', fechaEmision: '', fechaVencimiento: '', fechaCobro: '', estado: '', proveedor: '', obra: '', descripcion: '', chequeRecibidoId: '',
    });
    setFilterEstado('');
    setFilterProveedor('');
    setFilterObra('');
  };

  const handleEndorseChange = (e) => {
    const chequeId = e.target.value;
    const selectedCheque = chequesRecibidos.find(c => c._id === chequeId);
    setFormValues({
      ...formValues,
      chequeRecibidoId: chequeId,
      numero: selectedCheque.numero,
      banco: selectedCheque.banco,
      monto: selectedCheque.monto.toString(),
      fechaEmision: selectedCheque.fechaEmision.split('T')[0],
      fechaVencimiento: '',
      fechaCobro: '',
      estado: 'endosado',
      obra: selectedCheque.obra?._id || '',
      descripcion: selectedCheque.descripcion,
    });
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const token = getToken();

    try {
      if (isEndorsing) {
        const chequeId = formValues.chequeRecibidoId;
        const selectedCheque = chequesRecibidos.find(c => c._id === chequeId);

        await fetch(`http://localhost:8000/api/cheques/${chequeId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ estado: 'endosado', proveedor: formValues.proveedor }),
        });

        const entregadoPayload = {
          numero: selectedCheque.numero,
          banco: selectedCheque.banco,
          monto: selectedCheque.monto,
          fechaEmision: selectedCheque.fechaEmision,
          fechaVencimiento: formValues.fechaVencimiento,
          estado: 'entregado',
          proveedor: formValues.proveedor,
          descripcion: formValues.descripcion || 'Cheque endosado',
        };

        const response = await fetch('http://localhost:8000/api/chequesEntregados', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(entregadoPayload),
        });

        if (!response.ok) {
          const errData = await response.json();
          throw new Error(errData.message || 'Error al endosar el cheque.');
        }

      } else {
        const url = tipoCheque === 'recibido' ? 'http://localhost:8000/api/cheques' : 'http://localhost:8000/api/chequesEntregados';

        let payload = {
          numero: formValues.numero,
          banco: formValues.banco,
          monto: parseFloat(formValues.monto),
          fechaEmision: formValues.fechaEmision,
          descripcion: formValues.descripcion,
        };

        if (tipoCheque === 'recibido') {
          payload.fechaCobro = formValues.fechaCobro;
          payload.estado = formValues.estado || 'en cartera';
          if (formValues.proveedor) payload.proveedor = formValues.proveedor;
          if (formValues.obra) payload.obra = formValues.obra;
        } else {
          payload.fechaVencimiento = formValues.fechaVencimiento;
          payload.estado = formValues.estado || 'entregado';
          payload.proveedor = formValues.proveedor;
        }

        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const errData = await response.json();
          throw new Error(errData.message || `Error al crear el cheque ${tipoCheque}.`);
        }
      }

      await fetchData();
      setIsCreating(false);
      setIsEndorsing(false);
      setFormValues({
        numero: '', banco: '', monto: '', fechaEmision: '', fechaVencimiento: '', fechaCobro: '', estado: '', proveedor: '', obra: '', descripcion: '', chequeRecibidoId: '',
      });

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (cheque, type) => {
    setEditingCheque(cheque);
    setTipoCheque(type);
    setIsCreating(true);
    setIsEndorsing(false);
    setFormValues({
      numero: cheque.numero,
      banco: cheque.banco,
      monto: cheque.monto.toString(),
      fechaEmision: cheque.fechaEmision.split('T')[0],
      fechaVencimiento: cheque.fechaVencimiento ? cheque.fechaVencimiento.split('T')[0] : '',
      fechaCobro: cheque.fechaCobro ? cheque.fechaCobro.split('T')[0] : '',
      estado: cheque.estado,
      proveedor: cheque.proveedor?._id || '',
      obra: cheque.obra?._id || '',
      descripcion: cheque.descripcion,
      chequeRecibidoId: '',
    });
    setShowDetailsModal(false);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const token = getToken();

    const url = tipoCheque === 'recibido' ? `http://localhost:8000/api/cheques/${editingCheque._id}` : `http://localhost:8000/api/chequesEntregados/${editingCheque._id}`;

    let payload = {
      numero: formValues.numero,
      banco: formValues.banco,
      monto: parseFloat(formValues.monto),
      fechaEmision: formValues.fechaEmision,
      descripcion: formValues.descripcion,
    };

    if (tipoCheque === 'recibido') {
      payload.fechaCobro = formValues.fechaCobro;
      payload.estado = formValues.estado || 'en cartera';
      if (formValues.proveedor) payload.proveedor = formValues.proveedor;
      if (formValues.obra) payload.obra = formValues.obra;
    } else {
      payload.fechaVencimiento = formValues.fechaVencimiento;
      payload.estado = formValues.estado || 'entregado';
      payload.proveedor = formValues.proveedor;
    }

    try {
      const response = await fetch(url, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || `Error al actualizar el cheque ${tipoCheque}.`);
      }

      await fetchData();
      setIsCreating(false);
      setEditingCheque(null);
      setFormValues({
        numero: '', banco: '', monto: '', fechaEmision: '', fechaVencimiento: '', fechaCobro: '', estado: '', proveedor: '', obra: '', descripcion: '', chequeRecibidoId: '',
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = async (id, type) => {
    if (!window.confirm("¿Estás seguro de que quieres eliminar este cheque?")) {
      return;
    }
    setLoading(true);
    setError(null);
    const token = getToken();
    const url = type === 'recibido' ? `http://localhost:8000/api/cheques/${id}` : `http://localhost:8000/api/chequesEntregados/${id}`;

    try {
      const response = await fetch(url, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'Error al eliminar el cheque.');
      }

      await fetchData();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = (cheque, type) => {
    setSelectedCheque({ ...cheque, tipoCheque: type });
    setShowDetailsModal(true);
  };

  const handleCloseModal = () => {
    setShowDetailsModal(false);
    setSelectedCheque(null);
  };

  const clearFilters = () => {
    setFilterEstado('');
    setFilterProveedor('');
    setFilterObra('');
  };

  const filteredRecibidos = chequesRecibidos.filter(cheque => {
    return (
      (filterEstado ? cheque.estado === filterEstado : true) &&
      (filterProveedor ? cheque.proveedor?._id === filterProveedor : true) &&
      (filterObra ? cheque.obra?._id === filterObra : true)
    );
  });

  const filteredEntregados = chequesEntregados.filter(cheque => {
    return (
      (filterEstado ? cheque.estado === filterEstado : true) &&
      (filterProveedor ? cheque.proveedor?._id === filterProveedor : true)
    );
  });

  const renderForm = () => (
    <div className="bg-white p-6 rounded-xl shadow-lg">
      <h2 className="text-xl font-semibold mb-4">
        {editingCheque ? `Editar Cheque ${tipoCheque}` : `Crear Nuevo Cheque ${tipoCheque}`}
      </h2>
      <form onSubmit={editingCheque ? handleEditSubmit : handleCreateSubmit}>
        {tipoCheque === 'entregado' && !editingCheque && (
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2">Seleccionar Tipo</label>
            <div className="flex space-x-4">
              <button
                type="button"
                onClick={() => setIsEndorsing(false)}
                className={`px-4 py-2 rounded-lg font-bold transition ${!isEndorsing ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-700'}`}
              >
                Crear Nuevo
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsEndorsing(true);
                  setFormValues({
                    numero: '', banco: '', monto: '', fechaEmision: '', fechaVencimiento: '', fechaCobro: '', estado: '', proveedor: '', obra: '', descripcion: '', chequeRecibidoId: '',
                  });
                }}
                className={`px-4 py-2 rounded-lg font-bold transition ${isEndorsing ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-700'}`}
              >
                Endosar Recibido
              </button>
            </div>
          </div>
        )}

        {isEndorsing ? (
          <>
            <div className="mb-4">
              <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="chequeRecibidoId">Seleccionar Cheque Recibido</label>
              <select
                id="chequeRecibidoId"
                name="chequeRecibidoId"
                value={formValues.chequeRecibidoId}
                onChange={handleEndorseChange}
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                required
              >
                <option value="">Seleccione un cheque</option>
                {chequesRecibidos.filter(c => c.estado === 'en cartera').map((cheque) => (
                  <option key={cheque._id} value={cheque._id}>
                    {`N°: ${cheque.numero} - Banco: ${cheque.banco} - Monto: $${cheque.monto.toLocaleString('es-AR')}`}
                  </option>
                ))}
              </select>
            </div>
            {formValues.chequeRecibidoId && (
              <div className="mb-4">
                <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="fechaVencimiento">Fecha de Vencimiento</label>
                <input
                  type="date"
                  id="fechaVencimiento"
                  name="fechaVencimiento"
                  value={formValues.fechaVencimiento}
                  onChange={handleInputChange}
                  className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                  required
                />
              </div>
            )}
            <div className="mb-4">
              <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="proveedor">Proveedor a Endosar</label>
              <select
                id="proveedor"
                name="proveedor"
                value={formValues.proveedor}
                onChange={handleInputChange}
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                required
              >
                <option value="">Seleccione un proveedor</option>
                {proveedores.map((prov) => (
                  <option key={prov._id} value={prov._id}>{prov.nombre}</option>
                ))}
              </select>
            </div>
            <div className="mb-4">
              <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="descripcion">Descripción (Opcional)</label>
              <textarea
                id="descripcion"
                name="descripcion"
                value={formValues.descripcion}
                onChange={handleInputChange}
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              />
            </div>
          </>
        ) : (
          <>
            <div className="mb-4">
              <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="numero">Número</label>
              <input
                type="text"
                id="numero"
                name="numero"
                value={formValues.numero}
                onChange={handleInputChange}
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                required
              />
            </div>
            <div className="mb-4">
              <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="banco">Banco</label>
              <input
                type="text"
                id="banco"
                name="banco"
                value={formValues.banco}
                onChange={handleInputChange}
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                required
              />
            </div>
            <div className="mb-4">
              <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="monto">Monto</label>
              <input
                type="number"
                id="monto"
                name="monto"
                value={formValues.monto}
                onChange={handleInputChange}
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                required
              />
            </div>
            <div className="mb-4">
              <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="fechaEmision">Fecha de Emisión</label>
              <input
                type="date"
                id="fechaEmision"
                name="fechaEmision"
                value={formValues.fechaEmision}
                onChange={handleInputChange}
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                required
              />
            </div>
            
            {tipoCheque === 'recibido' && (
              <>
                <div className="mb-4">
                  <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="fechaCobro">Fecha de Cobro</label>
                  <input
                    type="date"
                    id="fechaCobro"
                    name="fechaCobro"
                    value={formValues.fechaCobro}
                    onChange={handleInputChange}
                    className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                    required
                  />
                </div>
                <div className="mb-4">
                  <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="estado">Estado</label>
                  <select
                    id="estado"
                    name="estado"
                    value={formValues.estado}
                    onChange={handleInputChange}
                    className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                  >
                    <option value="en cartera">En Cartera</option>
                    <option value="depositado">Depositado</option>
                    <option value="cobrado">Cobrado</option>
                    <option value="rechazado">Rechazado</option>
                    <option value="endosado">Endosado</option>
                  </select>
                </div>
                <div className="mb-4">
                  <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="proveedor">Proveedor (Opcional)</label>
                  <select
                    id="proveedor"
                    name="proveedor"
                    value={formValues.proveedor}
                    onChange={handleInputChange}
                    className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                  >
                    <option value="">Seleccione un proveedor</option>
                    {proveedores.map((prov) => (
                      <option key={prov._id} value={prov._id}>{prov.nombre}</option>
                    ))}
                  </select>
                </div>
              </>
            )}
            
            {tipoCheque === 'entregado' && (
              <>
                <div className="mb-4">
                  <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="fechaVencimiento">Fecha de Vencimiento</label>
                  <input
                    type="date"
                    id="fechaVencimiento"
                    name="fechaVencimiento"
                    value={formValues.fechaVencimiento}
                    onChange={handleInputChange}
                    className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                    required
                  />
                </div>
                <div className="mb-4">
                  <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="estado">Estado</label>
                  <select
                    id="estado"
                    name="estado"
                    value={formValues.estado}
                    onChange={handleInputChange}
                    className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                  >
                    <option value="entregado">Entregado</option>
                    <option value="cobrado">Cobrado</option>
                    <option value="anulado">Anulado</option>
                  </select>
                </div>
                <div className="mb-4">
                  <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="proveedor">Proveedor</label>
                  <select
                    id="proveedor"
                    name="proveedor"
                    value={formValues.proveedor}
                    onChange={handleInputChange}
                    className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                    required
                  >
                    <option value="">Seleccione un proveedor</option>
                    {proveedores.map((prov) => (
                      <option key={prov._id} value={prov._id}>{prov.nombre}</option>
                    ))}
                  </select>
                </div>
              </>
            )}

            {tipoCheque === 'recibido' && (
              <div className="mb-4">
                <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="obra">Obra (Opcional)</label>
                <select
                  id="obra"
                  name="obra"
                  value={formValues.obra}
                  onChange={handleInputChange}
                  className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                >
                  <option value="">Seleccione una obra</option>
                  {obras.map((obra) => (
                    <option key={obra._id} value={obra._id}>{obra.nombre}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="mb-4">
              <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="descripcion">Descripción</label>
              <textarea
                id="descripcion"
                name="descripcion"
                value={formValues.descripcion}
                onChange={handleInputChange}
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              />
            </div>
          </>
        )}
        
        <div className="flex items-center justify-between">
          <button
            type="submit"
            className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
            disabled={loading}
          >
            {loading ? 'Cargando...' : editingCheque ? 'Actualizar Cheque' : 'Crear Cheque'}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsCreating(false);
              setEditingCheque(null);
              setIsEndorsing(false);
              setFormValues({
                numero: '', banco: '', monto: '', fechaEmision: '', fechaVencimiento: '', fechaCobro: '', estado: '', proveedor: '', obra: '', descripcion: '', chequeRecibidoId: '',
              });
            }}
            className="bg-gray-500 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
          >
            Cancelar
          </button>
        </div>
        {error && <p className="text-red-500 text-sm font-medium mt-4">{error}</p>}
      </form>
    </div>
  );

  const renderList = () => (
    <>
      <div className="mb-6">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-3xl font-bold">Gestión de Cheques</h1>
          <button
            onClick={() => setIsCreating(true)}
            className="bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-lg shadow-md transition"
          >
            Crear Nuevo Cheque
          </button>
        </div>
        <div className="flex mb-4 space-x-4">
          <button
            onClick={() => handleTypeChange('recibido')}
            className={`px-4 py-2 rounded-lg font-bold transition ${tipoCheque === 'recibido' ? 'bg-blue-500 text-white shadow-md' : 'bg-gray-200 text-gray-700'}`}
          >
            Cheques Recibidos
          </button>
          <button
            onClick={() => handleTypeChange('entregado')}
            className={`px-4 py-2 rounded-lg font-bold transition ${tipoCheque === 'entregado' ? 'bg-blue-500 text-white shadow-md' : 'bg-gray-200 text-gray-700'}`}
          >
            Cheques Entregados
          </button>
        </div>
      </div>
      <div className="bg-white p-6 rounded-xl shadow-lg">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-500"></div>
            <p className="ml-4 text-gray-600">Cargando cheques...</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <div className="mb-4 p-4 rounded-xl border-2 border-gray-200">
              <h3 className="font-semibold mb-2">Filtros</h3>
              <div className="flex flex-wrap items-center space-x-4">
                <div className="flex-1 min-w-[150px] mb-2">
                  <label className="block text-gray-700 text-sm font-bold mb-1" htmlFor="filterEstado">Estado</label>
                  <select
                    id="filterEstado"
                    value={filterEstado}
                    onChange={(e) => setFilterEstado(e.target.value)}
                    className="shadow border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                  >
                    <option value="">Todos</option>
                    {tipoCheque === 'recibido' && (
                      <>
                        <option value="en cartera">En Cartera</option>
                        <option value="depositado">Depositado</option>
                        <option value="cobrado">Cobrado</option>
                        <option value="rechazado">Rechazado</option>
                        <option value="endosado">Endosado</option>
                      </>
                    )}
                    {tipoCheque === 'entregado' && (
                      <>
                        <option value="entregado">Entregado</option>
                        <option value="cobrado">Cobrado</option>
                        <option value="anulado">Anulado</option>
                      </>
                    )}
                  </select>
                </div>
                <div className="flex-1 min-w-[150px] mb-2">
                  <label className="block text-gray-700 text-sm font-bold mb-1" htmlFor="filterProveedor">Proveedor</label>
                  <select
                    id="filterProveedor"
                    value={filterProveedor}
                    onChange={(e) => setFilterProveedor(e.target.value)}
                    className="shadow border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                  >
                    <option value="">Todos</option>
                    {proveedores.map((prov) => (
                      <option key={prov._id} value={prov._id}>{prov.nombre}</option>
                    ))}
                  </select>
                </div>
                {tipoCheque === 'recibido' && (
                  <div className="flex-1 min-w-[150px] mb-2">
                    <label className="block text-gray-700 text-sm font-bold mb-1" htmlFor="filterObra">Obra</label>
                    <select
                      id="filterObra"
                      value={filterObra}
                      onChange={(e) => setFilterObra(e.target.value)}
                      className="shadow border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                    >
                      <option value="">Todas</option>
                      {obras.map((obra) => (
                        <option key={obra._id} value={obra._id}>{obra.nombre}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="self-end mb-2">
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="bg-gray-500 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded-lg focus:outline-none focus:shadow-outline"
                  >
                    Limpiar
                  </button>
                </div>
              </div>
            </div>

            {tipoCheque === 'recibido' ? (
              <table className="w-full table-auto divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Número</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Monto</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estado</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredRecibidos.length > 0 ? (
                    filteredRecibidos.map((cheque) => (
                      <tr key={cheque._id}>
                        <td className="px-6 py-4">{cheque.numero}</td>
                        <td className="px-6 py-4">${cheque.monto.toLocaleString('es-AR')}</td>
                        <td className="px-6 py-4">{cheque.estado}</td>
                        <td className="px-6 py-4 text-right text-sm font-medium">
                          <button
                            onClick={() => handleViewDetails(cheque, 'recibido')}
                            className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-1 px-3 rounded-lg transition"
                          >
                            Ver Detalles
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="4" className="px-6 py-4 text-center text-gray-500">No se encontraron cheques.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            ) : (
              <table className="w-full table-auto divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Número</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Monto</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estado</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredEntregados.length > 0 ? (
                    filteredEntregados.map((cheque) => (
                      <tr key={cheque._id}>
                        <td className="px-6 py-4">{cheque.numero}</td>
                        <td className="px-6 py-4">${cheque.monto.toLocaleString('es-AR')}</td>
                        <td className="px-6 py-4">{cheque.estado}</td>
                        <td className="px-6 py-4 text-right text-sm font-medium">
                          <button
                            onClick={() => handleViewDetails(cheque, 'entregado')}
                            className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-1 px-3 rounded-lg transition"
                          >
                            Ver Detalles
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="4" className="px-6 py-4 text-center text-gray-500">No se encontraron cheques.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </>
  );

  const renderDetailsModal = () => {
    if (!selectedCheque) return null;

    return (
      <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white p-6 rounded-xl shadow-lg w-full max-w-md relative max-h-full overflow-y-auto">
          <button
            onClick={handleCloseModal}
            className="absolute top-4 right-4 text-gray-500 hover:text-gray-800"
          >
            &times;
          </button>
          <h2 className="text-xl font-semibold mb-4 text-center">Detalles del Cheque</h2>
          <div className="space-y-4">
            <div>
              <p className="font-bold">Número:</p>
              <p>{selectedCheque.numero}</p>
            </div>
            <div>
              <p className="font-bold">Banco:</p>
              <p>{selectedCheque.banco}</p>
            </div>
            <div>
              <p className="font-bold">Monto:</p>
              <p>${selectedCheque.monto.toLocaleString('es-AR')}</p>
            </div>
            <div>
              <p className="font-bold">Fecha de Emisión:</p>
              <p>{new Date(selectedCheque.fechaEmision).toLocaleDateString()}</p>
            </div>
            {selectedCheque.tipoCheque === 'recibido' ? (
              <>
                <div>
                  <p className="font-bold">Fecha de Cobro:</p>
                  <p>{new Date(selectedCheque.fechaCobro).toLocaleDateString()}</p>
                </div>
                <div>
                  <p className="font-bold">Proveedor:</p>
                  <p>{selectedCheque.proveedor?.nombre || 'N/A'}</p>
                </div>
                <div>
                  <p className="font-bold">Obra:</p>
                  <p>{selectedCheque.obra?.nombre || 'N/A'}</p>
                </div>
              </>
            ) : (
              <div>
                <p className="font-bold">Fecha de Vencimiento:</p>
                <p>{new Date(selectedCheque.fechaVencimiento).toLocaleDateString()}</p>
              </div>
            )}
            <div>
              <p className="font-bold">Estado:</p>
              <p>{selectedCheque.estado}</p>
            </div>
            {selectedCheque.descripcion && (
              <div>
                <p className="font-bold">Descripción:</p>
                <p>{selectedCheque.descripcion}</p>
              </div>
            )}
          </div>
          <div className="flex justify-between mt-6">
            <button
              onClick={() => handleEditClick(selectedCheque, selectedCheque.tipoCheque)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded transition"
            >
              Editar
            </button>
            <button
              onClick={() => handleDeleteClick(selectedCheque._id, selectedCheque.tipoCheque)}
              className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded transition"
            >
              Eliminar
            </button>
          </div>
        </div>
      </div>
    );
  };

  if (error) {
    return <div className="p-6 text-center text-red-500">{error}</div>;
  }

  return (
    <div className="p-6">
      {isCreating ? renderForm() : renderList()}
      {showDetailsModal && renderDetailsModal()}
    </div>
  );
};

export default ChequesPage;
