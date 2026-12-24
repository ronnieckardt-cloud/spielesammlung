import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { alsAppErkennen, dienstStarten } from './shell/aktualisierung';
import './styles/index.css';

alsAppErkennen();

const wurzel = document.getElementById('wurzel');
if (!wurzel) throw new Error('Element #wurzel fehlt in index.html');

createRoot(wurzel).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Offline-Betrieb nur in der gebauten Fassung, und nie ein Neuladen mitten im Spiel.
dienstStarten();
