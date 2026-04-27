import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { acceptInvitation } from '../services/groupService';

type Status = 'loading' | 'success' | 'invalid' | 'expired' | 'wrong-account';

function AcceptInvitePage() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const [status, setStatus] = useState<Status>('loading');
  const [, setGroupId] = useState('');
  const [expectedEmail, setExpectedEmail] = useState('');

  const isLoggedIn = !!localStorage.getItem('token');
  const currentEmail: string =
    JSON.parse(localStorage.getItem('user') ?? '{}').email ?? '';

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
        // Stored JWT may be expired / signed with a rotated secret. Send the
        // user back through login with the same redirect path the
        // logged-out branch uses, so they land here again after auth.
        if (err.status === 401) {
          navigate(`/login?redirect=/groups/invite/${token}`);
          return;
        }
        if (err.status === 403 && err.code === 'EMAIL_MISMATCH') {
          setExpectedEmail(err.details?.expectedEmail ?? '');
          setStatus('wrong-account');
          return;
        }
        if (err.status === 410) setStatus('expired');
        else setStatus('invalid');
      });
  }, [token, isLoggedIn]);

  function switchAccount() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate(`/login?redirect=/groups/invite/${token}`);
  }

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
        {status === 'wrong-account' && (
          <>
            <div className="text-4xl">🔁</div>
            <h1 className="text-text font-bold text-2xl">Wrong Account</h1>
            <p className="text-muted text-sm">
              This invitation was sent to{' '}
              <span className="text-text font-semibold">{expectedEmail || 'a different email'}</span>
              {currentEmail && (
                <>, but you're signed in as <span className="text-text font-semibold">{currentEmail}</span></>
              )}.
            </p>
            <button
              onClick={switchAccount}
              className="w-full px-4 py-2 bg-blue text-white rounded-xl font-semibold hover:bg-blue-dim transition-colors"
            >
              Switch Account
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default AcceptInvitePage;