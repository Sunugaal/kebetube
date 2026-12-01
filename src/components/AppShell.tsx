import React from 'react';
import BottomNav from '@/components/BottomNav';
import Header from '@/components/Header';
import SidebarNav from '@/components/SidebarNav';

export default function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <Header />
      <div className="mx-auto flex w-full max-w-[1440px] flex-1">
        <SidebarNav />
        <main className="min-w-0 flex-1 pb-20 md:pb-8">{children}</main>
      </div>
      <BottomNav />
    </div>
  );
}
