import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Global fetch interceptor to automatically attach flowmind_session_token in Authorization headers
const originalFetch = window.fetch;

const customFetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const token = localStorage.getItem("flowmind_session_token");
  if (token) {
    init = init || {};
    const headers = new Headers(init.headers || {});
    if (!headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    init.headers = headers;
  }
  return originalFetch(input, init);
};

try {
  Object.defineProperty(window, 'fetch', {
    value: customFetch,
    configurable: true,
    writable: true,
    enumerable: true
  });
} catch (e) {
  try {
    window.fetch = customFetch;
  } catch (err) {
    console.error("Failed to override window.fetch:", err);
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
