"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

const GastosPage = () => {
  const [gastos, setGastos] = useState([]);
  const [obras, setObras] = useState([]);
  const [proveedores, setProveedores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [editingGasto, setEditingGasto] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [tipoGasto, setTipoGasto] = useState('obra'); // 'obra' or 'proveedor'
  const router = useRouter();

  const [formValues, setFormValues] = useState({
    monto: '',
    fecha: '',
    descripcion: '',
    obra: '',
    proveedor: '',
  });

  const getToken = () => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('token');
    }
    return null;
  };

  const fetchGastos = async () => {
    const token = getToken();
    if (!token) {
      router.push('/login');
      return;
    }

    try {
      const response = await fetch('http://localhost:8000/api/gastos', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Error al obtener los gastos.');
      }

      const data = await response.json();
      setGastos(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchObras = async () => {
    const token = getToken();
    if (!token) return;

    try {
      const response = await fetch('http://localhost:8000/api/obras', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!response.ok) throw new Error('Error al obtener las obras.');
      const data = await response.json();
      setObras(data);
    } catch (err) {
      console.error('Error fetching obras:', err);
    }
  };

  const fetchProveedores = async () => {
    const token = getToken();
    if (!token) return;

    try {
      const response = await fetch('http://localhost:8000/api/proveedores', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!response.ok) throw new Error('Error al obtener los proveedores.');
      const data = await response.json();
      setProveedores(data);
    } catch (err) {
      console.error('Error fetching proveedores:', err);
    }
  };

  useEffect(() => {
    fetchGastos();
    fetchObras();
    fetchProveedores();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormValues({ ...formValues, [name]: value });
  };

  const handleTypeChange = (type) => {
    setTipoGasto(type);
    setFormValues({ ...formValues, obra: '', proveedor: '' });
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const token = getToken();

    // Lógica de validación
    let payload = {
        monto: parseFloat(formValues.monto),
        fecha: formValues.fecha,
        descripcion: formValues.descripcion,
    };

    if (tipoGasto === 'obra') {
      if (!formValues.obra) {
        setError('Debe seleccionar una obra para este tipo de gasto.');
        setLoading(false);
        return;
      }
      payload.obra = formValues.obra;
    } else if (tipoGasto === 'proveedor') {
      if (!formValues.proveedor || !formValues.obra) {
        setError('Debe seleccionar un proveedor y una obra para este tipo de gasto.');
        setLoading(false);
        return;
      }
      payload.proveedor = formValues.proveedor;
      payload.obra = formValues.obra;
    }

    try {
      const response = await fetch('http://localhost:8000/api/gastos', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'Error al crear el gasto.');
      }

      await fetchGastos();
      setIsCreating(false);
      setFormValues({ monto: '', fecha: '', descripcion: '', obra: '', proveedor: '' });
      setTipoGasto('obra');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (gasto) => {
    setEditingGasto(gasto);
    setTipoGasto(gasto.proveedor ? 'proveedor' : 'obra');
    setFormValues({
      monto: gasto.monto.toString(),
      fecha: gasto.fecha.split('T')[0],
      descripcion: gasto.descripcion,
      obra: gasto.obra?._id || '',
      proveedor: gasto.proveedor?._id || '',
    });
    setIsCreating(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const token = getToken();

    let payload = {
        monto: parseFloat(formValues.monto),
        fecha: formValues.fecha,
        descripcion: formValues.descripcion,
    };
    
    if (tipoGasto === 'obra') {
        if (!formValues.obra) {
            setError('Debe seleccionar una obra para este tipo de gasto.');
            setLoading(false);
            return;
        }
        payload.obra = formValues.obra;
        payload.proveedor = undefined; // Aseguramos que el proveedor se limpia
    } else if (tipoGasto === 'proveedor') {
        if (!formValues.proveedor || !formValues.obra) {
            setError('Debe seleccionar un proveedor y una obra para este tipo de gasto.');
            setLoading(false);
            return;
        }
        payload.proveedor = formValues.proveedor;
        payload.obra = formValues.obra;
    }


    try {
      const response = await fetch(`http://localhost:8000/api/gastos/${editingGasto._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'Error al actualizar el gasto.');
      }

      await fetchGastos();
      setIsCreating(false);
      setEditingGasto(null);
      setFormValues({ monto: '', fecha: '', descripcion: '', obra: '', proveedor: '' });
      setTipoGasto('obra');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = async (id) => {
    if (!window.confirm("¿Estás seguro de que quieres eliminar este gasto?")) {
      return;
    }
    setLoading(true);
    setError(null);
    const token = getToken();

    try {
      const response = await fetch(`http://localhost:8000/api/gastos/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'Error al eliminar el gasto.');
      }

      await fetchGastos();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const filteredGastos = gastos.filter(gasto =>
    gasto.obra?.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    gasto.proveedor?.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    gasto.descripcion?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const renderForm = () => (
    <div className="bg-white p-6 rounded-xl shadow-lg">
      <h2 className="text-xl font-semibold mb-4">
        {editingGasto ? 'Editar Gasto' : 'Crear Nuevo Gasto'}
      </h2>
      <div className="flex mb-4 space-x-4">
        <button
          type="button"
          onClick={() => handleTypeChange('obra')}
          className={`px-4 py-2 rounded-lg font-bold transition ${tipoGasto === 'obra' ? 'bg-blue-500 text-white shadow-md' : 'bg-gray-200 text-gray-700'}`}
        >
          Gasto de Obra
        </button>
        <button
          type="button"
          onClick={() => handleTypeChange('proveedor')}
          className={`px-4 py-2 rounded-lg font-bold transition ${tipoGasto === 'proveedor' ? 'bg-blue-500 text-white shadow-md' : 'bg-gray-200 text-gray-700'}`}
        >
          Gasto de Proveedor
        </button>
      </div>
      <form onSubmit={editingGasto ? handleEditSubmit : handleCreateSubmit}>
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
        
        {tipoGasto === 'obra' && (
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
              required
            >
              <option value="">Seleccione una obra</option>
              {obras.map((obra) => (
                <option key={obra._id} value={obra._id}>{obra.nombre}</option>
              ))}
            </select>
          </div>
        )}

        {tipoGasto === 'proveedor' && (
          <>
            <div className="mb-4">
              <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="proveedor">
                Proveedor
              </label>
              <select
                id="proveedor"
                name="proveedor"
                value={formValues.proveedor}
                onChange={handleInputChange}
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                required
              >
                <option value="">Seleccione un proveedor</option>
                {proveedores.map((proveedor) => (
                  <option key={proveedor._id} value={proveedor._id}>{proveedor.nombre}</option>
                ))}
              </select>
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
                required
              >
                <option value="">Seleccione una obra</option>
                {obras.map((obra) => (
                  <option key={obra._id} value={obra._id}>{obra.nombre}</option>
                ))}
              </select>
            </div>
          </>
        )}

        <div className="flex items-center justify-between">
          <button
            type="submit"
            className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
            disabled={loading}
          >
            {loading ? 'Cargando...' : editingGasto ? 'Actualizar Gasto' : 'Crear Gasto'}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsCreating(false);
              setEditingGasto(null);
              setFormValues({ monto: '', fecha: '', descripcion: '', obra: '', proveedor: '' });
              setTipoGasto('obra');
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
          <h1 className="text-3xl font-bold">Gestión de Gastos</h1>
          <button
            onClick={() => setIsCreating(true)}
            className="bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-lg shadow-md transition"
          >
            Crear Nuevo Gasto
          </button>
        </div>
        <div>
          <input
            type="text"
            placeholder="Buscar por obra, proveedor o descripción..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
          />
        </div>
      </div>
      <div className="bg-white p-6 rounded-xl shadow-lg overflow-x-auto">
        {filteredGastos.length === 0 ? (
          <p className="text-gray-500 text-center">No hay gastos que coincidan con la búsqueda.</p>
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
                    Proveedor
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredGastos.map((gasto) => (
                  <tr key={gasto._id}>
                    <td className="px-6 py-4 whitespace-nowrap">${gasto.monto.toLocaleString('es-AR')}</td>
                    <td className="px-6 py-4 whitespace-nowrap">{new Date(gasto.fecha).toLocaleDateString()}</td>
                    <td className="px-6 py-4 w-64 break-words">{gasto.descripcion}</td>
                    <td className="px-6 py-4 whitespace-nowrap">{gasto.obra?.nombre || 'N/A'}</td>
                    <td className="px-6 py-4 whitespace-nowrap">{gasto.proveedor?.nombre || 'N/A'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => handleEditClick(gasto)}
                        className="text-indigo-600 hover:text-indigo-900 mr-4 transition"
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => handleDeleteClick(gasto._id)}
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

  if (loading && !gastos.length) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500"></div>
        <p className="ml-4 text-gray-600">Cargando gastos...</p>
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

export default GastosPage;