import type { AppProps } from 'next/app';
import { Provider } from 'react-redux';
import { store } from '@/store';
import '@/styles/globals.css';
import { useEffect } from 'react';
import AuthGuard from '@/components/AuthGuard';
import { logFrontendError } from '@/services/api';
import { Router } from 'next/router';
import NProgress from 'nprogress';
import 'nprogress/nprogress.css';
import 'leaflet/dist/leaflet.css';
import { ToastProvider } from '@/components/ui/Toast';

function MyApp({ Component, pageProps }: AppProps) {
  // Apply initial theme on mount
  useEffect(() => {
    const theme = localStorage.getItem('theme') || 'light';
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  // NProgress configuration and route events
  useEffect(() => {
    NProgress.configure({ showSpinner: false, speed: 400, minimum: 0.1 });

    const handleRouteStart = () => NProgress.start();
    const handleRouteDone = () => NProgress.done();

    Router.events.on('routeChangeStart', handleRouteStart);
    Router.events.on('routeChangeComplete', handleRouteDone);
    Router.events.on('routeChangeError', handleRouteDone);

    return () => {
      Router.events.off('routeChangeStart', handleRouteStart);
      Router.events.off('routeChangeComplete', handleRouteDone);
      Router.events.off('routeChangeError', handleRouteDone);
    };
  }, []);

  // Global Error Handlers
  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      logFrontendError({
        message: event.message,
        source: event.filename,
        lineNo: event.lineno,
        colNo: event.colno,
        error: event.error?.stack || event.error?.toString(),
        url: window.location.href,
      });
    };

    const handleRejection = (event: PromiseRejectionEvent) => {
      logFrontendError({
        message: event.reason?.message || 'Unhandled Promise Rejection',
        source: 'Promise',
        error: event.reason?.stack || event.reason?.toString(),
        url: window.location.href,
      });
    };

    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleRejection);

    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleRejection);
    };
  }, []);

  return (
    <Provider store={store}>
      <AuthGuard>
        <ToastProvider>
          <Component {...pageProps} />
        </ToastProvider>
      </AuthGuard>
    </Provider>
  );
}

export default MyApp;
