'use client';

import { useState, useEffect } from 'react';

export default function Admin() {
    const [appointments, setAppointments] = useState<any[]>([]);
    const [users, setUsers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [showDeleted, setShowDeleted] = useState(false);
    const [activeTab, setActiveTab] = useState<'appointments' | 'users'>('appointments');

    useEffect(() => {
        if (activeTab === 'appointments') {
            fetchAppointments();
        } else {
            fetchUsers();
        }

        const interval = setInterval(() => {
            if (activeTab === 'appointments') fetchAppointments(); else fetchUsers();
        }, 3000);

        return () => clearInterval(interval);
    }, [showDeleted, activeTab]);

    const fetchUsers = async () => {
        try {
            const res = await fetch('/api/admin/users');
            if (res.status === 401) { window.location.href = '/login'; return; }
            if (!res.ok) { console.error('Failed to fetch users'); return; }
            const data = await res.json();
            if (Array.isArray(data)) setUsers(data);
            else { console.error('Invalid users data', data); setUsers([]); }
        } catch (err) { console.error(err); }
        finally { setLoading(false); }
    };

    const fetchAppointments = async () => {

        try {
            // Updated: Rely on cookie authentication only, remove ?admin=secret
            const endpoint = showDeleted
                ? '/api/appointments?deleted=true'
                : '/api/appointments';

            const res = await fetch(endpoint);

            if (res.status === 401) {
                window.location.href = '/login';
                return;
            }

            if (!res.ok) {
                console.error('Failed to fetch appointments:', res.statusText);
                return;
            }

            const data = await res.json();

            if (Array.isArray(data)) {
                setAppointments(data);
            } else {
                console.error('API returned invalid format:', data);
                setAppointments([]);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };


    const updateStatus = async (id: number, status: 'APPROVED' | 'REJECTED' | 'CANCELLED') => {
        if (!confirm(`Are you sure you want to mark this as ${status}?`)) return;
        try {
            await fetch('/api/appointments', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, status }),
            });
            fetchAppointments();
        } catch (err) {
            alert('Failed to update');
        }
    };

    const deleteAppointment = async (id: number) => {
        // Confirmation text depends on view
        const msg = showDeleted
            ? 'This will PERMANENTLY remove the record (not implemented in API yet). Soft delete for now.'
            : 'Are you sure you want to move this to Trash?';

        if (!confirm('Are you sure you want to move this to Trash?')) return;
        try {
            await fetch(`/api/appointments?id=${id}`, {
                method: 'DELETE',
            });
            fetchAppointments();
        } catch (err) {
            alert('Failed to delete');
        }
    };

    const restoreAppointment = async (id: number) => {
        if (!confirm('Restore this appointment?')) return;
        try {
            await fetch('/api/appointments', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, status: 'PENDING', restore: true }),
            });
            fetchAppointments();
        } catch (err) {
            alert('Failed to restore');
        }
    };

    return (
        <div className="card" style={{ maxWidth: '800px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <div>
                    <h1>Admin Dashboard</h1>
                    <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
                        <button
                            onClick={() => setActiveTab('appointments')}
                            style={{
                                background: activeTab === 'appointments' ? 'var(--accent)' : 'transparent',
                                border: 'none',
                                color: 'white',
                                padding: '5px 10px',
                                borderRadius: '5px',
                                cursor: 'pointer',
                                fontWeight: activeTab === 'appointments' ? 'bold' : 'normal'
                            }}
                        >
                            Appointments
                        </button>
                        <button
                            onClick={() => setActiveTab('users')}
                            style={{
                                background: activeTab === 'users' ? 'var(--accent)' : 'transparent',
                                border: 'none',
                                color: 'white',
                                padding: '5px 10px',
                                borderRadius: '5px',
                                cursor: 'pointer',
                                fontWeight: activeTab === 'users' ? 'bold' : 'normal'
                            }}
                        >
                            Users ({users.length})
                        </button>
                    </div>
                </div>
                {activeTab === 'appointments' && (
                    <button
                        onClick={() => { setShowDeleted(!showDeleted); setLoading(true); }}
                        style={{ background: showDeleted ? 'var(--danger)' : '#333', color: 'white' }}
                    >
                        {showDeleted ? 'Show Active' : 'Trash 🗑️'}
                    </button>
                )}
            </div>

            {loading ? <p>Loading...</p> : activeTab === 'appointments' ? (
                <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '1rem' }}>

                    <thead>
                        <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
                            <th>Date/Time</th>
                            <th>Name</th>
                            <th>Status</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {appointments.length === 0 && (
                            <tr>
                                <td colSpan={4} style={{ textAlign: 'center', padding: '2rem' }}>
                                    No {showDeleted ? 'deleted' : 'active'} appointments found.
                                </td>
                            </tr>
                        )}
                        {appointments.map((appt) => (
                            <tr key={appt.id} style={{ borderBottom: '1px solid var(--border)' }}>
                                <td style={{ padding: '0.75rem 0' }}>{appt.date} {appt.time}</td>
                                <td>
                                    {appt.name}
                                    <br /><small style={{ opacity: 0.7 }}>{appt.email}</small>
                                    <br /><small style={{ opacity: 0.7, color: 'var(--accent)' }}>{appt.mobile}</small>
                                </td>
                                <td><span className={`status-badge status-${appt.status}`}>{appt.status}</span></td>
                                <td>
                                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                                        {!showDeleted ? (
                                            <>
                                                {appt.status === 'PENDING' && (
                                                    <>
                                                        <button onClick={() => updateStatus(appt.id, 'APPROVED')} className="btn-primary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem' }}>Approve</button>
                                                        <button onClick={() => updateStatus(appt.id, 'REJECTED')} style={{ background: 'var(--danger)', color: 'white', padding: '0.25rem 0.5rem', fontSize: '0.8rem' }}>Reject</button>
                                                    </>
                                                )}
                                                {appt.status === 'APPROVED' && (
                                                    <button onClick={() => updateStatus(appt.id, 'CANCELLED')} style={{ background: 'var(--danger)', color: 'white', padding: '0.25rem 0.5rem', fontSize: '0.8rem' }}>Cancel</button>
                                                )}
                                                <button onClick={() => deleteAppointment(appt.id)} style={{ background: '#333', color: '#fff', padding: '0.25rem 0.5rem', fontSize: '0.8rem', border: '1px solid #555' }} title="Move to Trash">
                                                    🗑️
                                                </button>
                                            </>
                                        ) : (
                                            <button onClick={() => restoreAppointment(appt.id)} className="btn-primary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem', background: 'var(--accent)' }} title="Restore">
                                                ♻️ Restore
                                            </button>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>

                </table>
            ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '1rem' }}>
                    <thead>
                        <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
                            <th>Name</th>
                            <th>Email</th>
                            <th>Joined</th>
                            <th>Role</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map((u) => (
                            <tr key={u.id} style={{ borderBottom: '1px solid var(--border)' }}>
                                <td style={{ padding: '0.75rem 0' }}>{u.name}</td>
                                <td>{u.email}</td>
                                <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                                <td>
                                    <span style={{
                                        padding: '2px 8px',
                                        borderRadius: '4px',
                                        background: u.role === 'ADMIN' ? 'var(--accent)' : 'rgba(255,255,255,0.1)',
                                        fontSize: '0.8rem'
                                    }}>
                                        {u.role}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
}

