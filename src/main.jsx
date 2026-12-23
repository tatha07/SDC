import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { SceneStateProvider } from './context/SceneStateContext.jsx';
import App from './App.jsx';
import './styles.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <SceneStateProvider>
          <App />
        </SceneStateProvider>
      </ThemeProvider>
    </BrowserRouter>
  </React.StrictMode>
);
