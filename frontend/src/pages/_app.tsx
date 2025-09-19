import type { AppProps } from 'next/app';
import '@/styles/globals.css';
import Layout from '@/components/layout/Layout';
import { AppProvider } from '@/context/AppContext';
import { useEffect } from 'react';
import Head from 'next/head';

export default function MyApp({ Component, pageProps }: AppProps) {
  // Dev-only: strip known extension-injected attributes to reduce hydration warnings
  useEffect(() => {
    try {
      const attr = 'bis_skin_checked';
      document.querySelectorAll(`[${attr}]`).forEach((el) => {
        (el as HTMLElement).removeAttribute(attr);
      });
    } catch {}
  }, []);
  return (
    <div suppressHydrationWarning>
      <Head>
        <link rel="icon" href="/logo.svg" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <AppProvider>
        <Layout>
          <Component {...pageProps} />
        </Layout>
      </AppProvider>
    </div>
  );
}
