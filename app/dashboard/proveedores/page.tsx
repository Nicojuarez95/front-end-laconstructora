"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

const ProveedoresPage = () => {
  const [proveedores, setProveedores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [editingProveedor, setEditingProveedor] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const router = useRouter();

  // Estados del formulario
  const [formValues, setFormValues] = useState({
    nombre: '',
    cuit: '',
    telefono: '',
    localidad: '',
  });

  const getToken = () => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('token');
    }
    return null;
  };

  const fetchProveedores = async () => {
    const token = getToken();
    if (!token) {
      router.push('/login');
      return;
    }

    try {
      const response = await fetch('http://localhost:8000/api/proveedores', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Error al obtener los proveedores.');
      }

      const data = await response.json();
      setProveedores(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProveedores();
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
      const response = await fetch('http://localhost:8000/api/proveedores', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formValues),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'Error al crear el proveedor.');
      }

      await fetchProveedores();
      setIsCreating(false);
      setFormValues({ nombre: '', cuit: '', telefono: '', localidad: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (proveedor) => {
    setEditingProveedor(proveedor);
    setFormValues({
      nombre: proveedor.nombre,
      cuit: proveedor.cuit,
      telefono: proveedor.telefono,
      localidad: proveedor.localidad,
    });
    setIsCreating(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const token = getToken();

    try {
      const response = await fetch(`http://localhost:8000/api/proveedores/${editingProveedor._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formValues),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'Error al actualizar el proveedor.');
      }

      await fetchProveedores();
      setIsCreating(false);
      setEditingProveedor(null);
      setFormValues({ nombre: '', cuit: '', telefono: '', localidad: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = async (id) => {
    if (!window.confirm("¿Estás seguro de que quieres eliminar este proveedor?")) {
      return;
    }
    setLoading(true);
    setError(null);
    const token = getToken();

    try {
      const response = await fetch(`http://localhost:8000/api/proveedores/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'Error al eliminar el proveedor.');
      }

      await fetchProveedores();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const filteredProveedores = proveedores.filter(proveedor =>
    proveedor.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    proveedor.localidad.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const renderForm = () => (
    <div className="bg-white p-6 rounded-xl shadow-lg">
      <h2 className="text-xl font-semibold mb-4">
        {editingProveedor ? 'Editar Proveedor' : 'Crear Nuevo Proveedor'}
      </h2>
      <form onSubmit={editingProveedor ? handleEditSubmit : handleCreateSubmit}>
        <div className="mb-4">
          <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="nombre">
            Nombre
          </label>
          <input
            type="text"
            id="nombre"
            name="nombre"
            value={formValues.nombre}
            onChange={handleInputChange}
            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
            required
          />
        </div>
        <div className="mb-4">
          <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="cuit">
            CUIT
          </label>
          <input
            type="text"
            id="cuit"
            name="cuit"
            value={formValues.cuit}
            onChange={handleInputChange}
            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
            required
          />
        </div>
        <div className="mb-4">
          <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="telefono">
            Teléfono
          </label>
          <input
            type="tel"
            id="telefono"
            name="telefono"
            value={formValues.telefono}
            onChange={handleInputChange}
            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
          />
        </div>
        <div className="mb-4">
          <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="localidad">
            Localidad
          </label>
          <input
            type="text"
            id="localidad"
            name="localidad"
            value={formValues.localidad}
            onChange={handleInputChange}
            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
          />
        </div>
        <div className="flex items-center justify-between">
          <button
            type="submit"
            className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
            disabled={loading}
          >
            {loading ? 'Cargando...' : editingProveedor ? 'Actualizar Proveedor' : 'Crear Proveedor'}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsCreating(false);
              setEditingProveedor(null);
              setFormValues({ nombre: '', cuit: '', telefono: '', localidad: '' });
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
          <h1 className="text-3xl font-bold">Gestión de Proveedores</h1>
          <button
            onClick={() => setIsCreating(true)}
            className="bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-lg shadow-md transition"
          >
            Crear Nuevo Proveedor
          </button>
        </div>
        <div>
          <input
            type="text"
            placeholder="Buscar por nombre o localidad..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
          />
        </div>
      </div>
      <div className="bg-white p-6 rounded-xl shadow-lg overflow-x-auto">
        {filteredProveedores.length === 0 ? (
          <p className="text-gray-500 text-center">No hay proveedores que coincidan con la búsqueda.</p>
        ) : (
          <div className="min-w-full">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Nombre
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    CUIT
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Teléfono
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Localidad
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredProveedores.map((proveedor) => (
                  <tr key={proveedor._id}>
                    <td className="px-6 py-4 whitespace-nowrap">{proveedor.nombre}</td>
                    <td className="px-6 py-4 whitespace-nowrap">{proveedor.cuit}</td>
                    <td className="px-6 py-4 whitespace-nowrap">{proveedor.telefono}</td>
                    <td className="px-6 py-4 whitespace-nowrap">{proveedor.localidad}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => handleEditClick(proveedor)}
                        className="text-indigo-600 hover:text-indigo-900 mr-4 transition"
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => handleDeleteClick(proveedor._id)}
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

  if (loading && !proveedores.length) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500"></div>
        <p className="ml-4 text-gray-600">Cargando proveedores...</p>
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

export default ProveedoresPage;