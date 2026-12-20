import { useEffect, useState } from 'react';
import { collection, query, where, limit, getDocs } from 'firebase/firestore';
import { db } from '../firebase.js';
import { useAuth } from '../context/AuthContext.jsx';

// Returns { isPilot: false, slug: null } when not a pilot or not logged in
// Returns { isPilot: true, slug: 'warren' } when user is an active pilot
export function usePilotStatus() {
  const { user } = useAuth();
  const [status, setStatus] = useState({ isPilot: false, slug: null, loading: true });

  useEffect(() => {
    if (!user?.uid) {
      setStatus({ isPilot: false, slug: null, loading: false });
      return;
    }

    const q = query(
      collection(db, 'pilots'),
      where('userId', '==', user.uid),
      where('active', '==', true),
      limit(1)
    );

    getDocs(q)
      .then((snap) => {
        if (!snap.empty) {
          const data = snap.docs[0].data();
          setStatus({ isPilot: true, slug: data.slug, loading: false });
        } else {
          setStatus({ isPilot: false, slug: null, loading: false });
        }
      })
      .catch(() => setStatus({ isPilot: false, slug: null, loading: false }));
  }, [user?.uid]);

  return status;
}
