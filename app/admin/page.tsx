'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

const AnalyticsView = ({ appointments }: { appointments: any[] }) => {
    // Total Revenue (Assume $50 per Approved appointment)
    const approved = appointments.filter(a => a.status === 'APPROVED');
    const totalRevenue = approved.length * 50;

    // Most booked time slot
    const slotCounts: Record<string, number> = {};
    appointments.forEach(a => {
        if (a.status !== 'REJECTED' && a.status !== 'CANCELLED') {
            slotCounts[a.time] = (slotCounts[a.time] || 0) + 1;
        }
    });

    let mostBookedTime = 'N/A';
    let maxCount = 0;
    Object.entries(slotCounts).forEach(([time, count]) => {
        if (count > maxCount) {
            maxCount = count;
            mostBookedTime = time;
        }
    });

    // Monthly Graph Data
    const monthCounts: Record<string, number> = {};
    appointments.forEach(a => {
        if (a.status !== 'REJECTED' && a.status !== 'CANCELLED') {
            const d = new Date(a.date);
            if (!isNaN(d.getTime())) {
                const month = d.toLocaleString('default', { month: 'short', year: 'numeric' });
                monthCounts[month] = (monthCounts[month] || 0) + 1;
            }
        }
    });

    const chartData = Object.keys(monthCounts).map(month => ({
        name: month,
        appointments: monthCounts[month]
    }));

    return (
        <div style={{ marginTop: '1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '2rem' }}>
                <div style={{ background: '#222', padding: '1.5rem', borderRadius: '8px', textAlign: 'center' }}>
                    <h3 style={{ margin: '0 0 0.5rem 0', color: '#888' }}>Total Revenue (Est.)</h3>
                    <p style={{ fontSize: '2rem', margin: 0, fontWeight: 'bold', color: 'var(--accent)' }}>${totalRevenue}</p>
                </div>
                <div style={{ background: '#222', padding: '1.5rem', borderRadius: '8px', textAlign: 'center' }}>
                    <h3 style={{ margin: '0 0 0.5rem 0', color: '#888' }}>Most Booked Time</h3>
                    <p style={{ fontSize: '2rem', margin: 0, fontWeight: 'bold' }}>{mostBookedTime}</p>
                </div>
            </div>

            <div style={{ background: '#222', padding: '1.5rem', borderRadius: '8px' }}>
                <h3 style={{ margin: '0 0 1rem 0', color: '#fff' }}>Monthly Appointments</h3>
                <div style={{ height: '300px', width: '100%' }}>
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData}>
                            <XAxis dataKey="name" stroke="#888" />
                            <YAxis stroke="#888" allowDecimals={false} />
                            <Tooltip contentStyle={{ backgroundColor: '#333', border: 'none', color: '#fff' }} itemStyle={{ color: 'var(--accent)' }} />
                            <Bar dataKey="appointments" fill="var(--accent)" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
};

export default function Admin() {
    const router = useRouter();
    const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
    const [appointments, setAppointments] = useState<any[]>([]);
    const [users, setUsers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [showDeleted, setShowDeleted] = useState(false);
    const [activeTab, setActiveTab] = useState<'appointments' | 'users' | 'analytics'>('appointments');
    const [loginEmail, setLoginEmail] = useState('');
    const [loginPassword, setLoginPassword] = useState('');
    const [loginError, setLoginError] = useState('');
    const [loginLoading, setLoginLoading] = useState(false);

    useEffect(() => {
        const initAdmin = async () => {
            try {
                const res = await fetch('/api/admin/users');
                if (res.status === 401) {
                    setIsAuthenticated(false);
                    setLoading(false);
                    return;
                }
                if (res.ok) {
                    const data = await res.json();
                    if (Array.isArray(data)) setUsers(data);
                    setIsAuthenticated(true);
                    await fetchAppointments();
                } else {
                    setIsAuthenticated(false);
                    setLoading(false);
                }
            } catch (err) {
                console.error(err);
                setIsAuthenticated(false);
                setLoading(false);
            }
        };
        initAdmin();
    }, []);

    useEffect(() => {
        if (!isAuthenticated) return;

        if (activeTab === 'appointments' || activeTab === 'analytics') {
            fetchAppointments();
        } else {
            fetchUsers();
        }

        const interval = setInterval(() => {
            if (activeTab === 'appointments' || activeTab === 'analytics') {
                fetchAppointments();
            } else {
                fetchUsers();
            }
        }, 3000);

        return () => clearInterval(interval);
    }, [showDeleted, activeTab, isAuthenticated]);

    const handleAdminLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoginLoading(true);
        setLoginError('');

        try {
            const res = await fetch('/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: loginEmail, password: loginPassword }),
            });
            const data = await res.json();

            if (!res.ok) {
                setLoginError(data.error || 'Invalid credentials.');
                return;
            }

            if (data.role !== 'ADMIN') {
                setLoginError('This account does not have admin access.');
                return;
            }

            setIsAuthenticated(true);
            setLoading(true);
            await Promise.all([fetchAppointments(), fetchUsers()]);
        } catch (err) {
            setLoginError('Something went wrong while signing in.');
        } finally {
            setLoginLoading(false);
        }
    };

    const handleAdminLogout = async () => {
        await fetch('/api/logout', { method: 'POST' });
        setIsAuthenticated(false);
        setAppointments([]);
        setUsers([]);
        setLoginPassword('');
    };

    const fetchUsers = async () => {
        try {
            const res = await fetch('/api/admin/users');
            if (res.status === 401) {
                setIsAuthenticated(false);
                return;
            }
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

            if (res.status === 401 || res.status === 400) {
                setIsAuthenticated(false);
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

    if (isAuthenticated === null) {
        return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', color: 'white' }}>Loading...</div>;
    }

    if (!isAuthenticated) {
        return (
            <div className="card" style={{ maxWidth: '400px', margin: 'auto' }}>
                <h1>Admin Panel</h1>
                <p style={{ textAlign: 'center', marginBottom: '2rem', color: 'var(--text-secondary)' }}>
                    Sign in with your admin credentials
                </p>

                {loginError && (
                    <div style={{
                        marginBottom: '1rem',
                        padding: '0.75rem 1rem',
                        borderRadius: '10px',
                        background: 'rgba(239, 68, 68, 0.15)',
                        border: '1px solid rgba(239, 68, 68, 0.35)',
                        color: '#fca5a5',
                        fontSize: '0.875rem',
                    }}>
                        {loginError}
                    </div>
                )}

                <form onSubmit={handleAdminLogin}>
                    <div className="input-group">
                        <label>Admin Email</label>
                        <input
                            type="email"
                            required
                            value={loginEmail}
                            onChange={(e) => setLoginEmail(e.target.value)}
                            placeholder="s14446786@gmail.com"
                        />
                    </div>

                    <div className="input-group">
                        <label>Password</label>
                        <input
                            type="password"
                            required
                            value={loginPassword}
                            onChange={(e) => setLoginPassword(e.target.value)}
                            placeholder="••••••••"
                        />
                    </div>

                    <button type="submit" className="btn-primary" disabled={loginLoading}>
                        {loginLoading ? 'Signing in...' : 'Sign In to Admin'}
                    </button>
                </form>

                <button
                    type="button"
                    onClick={() => router.push('/')}
                    style={{
                        width: '100%',
                        marginTop: '1.25rem',
                        background: 'transparent',
                        color: 'var(--text-secondary)',
                        fontSize: '0.9rem',
                        padding: '0.5rem',
                    }}
                >
                    ← Back to Home
                </button>
            </div>
        );
    }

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
                        <button
                            onClick={() => setActiveTab('analytics')}
                            style={{
                                background: activeTab === 'analytics' ? 'var(--accent)' : 'transparent',
                                border: 'none',
                                color: 'white',
                                padding: '5px 10px',
                                borderRadius: '5px',
                                cursor: 'pointer',
                                fontWeight: activeTab === 'analytics' ? 'bold' : 'normal'
                            }}
                        >
                            Analytics
                        </button>
                    </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                        onClick={() => router.push('/')}
                        style={{
                            background: 'var(--accent)',
                            color: 'white',
                            padding: '0.4rem 0.8rem',
                            borderRadius: '8px',
                            border: 'none',
                            cursor: 'pointer',
                            fontWeight: 600,
                        }}
                        title="Back to home"
                    >
                        ← Back
                    </button>
                    <button
                        onClick={handleAdminLogout}
                        style={{
                            background: '#333',
                            color: 'white',
                            padding: '0.4rem 0.8rem',
                            borderRadius: '8px',
                            border: 'none',
                            cursor: 'pointer',
                            fontWeight: 600,
                        }}
                    >
                        Logout
                    </button>
                    {/* {activeTab === 'appointments' && (
                        <button
                            onClick={() => { setShowDeleted(!showDeleted); setLoading(true); }}
                            style={{
                                background: showDeleted ? 'var(--danger)' : '#333',
                                color: 'white',
                                padding: '0.4rem 0.8rem',
                                borderRadius: '8px',
                                border: '1px solid #555',
                                cursor: 'pointer',
                            }}
                        >
                            {showDeleted ? 'Back- Back' : 'Trash 🗑️'}
                        </button>
                    )} */}
                </div>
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
            ) : activeTab === 'users' ? (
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
            ) : (
                <AnalyticsView appointments={appointments} />
            )}
        </div>
    );
}

