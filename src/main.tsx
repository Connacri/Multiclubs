import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/shared/ErrorBoundary';
import { AppearanceProvider } from './contexts/AppearanceContext';
import { FirebaseProvider } from './contexts/FirebaseContext';
import { I18nProvider } from './i18n/I18nContext';
import { isAutoDarkMode } from './utils/theme';
import './index.css';

document.documentElement.classList.toggle('dark', isAutoDarkMode());

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <FirebaseProvider>
      <AppearanceProvider>
        <I18nProvider>
          <App />
        </I18nProvider>
      </AppearanceProvider>
    </FirebaseProvider>
  </ErrorBoundary>
);
