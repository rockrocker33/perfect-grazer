import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'

console.log("Main Entry Point executing...");

try {
  const root = document.getElementById('root');
  if (!root) {
    console.error("Root element not found!");
  } else {
    console.log("Root element found, mounting React...");
    ReactDOM.createRoot(root!).render(
      <React.StrictMode>
        <App />
      </React.StrictMode>,
    )
    console.log("React mount call completed.");
  }
} catch (error) {
  console.error("CRITICAL ERROR during React Mount:", error);
}
