"use client";

// URL base de tu servidor de backend
const BACKEND_URL = 'http://localhost:8000';

/**
 * Función centralizada para realizar llamadas a la API con autenticación.
 * Gestiona automáticamente el token de acceso y lo refresca si es necesario.
 * @param {string} url - La URL del endpoint de la API.
 * @param {object} options - Opciones para la solicitud fetch (método, body, etc.).
 * @returns {Promise<object>} - La respuesta JSON del servidor.
 */
const fetchWithAuth = async (url, options = {}) => {
  let token = localStorage.getItem('token');
  const refreshToken = localStorage.getItem('refreshToken');

  // Si no hay token de acceso, intentamos usar el de refresco
  if (!token && refreshToken) {
    token = await refreshAccessToken(refreshToken);
    if (!token) {
      // El refresco falló, redirigimos a login
      if (typeof window !== "undefined") {
        window.location.href = "/login";
      }
      throw new Error('Sesión expirada. Por favor, vuelve a iniciar sesión.');
    }
  }

  // Si aún no hay token, no podemos continuar
  if (!token) {
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
    throw new Error('No se encontró un token de autenticación.');
  }

  // Agregamos el token de acceso al encabezado de la solicitud
  const headers = {
    ...options.headers,
    'Authorization': `Bearer ${token}`
  };

  let res = await fetch(url, { ...options, headers });

  // Si el token de acceso ha expirado (401), intentamos refrescarlo
  if (res.status === 401) {
    console.warn("Token de acceso expirado. Intentando refrescar...");
    const newToken = await refreshAccessToken(refreshToken);

    if (newToken) {
      // Volvemos a intentar la solicitud con el nuevo token
      res = await fetch(url, {
        ...options,
        headers: {
          ...headers,
          'Authorization': `Bearer ${newToken}`
        }
      });
    } else {
      // El refresco falló o el token de refresco no es válido, redirigimos
      if (typeof window !== "undefined") {
        window.location.href = "/login";
      }
      throw new Error('Sesión expirada. Por favor, vuelve a iniciar sesión.');
    }
  }

  // Verificamos si la respuesta fue exitosa
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(`Error en la API: ${res.status} - ${errorData.message}`);
  }

  return res.json();
};

/**
 * Función para solicitar un nuevo token de acceso usando el token de refresco.
 * @param {string} refreshToken - El token de refresco almacenado.
 * @returns {Promise<string|null>} - El nuevo token de acceso o null si falla.
 */
const refreshAccessToken = async (refreshToken) => {
  if (!refreshToken) return null;

  try {
    const res = await fetch(`${BACKEND_URL}/api/token/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refreshToken }),
    });

    if (!res.ok) {
      throw new Error('Fallo al refrescar el token.');
    }

    const data = await res.json();
    // Guardamos los nuevos tokens
    localStorage.setItem('token', data.accessToken);
    localStorage.setItem('refreshToken', data.refreshToken);
    return data.accessToken;
  } catch (err) {
    console.error("Error al refrescar el token:", err);
    // Limpiamos todo y forzamos el login
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    return null;
  }
};

export { fetchWithAuth };
