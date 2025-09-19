import dynamic from 'next/dynamic';
const Navbar = dynamic(() => import('./Navbar'), { ssr: false });
import Footer from './Footer';
import React from 'react';
import { useApp } from '@/context/AppContext';
import LoadingOverlay from '@/components/ui/LoadingOverlay';
import ToastStack from '@/components/ui/ToastStack';

export default function Layout({ children }: { children: React.ReactNode }){
  const { generating } = useApp();
  return (
    <div className="min-h-screen flex flex-col" suppressHydrationWarning>
      {generating && <LoadingOverlay />}
      <ToastStack />
      <Navbar />
      <main className="flex-1 container py-6">{children}</main>
      <Footer />
    </div>
  );
}
