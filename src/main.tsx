import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'


const rootElement = document.getElementById('root');
if (rootElement) {
  try {
    ReactDOM.createRoot(rootElement).render(
      <React.StrictMode>
        <App />
      </React.StrictMode>
    );
  } catch (err: unknown) {
    // Log error to window and display in UI
    console.error('Erreur lors du rendu React:', err);
    const errorMessage = err instanceof Error ? err.message : String(err);
    rootElement.innerHTML = `<div style="color:red;font-weight:bold;padding:2em;text-align:center">Erreur lors du démarrage de l'application.<br/>${errorMessage}</div>`;
  }
} else {
  document.body.innerHTML += '<div style="color:red;font-weight:bold;padding:2em;text-align:center">Impossible de trouver l\'élément racine pour React.</div>';
}
