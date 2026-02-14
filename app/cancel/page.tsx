'use client';

import { useSearchParams } from 'next/navigation';
import { useState, Suspense } from 'react';

function CancelContent() {
    const searchParams = useSearchParams();
    const id = searchParams.get('id');
    const token = searchParams.get('token');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [isSuccess, setIsSuccess] = useState(false);

    const handleCancel = async () => {
        if (!confirm('Are you sure you want to cancel this appointment?')) return;

        setLoading(true);
        try {
            const res = await fetch(`/api/cancel?id=${id}&token=${token}`, { method: 'POST' });
            const data = await res.json();

            if (res.ok) {
                setMessage(data.message || 'Appointment cancelled successfully.');
                setIsSuccess(true);
            } else {
                setMessage('Error: ' + data.error);
            }
        } catch (err) {
            setMessage('Something went wrong.');
        } finally {
            setLoading(false);
        }
    };

    if (!id || !token) {
        return <p className="text-red-500">Invalid link.</p>;
    }

    return (
        <div className="card" style={{ textAlign: 'center' }}>
            <h1>Cancel Appointment</h1>

            {!isSuccess ? (
                <>
                    <p style={{ marginBottom: '2rem' }}>
                        To cancel your appointment, please confirm below. This action cannot be undone.
                    </p>
                    <button
                        onClick={handleCancel}
                        disabled={loading}
                        className="btn-primary"
                        style={{ background: 'var(--danger)', width: 'auto' }}
                    >
                        {loading ? 'Cancelling...' : 'Confirm Cancellation'}
                    </button>
                </>
            ) : (
                <div style={{ color: 'var(--accent)', marginTop: '1rem' }}>
                    <h2>✅ Cancelled</h2>
                    <p>Your appointment has been cancelled.</p>
                </div>
            )}

            {message && !isSuccess && <p style={{ marginTop: '1rem', color: isSuccess ? 'var(--accent)' : 'var(--danger)' }}>{message}</p>}
        </div>
    );
}

export default function CancelPage() {
    return (
        <Suspense fallback={<p>Loading...</p>}>
            <CancelContent />
        </Suspense>
    )
}
