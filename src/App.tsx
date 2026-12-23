import { useEffect, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GiftExperience } from './components/GiftExperience';

function isAdminHash(): boolean {
  return window.location.hash.startsWith('#/admin');
}

export default function App() {
  const [showAdmin, setShowAdmin] = useState<boolean>(() => isAdminHash());

  useEffect(() => {
    const onHashChange = () => setShowAdmin(isAdminHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const openAdmin = () => {
    window.location.hash = '#/admin';
    setShowAdmin(true);
    window.scrollTo({ top: 0 });
  };

  const backToGift = () => {
    window.location.hash = '';
    setShowAdmin(false);
    window.scrollTo({ top: 0 });
  };

  return (
    <ErrorBoundary>
      {showAdmin ? (
        <AdminDashboard onBackToGift={backToGift} />
      ) : (
        <GiftExperience onOpenAdmin={openAdmin} />
      )}
    </ErrorBoundary>
  );
}
