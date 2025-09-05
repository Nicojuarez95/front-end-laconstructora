"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

const ObrasPage = () => {
  const [obras, setObras] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [editingObra, setEditingObra] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const router = useRouter();

  // Estados del formulario
  const [formValues, setFormValues] = useState({
    nombre: '',
    ubicacion: '',
    cuit: '',
    descripcion: '',
    estado: 'En progreso'
  });

  const getToken = () => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('token');
    }
    return null;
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
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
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
      const response = await fetch('http://localhost:8000/api/obras', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formValues),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'Error al crear la obra.');
      }

      await fetchObras(); // Refresca la lista
      setIsCreating(false);
      setFormValues({ nombre: '', ubicacion: '', cuit: '', descripcion: '', estado: 'En progreso' });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (obra) => {
    setEditingObra(obra);
    setFormValues({
      nombre: obra.nombre,
      ubicacion: obra.ubicacion,
      cuit: obra.cuit,
      descripcion: obra.descripcion,
      estado: obra.estado
    });
    setIsCreating(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const token = getToken();

    try {
      const response = await fetch(`http://localhost:8000/api/obras/${editingObra._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formValues),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'Error al actualizar la obra.');
      }

      await fetchObras(); // Refresca la lista
      setIsCreating(false);
      setEditingObra(null);
      setFormValues({ nombre: '', ubicacion: '', cuit: '', descripcion: '', estado: 'En progreso' });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = async (id) => {
    if (!window.confirm("¿Estás seguro de que quieres eliminar esta obra?")) {
      return;
    }
    setLoading(true);
    setError(null);
    const token = getToken();

    try {
      const response = await fetch(`http://localhost:8000/api/obras/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'Error al eliminar la obra.');
      }

      await fetchObras(); // Refresca la lista
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const filteredObras = obras.filter(obra =>
    obra.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    obra.ubicacion.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const renderForm = () => (
    <div className="bg-white p-6 rounded-xl shadow-lg">
      <h2 className="text-xl font-semibold mb-4">
        {editingObra ? 'Editar Obra' : 'Crear Nueva Obra'}
      </h2>
      <form onSubmit={editingObra ? handleEditSubmit : handleCreateSubmit}>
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
          <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="ubicacion">
            Ubicación
          </label>
          <input
            type="text"
            id="ubicacion"
            name="ubicacion"
            value={formValues.ubicacion}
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
        {editingObra && (
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="estado">
              Estado
            </label>
            <select
              id="estado"
              name="estado"
              value={formValues.estado}
              onChange={handleInputChange}
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
            >
              <option value="En progreso">En progreso</option>
              <option value="Finalizado">Finalizado</option>
            </select>
          </div>
        )}
        <div className="flex items-center justify-between">
          <button
            type="submit"
            className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
            disabled={loading}
          >
            {loading ? 'Cargando...' : editingObra ? 'Actualizar Obra' : 'Crear Obra'}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsCreating(false);
              setEditingObra(null);
              setFormValues({ nombre: '', ubicacion: '', cuit: '', descripcion: '', estado: 'En progreso' });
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
          <h1 className="text-3xl font-bold">Gestión de Obras</h1>
          <button
            onClick={() => setIsCreating(true)}
            className="bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-lg shadow-md transition"
          >
            Crear Nueva Obra
          </button>
        </div>
        <div>
          <input
            type="text"
            placeholder="Buscar por nombre o ubicación..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
          />
        </div>
      </div>
      <div className="bg-white p-6 rounded-xl shadow-lg overflow-x-auto">
        {filteredObras.length === 0 ? (
          <p className="text-gray-500 text-center">No hay obras que coincidan con la búsqueda.</p>
        ) : (
          <div className="min-w-full">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Nombre
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ubicación
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    CUIT
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-64">
                    Descripción
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Estado
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredObras.map((obra) => (
                  <tr key={obra._id}>
                    <td className="px-6 py-4 whitespace-nowrap">{obra.nombre}</td>
                    <td className="px-6 py-4 whitespace-nowrap">{obra.ubicacion}</td>
                    <td className="px-6 py-4 whitespace-nowrap">{obra.cuit}</td>
                    <td className="px-6 py-4 w-64 break-words">
                      {obra.descripcion}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        obra.estado === 'En progreso' ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'
                      }`}>
                        {obra.estado}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => handleEditClick(obra)}
                        className="text-indigo-600 hover:text-indigo-900 mr-4 transition"
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => handleDeleteClick(obra._id)}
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

  if (loading && !obras.length) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500"></div>
        <p className="ml-4 text-gray-600">Cargando obras...</p>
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

export default ObrasPage;