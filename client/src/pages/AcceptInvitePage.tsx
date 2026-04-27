import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { acceptInvitation } from '../services/groupService';

function AcceptInvitePage() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const [status, setStatus] = useState<'loading' | 'success' | 'invalid' | 'expired'>('loading');
  const [groupId, setGroupId] = useState('');

  const isLoggedIn = !!localStorage.getItem('token');

  useEffect(() => {
    if (!token) return;
    if (!isLoggedIn) return;

    acceptInvitation(token)
      .then((res) => {
        setGroupId(res.groupId);
        setStatus('success');
        setTimeout(() => navigate(`/groups/${res.groupId}`), 1500);
      })
      .catch((err) => {
        if (err.status === 410) setStatus('expired');
        else setStatus('invalid');
      });
  }, [token, isLoggedIn]);

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8">
        <div className="bg-surface border border-border rounded-2xl p-8 max-w-sm w-full text-center space-y-4">
          <h1 className="text-text font-bold text-2xl">You're invited!</h1>
          <p className="text-muted text-sm">Please log in to accept this group invitation.</p>
          <button
            onClick={() => navigate(`/login?redirect=/groups/invite/${token}`)}
            className="w-full px-4 py-2 bg-blue text-white rounded-xl font-semibold hover:bg-blue-dim transition-colors"
          >
            Log In to Accept
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-8">
      <div className="bg-surface border border-border rounded-2xl p-8 max-w-sm w-full text-center space-y-4">
        {status === 'loading' && <p className="text-muted">Accepting invitation...</p>}
        {status === 'success' && (
          <>
            <div className="text-4xl">🎉</div>
            <h1 className="text-text font-bold text-2xl">You're in!</h1>
            <p className="text-muted text-sm">Redirecting to your group...</p>
          </>
        )}
        {status === 'invalid' && (
          <>
            <div className="text-4xl">❌</div>
            <h1 className="text-text font-bold text-2xl">Invalid Link</h1>
            <p className="text-muted text-sm">This invitation link isn't valid. Ask the group owner for a new one.</p>
          </>
        )}
        {status === 'expired' && (
          <>
            <div className="text-4xl">⏰</div>
            <h1 className="text-text font-bold text-2xl">Link Expired</h1>
            <p className="text-muted text-sm">This invite has expired or already been used. Request a new one from the group owner.</p>
          </>
        )}
      </div>
    </div>
  );
}

export default AcceptInvitePage;