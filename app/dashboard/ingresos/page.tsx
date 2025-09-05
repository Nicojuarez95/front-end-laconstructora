"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

const IngresosPage = () => {
  const [ingresos, setIngresos] = useState([]);
  const [obras, setObras] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [editingIngreso, setEditingIngreso] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const router = useRouter();

  const [formValues, setFormValues] = useState({
    monto: '',
    fecha: '',
    descripcion: '',
    obra: '',
    formaDePago: 'transferencia',
    chequeId: ''
  });

  const getToken = () => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('token');
    }
    return null;
  };

  const fetchIngresos = async () => {
    const token = getToken();
    if (!token) {
      router.push('/login');
      return;
    }

    try {
      const response = await fetch('http://localhost:8000/api/ingresos', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Error al obtener los ingresos.');
      }

      const data = await response.json();
      setIngresos(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchObras = async () => {
    const token = getToken();
    if (!token) {
      router.push('/login');
      return;
    }

    try {
      const response = await fetch('http://localhost:8000/api/obras', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Error al obtener las obras.');
      }

      const data = await response.json();
      setObras(data);
    } catch (err) {
      console.error('Error fetching obras:', err);
    }
  };

  useEffect(() => {
    fetchIngresos();
    fetchObras();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormValues({ ...formValues, [name]: value });
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const token = getToken();

    try {
      // Corrección: Los nombres de los campos ahora coinciden con el backend
      const payload = {
        monto: parseFloat(formValues.monto),
        fecha: formValues.fecha,
        descripcion: formValues.descripcion,
        obra: formValues.obra,
        formaDePago: formValues.formaDePago,
      };

      if (formValues.formaDePago === 'cheque') {
        payload.chequeId = formValues.chequeId;
      }
      
      const response = await fetch('http://localhost:8000/api/ingresos', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'Error al crear el ingreso.');
      }

      await fetchIngresos();
      setIsCreating(false);
      setFormValues({ monto: '', fecha: '', descripcion: '', obra: '', formaDePago: 'transferencia', chequeId: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (ingreso) => {
    setEditingIngreso(ingreso);
    setFormValues({
      monto: ingreso.monto.toString(),
      fecha: ingreso.fecha.split('T')[0],
      descripcion: ingreso.descripcion,
      obra: ingreso.obra?._id || '',
      formaDePago: ingreso.formaDePago,
      chequeId: ingreso.cheque ? ingreso.cheque._id : ''
    });
    setIsCreating(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const token = getToken();

    try {
      // Corrección: Los nombres de los campos ahora coinciden con el backend
      const payload = {
        monto: parseFloat(formValues.monto),
        fecha: formValues.fecha,
        descripcion: formValues.descripcion,
        obra: formValues.obra,
        formaDePago: formValues.formaDePago,
      };

      if (formValues.formaDePago === 'cheque') {
        payload.chequeId = formValues.chequeId;
      }

      const response = await fetch(`http://localhost:8000/api/ingresos/${editingIngreso._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'Error al actualizar el ingreso.');
      }

      await fetchIngresos();
      setIsCreating(false);
      setEditingIngreso(null);
      setFormValues({ monto: '', fecha: '', descripcion: '', obra: '', formaDePago: 'transferencia', chequeId: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = async (id) => {
    if (!window.confirm("¿Estás seguro de que quieres eliminar este ingreso?")) {
      return;
    }
    setLoading(true);
    setError(null);
    const token = getToken();

    try {
      const response = await fetch(`http://localhost:8000/api/ingresos/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'Error al eliminar el ingreso.');
      }

      await fetchIngresos();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const filteredIngresos = ingresos.filter(ingreso =>
    ingreso.obra?.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ingreso.descripcion?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ingreso.formaDePago?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const renderForm = () => (
    <div className="bg-white p-6 rounded-xl shadow-lg">
      <h2 className="text-xl font-semibold mb-4">
        {editingIngreso ? 'Editar Ingreso' : 'Crear Nuevo Ingreso'}
      </h2>
      <form onSubmit={editingIngreso ? handleEditSubmit : handleCreateSubmit}>
        <div className="mb-4">
          <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="monto">
            Monto
          </label>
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
          <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="fecha">
            Fecha
          </label>
          <input
            type="date"
            id="fecha"
            name="fecha"
            value={formValues.fecha}
            onChange={handleInputChange}
            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
            required
          />
        </div>
        <div className="mb-4">
          <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="descripcion">
            Descripción
          </label>
          <textarea
            id="descripcion"
            name="descripcion"
            value={formValues.descripcion}
            onChange={handleInputChange}
            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
          />
        </div>
        <div className="mb-4">
          <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="obra">
            Obra
          </label>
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
        <div className="mb-4">
          <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="formaDePago">
            Forma de Pago
          </label>
          <select
            id="formaDePago"
            name="formaDePago"
            value={formValues.formaDePago}
            onChange={handleInputChange}
            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
          >
            <option value="transferencia">Transferencia</option>
            <option value="cheque">Cheque</option>
            <option value="efectivo">Efectivo</option>
          </select>
        </div>
        {formValues.formaDePago === 'cheque' && (
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="chequeId">
              ID del Cheque
            </label>
            <input
              type="text"
              id="chequeId"
              name="chequeId"
              value={formValues.chequeId}
              onChange={handleInputChange}
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
            />
          </div>
        )}
        <div className="flex items-center justify-between">
          <button
            type="submit"
            className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
            disabled={loading}
          >
            {loading ? 'Cargando...' : editingIngreso ? 'Actualizar Ingreso' : 'Crear Ingreso'}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsCreating(false);
              setEditingIngreso(null);
              setFormValues({ monto: '', fecha: '', descripcion: '', obra: '', formaDePago: 'transferencia', chequeId: '' });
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
          <h1 className="text-3xl font-bold">Gestión de Ingresos</h1>
          <button
            onClick={() => setIsCreating(true)}
            className="bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-lg shadow-md transition"
          >
            Crear Nuevo Ingreso
          </button>
        </div>
        <div>
          <input
            type="text"
            placeholder="Buscar por obra o descripción..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
          />
        </div>
      </div>
      <div className="bg-white p-6 rounded-xl shadow-lg overflow-x-auto">
        {filteredIngresos.length === 0 ? (
          <p className="text-gray-500 text-center">No hay ingresos que coincidan con la búsqueda.</p>
        ) : (
          <div className="min-w-full">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Monto
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Fecha
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-64">
                    Descripción
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Obra
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Forma de Pago
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredIngresos.map((ingreso) => (
                  <tr key={ingreso._id}>
                    <td className="px-6 py-4 whitespace-nowrap">${ingreso.monto.toLocaleString('es-AR')}</td>
                    <td className="px-6 py-4 whitespace-nowrap">{new Date(ingreso.fecha).toLocaleDateString()}</td>
                    <td className="px-6 py-4 w-64 break-words">{ingreso.descripcion}</td>
                    <td className="px-6 py-4 whitespace-nowrap">{ingreso.obra?.nombre || 'N/A'}</td>
                    <td className="px-6 py-4 whitespace-nowrap">{ingreso.formaDePago}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => handleEditClick(ingreso)}
                        className="text-indigo-600 hover:text-indigo-900 mr-4 transition"
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => handleDeleteClick(ingreso._id)}
                        className="text-red-600 hover:text-red-900 transition"
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );

  if (loading && !ingresos.length) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500"></div>
        <p className="ml-4 text-gray-600">Cargando ingresos...</p>
      </div>
    );
  }

  if (error) {
    return <div className="text-center text-red-500">{error}</div>;
  }

  return (
    <div className="p-6">
      {isCreating ? renderForm() : renderList()}
    </div>
  );
};

export default IngresosPage;