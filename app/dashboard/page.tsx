"use client";

import { useEffect, useState, useCallback } from "react";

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

// Function to get balance data
const fetchBalanceData = async () => {
  const token = getToken();
  if (!token) throw new Error('No se encontró un token de autenticación.');
  const res = await fetch(`${BACKEND_URL}/api/balances/general`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!res.ok) throw new Error('Error al cargar el balance general.');
  return res.json();
};

// Function to get obra count
const fetchObrasCount = async () => {
  const token = getToken();
  if (!token) throw new Error('No se encontró un token de autenticación.');
  const res = await fetch(`${BACKEND_URL}/api/obras`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!res.ok) throw new Error('Error al cargar la cantidad de obras.');
  const obras = await res.json();
  return obras.length;
};

// Function to get recent obra balance
const fetchRecentObraBalance = async () => {
  const token = getToken();
  if (!token) throw new Error('No se encontró un token de autenticación.');
  const resObras = await fetch(`${BACKEND_URL}/api/obras`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!resObras.ok) throw new Error('Error al cargar la obra más reciente.');
  const obras = await resObras.json();
  if (obras.length === 0) return null;

  const mostRecentObra = obras.sort((a, b) => new Date(b.fechaInicio) - new Date(a.fechaInicio))[0];
  const resBalance = await fetch(`${BACKEND_URL}/api/balances/por-obra/${mostRecentObra._id}`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!resBalance.ok) throw new Error('Error al cargar el balance de la obra más reciente.');
  const balanceData = await resBalance.json();
  const balance = (balanceData.ingresos.total || 0) - (balanceData.gastos.total || 0);
  return { nombre: mostRecentObra.nombre, balance };
};

// Function to get upcoming maturities (cheques)
const fetchUpcomingMaturities = async () => {
  const token = getToken();
  if (!token) throw new Error('No se encontró un token de autenticación.');
  const res = await fetch(`${BACKEND_URL}/api/cheques/proximos-vencimientos`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(`Error en API de vencimientos: ${res.status} - ${errorData.message}`);
  }
  const data = await res.json();
  // Validar que la respuesta es un array, si no, retornar un array vacío para evitar errores.
  if (!Array.isArray(data)) {
    console.error('La API de próximos vencimientos no retornó un array:', data);
    return [];
  }
  return data;
};

const DashboardPage = () => {
  const [generalBalance, setGeneralBalance] = useState(null);
  const [obrasCount, setObrasCount] = useState(null);
  const [recentObra, setRecentObra] = useState(null);
  const [upcomingMaturities, setUpcomingMaturities] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [balanceData, obrasCount, recentObraData, maturitiesData] = await Promise.all([
        fetchBalanceData().catch(err => {
          console.error("Error al obtener balance general:", err);
          return { ingresos: { total: 0 }, gastos: { total: 0 } };
        }),
        fetchObrasCount().catch(err => {
          console.error("Error al obtener cantidad de obras:", err);
          return 0;
        }),
        fetchRecentObraBalance().catch(err => {
          console.error("Error al obtener balance de obra reciente:", err);
          return null;
        }),
        fetchUpcomingMaturities().catch(err => {
          console.error("Error al obtener próximos vencimientos:", err);
          return [];
        })
      ]);

      const balance = (balanceData.ingresos.total || 0) - (balanceData.gastos.total || 0);
      setGeneralBalance(balance);
      setObrasCount(obrasCount);
      setRecentObra(recentObraData);
      setUpcomingMaturities(maturitiesData.length);
      
    } catch (err) {
      setError(err.message);
      if (err.message.includes('token') && typeof window !== "undefined") {
        window.location.href = "/login";
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const Card = ({ title, value, icon, onClick, buttonText, isCurrency = false, className = '' }) => (
    <div className={`flex flex-col items-center justify-center p-6 bg-white rounded-xl shadow-md transition-all duration-300 transform hover:scale-105 ${className}`}>
      <div className="text-4xl text-blue-500 mb-4">{icon}</div>
      <h3 className="text-lg font-semibold text-gray-700">{title}</h3>
      <p className="text-3xl font-bold text-gray-900 mt-2">
        {isCurrency ? `$${formatNumber(value)}` : value}
      </p>
      {onClick && (
        <button
          onClick={onClick}
          className="mt-4 px-4 py-2 text-sm font-medium text-white bg-blue-500 rounded-lg hover:bg-blue-600 transition-colors"
        >
          {buttonText}
        </button>
      )}
    </div>
  );

  const LoadingCard = () => (
    <div className="flex flex-col items-center justify-center p-6 bg-white rounded-xl shadow-md">
      <div className="text-4xl text-gray-400 animate-pulse">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-10 h-10">
          <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181-3.183a8.25 8.25 0 0113.886-3.864c.24-.047.478-.09.718-.135m-6.417 8.528l4.47-4.47m0 0l4.47 4.47m-4.47-4.47v4.47m0-4.47h4.47" />
        </svg>
      </div>
      <h3 className="text-lg font-semibold text-gray-500 mt-4">Cargando...</h3>
      <div className="w-2/3 h-6 bg-gray-200 rounded mt-2 animate-pulse"></div>
    </div>
  );

  return (
    <main className="min-h-screen p-6 bg-gray-100 font-sans">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-800">Panel de Control</h1>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <LoadingCard />
            <LoadingCard />
            <LoadingCard />
            <LoadingCard />
          </div>
        ) : error ? (
          <div className="text-center text-red-500 font-medium p-8 bg-white rounded-lg shadow-md">
            Error: {error}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card
              title="Balance General"
              value={generalBalance}
              isCurrency={true}
              icon={
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-10 h-10 text-green-500">
                  <path d="M12 7.5a2.25 2.25 0 1 0 0 4.5 2.25 2.25 0 0 0 0-4.5Z" />
                  <path fillRule="evenodd" d="M1.5 4.875C1.5 4.156 2.156 3.5 2.875 3.5H9.75c.719 0 1.375.656 1.375 1.375v2.875c0 .719.656 1.375 1.375 1.375H21c.719 0 1.375.656 1.375 1.375V16.5c0 .719-.656 1.375-1.375 1.375H12.375c-.719 0-1.375-.656-1.375-1.375V13.5H9.75c-.719 0-1.375-.656-1.375-1.375V8.5c0-.719-.656-1.375-1.375-1.375H2.875c-.719 0-1.375.656-1.375 1.375V4.875ZM6 18.75a.75.75 0 0 0-.75.75v.75a.75.75 0 0 0 1.5 0V19.5a.75.75 0 0 0-.75-.75Z" clipRule="evenodd" />
                </svg>
              }
              onClick={() => window.location.href = '/dashboard/balances'}
              buttonText="Ver Balances"
              className={generalBalance < 0 ? 'border-4 border-red-500' : ''}
            />

            <Card
              title="Obras Totales"
              value={obrasCount}
              icon={
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-10 h-10 text-orange-500">
                  <path fillRule="evenodd" d="M12 6a3.75 3.75 0 1 0 0 7.5 3.75 3.75 0 0 0 0-7.5ZM4.5 16.5a8.25 8.25 0 1 1 16.5 0v3.75a4.5 4.5 0 0 1-9 0v-3.75Z" clipRule="evenodd" />
                </svg>
              }
              onClick={() => window.location.href = '/dashboard/obras'}
              buttonText="Ver Obras"
            />

            {recentObra && (
              <Card
                title={`Balance ${recentObra.nombre}`}
                value={recentObra.balance}
                isCurrency={true}
                icon={
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-10 h-10 text-purple-500">
                    <path fillRule="evenodd" d="M12.963 2.286a.75.75 0 0 0-1.071-.136 9.75 9.75 0 0 0-3.593 3.656.75.75 0 0 0 .973 1.157 8.25 8.25 0 0 1 3.033-3.085.75.75 0 0 0 .658-1.592ZM11.455 7.965a.75.75 0 0 0-.964 1.196 3.75 3.75 0 0 1-1.013 4.102.75.75 0 0 0-.1.884c.381.597.568.964.839 1.151.07.05.155.088.238.118a.75.75 0 0 0 .524-1.298 2.25 2.25 0 0 0-.613-2.486.75.75 0 0 0-.912-.132Z" clipRule="evenodd" />
                    <path fillRule="evenodd" d="M12 2.25a.75.75 0 0 1 .75.75v16.5a.75.75 0 0 1-1.5 0V3a.75.75 0 0 1 .75-.75ZM15.75 21a.75.75 0 0 1 .75.75v.75a.75.75 0 0 1-1.5 0v-.75a.75.75 0 0 1 .75-.75ZM18 19.5a.75.75 0 0 1 .75.75v1.5a.75.75 0 0 1-1.5 0v-1.5a.75.75 0 0 1 .75-.75ZM20.25 18a.75.75 0 0 1 .75.75v2.25a.75.75 0 0 1-1.5 0V18.75a.75.75 0 0 1 .75-.75ZM1.5 21a.75.75 0 0 1 .75.75v.75a.75.75 0 0 1-1.5 0v-.75A.75.75 0 0 1 1.5 21ZM3.75 19.5a.75.75 0 0 1 .75.75v1.5a.75.75 0 0 1-1.5 0v-1.5a.75.75 0 0 1 .75-.75ZM6 18a.75.75 0 0 1 .75.75v2.25a.75.75 0 0 1-1.5 0V18.75A.75.75 0 0 1 6 18Z" clipRule="evenodd" />
                  </svg>
                }
                onClick={() => window.location.href = `/dashboard/obras`}
                buttonText="Ver Obra"
                className={recentObra.balance < 0 ? 'border-4 border-red-500' : ''}
              />
            )}

            <Card
              title="Vencimientos Próximos"
              value={upcomingMaturities}
              icon={
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-10 h-10 text-yellow-500">
                  <path fillRule="evenodd" d="M6.75 2.25A.75.75 0 0 1 7.5 3v1.5H16.5V3a.75.75 0 0 1 1.5 0v1.5a.75.75 0 0 1 .75.75v1.5a.75.75 0 0 1-.75.75h-3.375c-.383 0-.756.12-.998.347A3.375 3.375 0 0 0 10.252 11.25H12c.563 0 1.059.273 1.398.694.394.492.593 1.109.593 1.811v2.795a.75.75 0 0 1-1.5 0v-2.795a1.875 1.875 0 0 0-1.875-1.875H10.5a1.875 1.875 0 0 0-1.875 1.875V15a.75.75 0 0 1-1.5 0V7.5H4.5A.75.75 0 0 1 3.75 6V5.25a.75.75 0 0 1 .75-.75h12v-1.5a.75.75 0 0 1 .75-.75ZM15 7.5a.75.75 0 0 1 1.5 0V15a.75.75 0 0 1-1.5 0V7.5Z" clipRule="evenodd" />
                </svg>
              }
              onClick={() => window.location.href = '/dashboard/cheques'}
              buttonText="Ver Cheques"
            />
          </div>
        )}
      </div>
    </main>
  );
};

export default DashboardPage;
