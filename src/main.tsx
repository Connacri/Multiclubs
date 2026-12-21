import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/shared/ErrorBoundary';
import { FirebaseProvider } from './contexts/FirebaseContext';
import { I18nProvider } from './i18n/I18nContext';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <FirebaseProvider>
      <I18nProvider>
        <App />
      </I18nProvider>
    </FirebaseProvider>
  </ErrorBoundary>
);
