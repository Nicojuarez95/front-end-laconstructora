"use client";

import { useState, useEffect, useCallback } from 'react';

// URL base de tu servidor de backend
const BACKEND_URL = 'http://localhost:8000';

// Helper function to format numbers with thousands separator and 2 decimal places
const formatNumber = (num) => {
  if (typeof num !== 'number' || isNaN(num)) {
    return '0,00';
  }
  return num.toLocaleString('es-ES', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

// Function to get token from localStorage
const getToken = () => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('token');
  }
  return null;
};

const BalancesPage = () => {
  const [balanceData, setBalanceData] = useState(null);
  const [obras, setObras] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [balanceType, setBalanceType] = useState('general');
  const [selectedObraId, setSelectedObraId] = useState('');
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
  const [selectedMonth, setSelectedMonth] = useState((new Date().getMonth() + 1).toString());
  const [selectedSemester, setSelectedSemester] = useState('1');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [details, setDetails] = useState([]);

  // Logic to fetch obras
  const fetchObras = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setError('No se encontró un token de autenticación. Por favor, inicie sesión.');
      return;
    }
    try {
      const res = await fetch(`${BACKEND_URL}/api/obras`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) {
        throw new Error('Error al obtener la lista de obras.');
      }
      const data = await res.json();
      setObras(data);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  // Logic to fetch balance data
  const fetchBalanceData = useCallback(async () => {
    setLoading(true);
    setError(null);
    setBalanceData(null); // Clear previous data

    const token = getToken();
    if (!token) {
      setError('No se encontró un token de autenticación. Por favor, inicie sesión.');
      setLoading(false);
      return;
    }

    let url = '';
    let hasError = false;

    switch (balanceType) {
      case 'general':
        url = `${BACKEND_URL}/api/balances/general`;
        break;
      case 'por-obra':
        if (!selectedObraId) {
          setError('Debe seleccionar una obra.');
          hasError = true;
        }
        url = `${BACKEND_URL}/api/balances/por-obra/${selectedObraId}`;
        break;
      case 'mensual':
        if (!selectedYear || !selectedMonth) {
          setError('Debe seleccionar un año y un mes.');
          hasError = true;
        }
        url = `${BACKEND_URL}/api/balances/mensual?year=${selectedYear}&month=${selectedMonth}`;
        break;
      case 'semestral':
        if (!selectedYear || !selectedSemester) {
          setError('Debe seleccionar un año y un semestre.');
          hasError = true;
        }
        url = `${BACKEND_URL}/api/balances/semestral?year=${selectedYear}&semester=${selectedSemester}`;
        break;
      case 'anual':
        if (!selectedYear) {
          setError('Debe seleccionar un año.');
          hasError = true;
        }
        url = `${BACKEND_URL}/api/balances/anual?year=${selectedYear}`;
        break;
      default:
        setError('Vista de balance no válida.');
        hasError = true;
    }

    if (hasError) {
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) {
        throw new Error(`Error al cargar los datos del balance. Estado: ${res.status}`);
      }
      const data = await res.json();
      setBalanceData(data);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Error desconocido al calcular el balance.');
    } finally {
      setLoading(false);
    }
  }, [balanceType, selectedObraId, selectedYear, selectedMonth, selectedSemester]);

  useEffect(() => {
    fetchObras();
  }, [fetchObras]);

  useEffect(() => {
    if (balanceType !== 'por-obra' || selectedObraId) {
      fetchBalanceData();
    }
  }, [fetchBalanceData, balanceType, selectedObraId]);
  
  // Function to open the modal and show details
  const handleViewDetails = (detailsData) => {
    setDetails(detailsData);
    setIsModalOpen(true);
  };
  
  // Function to format the date
  const formatDate = (item) => {
    // Look for a date property, checking for common names like 'fecha', 'fechaVencimiento', 'fechaEmision', etc.
    const dateString = item.fecha || item.fechaVencimiento || item.fechaEmision || item.fechaCobro || '';
    
    if (!dateString) return 'Fecha inválida';
    
    // Check if the date string is in the format 'dd/mm/yyyy' (common for cheques)
    const parts = dateString.split('/');
    if (parts.length === 3) {
      const day = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10);
      const year = parseInt(parts[2], 10);
      const date = new Date(year, month - 1, day);
      if (!isNaN(date.getTime())) {
        return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
      }
    }

    // Try to parse with new Date for other formats (e.g., ISO)
    const date = new Date(dateString);
    if (!isNaN(date.getTime())) {
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();
      return `${day}/${month}/${year}`;
    }

    return 'Fecha inválida';
  };

  const totalIngresos = balanceData?.ingresos?.total || balanceData?.totalIngresos || 0;
  const totalGastos = balanceData?.gastos?.total || balanceData?.totalGastos || 0;
  const balance = totalIngresos - totalGastos;

  const Card = ({ children, className }) => (
    <div className={`p-6 border rounded-lg shadow-sm ${className}`}>
      {children}
    </div>
  );
  
  const CardHeader = ({ children }) => (
    <div className="flex justify-between items-center mb-4">
      {children}
    </div>
  );

  const CardTitle = ({ children, className }) => (
    <h3 className={`text-lg font-semibold ${className}`}>{children}</h3>
  );
  
  const CardContent = ({ children }) => (
    <div>{children}</div>
  );

  const Button = ({ children, onClick, variant }) => (
    <button
      className={`px-4 py-2 rounded-md transition-colors duration-200 ${
        variant === 'link' ? 'text-blue-500 hover:underline' : 'bg-blue-500 text-white hover:bg-blue-600'
      }`}
      onClick={onClick}
    >
      {children}
    </button>
  );

  const Select = ({ value, onValueChange, children }) => (
    <select value={value} onChange={(e) => onValueChange(e.target.value)} className="w-full p-2 border rounded-md">
      {children}
    </select>
  );

  const SelectTrigger = ({ children }) => (
    <div className="flex items-center justify-between p-2 border rounded-md cursor-pointer">
      {children}
    </div>
  );

  const SelectValue = ({ placeholder }) => (
    <span>{placeholder}</span>
  );

  const SelectContent = ({ children }) => (
    <div>{children}</div>
  );

  const SelectItem = ({ value, children }) => (
    <option value={value}>{children}</option>
  );

  const Label = ({ children, htmlFor }) => (
    <label htmlFor={htmlFor} className="block text-sm font-medium text-gray-700 mb-1">{children}</label>
  );

  const Input = ({ id, type, value, onChange, placeholder }) => (
    <input
      id={id}
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      className="w-full p-2 border rounded-md"
    />
  );
  
  const Progress = () => (
    <div className="w-1/2 h-2 bg-gray-200 rounded-full overflow-hidden">
      <div className="h-full bg-blue-500 animate-pulse"></div>
    </div>
  );

  const Dialog = ({ open, onOpenChange, children }) => {
    if (!open) return null;
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-lg p-6 max-w-4xl w-full relative">
          <button className="absolute top-2 right-2 text-gray-500 hover:text-gray-700" onClick={() => onOpenChange(false)}>
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          {children}
        </div>
      </div>
    );
  };
  
  const DialogContent = ({ children }) => <div>{children}</div>;
  const DialogHeader = ({ children }) => <div>{children}</div>;
  const DialogTitle = ({ children }) => <h2 className="text-xl font-bold mb-2">{children}</h2>;
  const DialogDescription = ({ children }) => <p className="text-gray-600 mb-4">{children}</p>;
  
  return (
    <div className="container mx-auto p-4 md:p-8 font-sans bg-gray-50 min-h-screen">
      <h1 className="text-3xl font-bold mb-6 text-center text-gray-800">Balances</h1>
      
      {/* Filtros de la vista */}
      <div className="flex flex-col md:flex-row space-y-4 md:space-y-0 md:space-x-4 mb-6 p-4 bg-white rounded-lg shadow-md">
        <div className="flex-1">
          <Label htmlFor="balance-type">Tipo de Balance</Label>
          <Select value={balanceType} onValueChange={setBalanceType}>
            <SelectTrigger>
              <SelectValue placeholder="Seleccionar tipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="general">General</SelectItem>
              <SelectItem value="por-obra">Por Obra</SelectItem>
              <SelectItem value="mensual">Mensual</SelectItem>
              <SelectItem value="semestral">Semestral</SelectItem>
              <SelectItem value="anual">Anual</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {balanceType === 'por-obra' && (
          <div className="flex-1">
            <Label htmlFor="obra-id">Seleccionar Obra</Label>
            <Select value={selectedObraId} onValueChange={setSelectedObraId}>
              <SelectTrigger>
                <SelectValue placeholder="Seleccione una obra" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Seleccione una obra</SelectItem>
                {obras.map((obra) => (
                  <SelectItem key={obra._id} value={obra._id}>{obra.nombre}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        {(balanceType === 'mensual' || balanceType === 'semestral' || balanceType === 'anual') && (
          <div className="flex-1">
            <Label htmlFor="year">Año</Label>
            <Input
              id="year"
              type="number"
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              placeholder="Ingresar año"
            />
          </div>
        )}
        {balanceType === 'mensual' && (
          <div className="flex-1">
            <Label htmlFor="month">Mes</Label>
            <Input
              id="month"
              type="number"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              placeholder="Ingresar mes"
            />
          </div>
        )}
        {balanceType === 'semestral' && (
          <div className="flex-1">
            <Label htmlFor="semester">Semestre</Label>
            <Select value={selectedSemester} onValueChange={setSelectedSemester}>
              <SelectTrigger>
                <SelectValue placeholder="Seleccionar semestre" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">1</SelectItem>
                <SelectItem value="2">2</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-8">
          <Progress />
          <p className="mt-2 text-gray-600">Calculando balance...</p>
        </div>
      ) : error ? (
        <div className="text-center text-red-500 font-medium py-8">
          Error: {error}
        </div>
      ) : balanceData ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card className="bg-green-100 border-green-400">
            <CardHeader>
              <CardTitle className="text-green-700">Total Ingresos</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold text-green-800">${formatNumber(totalIngresos)}</p>
              {balanceData.ingresos && (
                <div className="mt-2 text-sm text-gray-600">
                  <p>Ingresos Tradicionales: ${formatNumber(balanceData.ingresos.ingresosTradicionales)}</p>
                  <p>Cheques Recibidos: ${formatNumber(balanceData.ingresos.chequesRecibidos)}</p>
                  <Button variant="link" onClick={() => handleViewDetails(balanceData.ingresos.detalles)}>Ver Detalles</Button>
                </div>
              )}
            </CardContent>
          </Card>
          
          <Card className="bg-red-100 border-red-400">
            <CardHeader>
              <CardTitle className="text-red-700">Total Gastos</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold text-red-800">${formatNumber(totalGastos)}</p>
              {balanceData.gastos && (
                <div className="mt-2 text-sm text-gray-600">
                  <p>Gastos Tradicionales: ${formatNumber(balanceData.gastos.gastosTradicionales)}</p>
                  <p>Cheques Emitidos: ${formatNumber(balanceData.gastos.chequesEmitidos)}</p>
                  <Button variant="link" onClick={() => handleViewDetails(balanceData.gastos.detalles)}>Ver Detalles</Button>
                </div>
              )}
            </CardContent>
          </Card>
          
          <Card className={`${balance >= 0 ? 'bg-blue-100 border-blue-400' : 'bg-orange-100 border-orange-400'}`}>
            <CardHeader>
              <CardTitle className={`${balance >= 0 ? 'text-blue-700' : 'text-orange-700'}`}>Balance</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">${formatNumber(balance)}</p>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="text-center text-gray-500 py-8">
          <p>Selecciona una vista y sus filtros para ver los resultados del balance.</p>
        </div>
      )}
      
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-4xl p-6">
          <DialogHeader>
            <DialogTitle>Detalles de Transacciones</DialogTitle>
            <DialogDescription>
              A continuación se muestra un listado detallado de todas las transacciones incluidas en el balance actual.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[60vh] overflow-y-auto mt-4">
            <table className="w-full table-auto">
              <thead>
                <tr className="bg-gray-200 text-gray-600 uppercase text-sm leading-normal">
                  <th className="py-3 px-6 text-left">Fecha</th>
                  <th className="py-3 px-6 text-left">Tipo</th>
                  <th className="py-3 px-6 text-left">Concepto</th>
                  <th className="py-3 px-6 text-right">Monto</th>
                </tr>
              </thead>
              <tbody className="text-gray-600 text-sm font-light">
                {details.map((item, index) => (
                  <tr key={index} className="border-b border-gray-200 hover:bg-gray-100">
                    <td className="py-3 px-6 text-left whitespace-nowrap">{formatDate(item)}</td>
                    <td className="py-3 px-6 text-left">
                      <span className={`py-1 px-3 rounded-full text-xs font-semibold ${item.tipo === 'Gasto' || item.tipo === 'Cheque Emitido' ? 'bg-red-200 text-red-600' : 'bg-green-200 text-green-600'}`}>
                        {item.tipo || (item.chequeId ? 'Cheque Emitido' : 'Cheque Recibido')}
                      </span>
                    </td>
                    <td className="py-3 px-6 text-left">{item.concepto || item.descripcion}</td>
                    <td className="py-3 px-6 text-right">${formatNumber(item.monto)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default BalancesPage;
