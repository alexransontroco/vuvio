import { lazy, Suspense } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import GuestProfilePage from '../routes/GuestProfilePage.jsx';

const ProfilePage = lazy(() => import('../routes/ProfilePage.jsx'));

export default function ProfileAccessRoute() {
  const { user, authLoading } = useAuth();
  if (authLoading) return null;
  if (!user) return <GuestProfilePage />;

  return (
    <Suspense fallback={null}>
      <ProfilePage />
    </Suspense>
  );
}
