'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';

export default function Home() {
    const [user, setUser] = useState<{ name: string; email: string; role?: string } | null>(null);
    const [loadingUser, setLoadingUser] = useState(true);

    // Login State
    const [isLogin, setIsLogin] = useState(true);
    const [authFormData, setAuthFormData] = useState({ name: '', email: '', password: '' });
    const [authLoading, setAuthLoading] = useState(false);


    // Booking State
    const [selectedDate, setSelectedDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));

    const [takenIntervals, setTakenIntervals] = useState<{ start: number; end: number }[]>([]);
    const [selectedSlot, setSelectedSlot] = useState<string>(''); // Time string HH:mm
    const [selectedEndTime, setSelectedEndTime] = useState<string>(''); // Time string HH:mm
    const [bookingError, setBookingError] = useState<string>('');

    const [bookingFormData, setBookingFormData] = useState({ name: '', email: '', mobile: '', reason: '' });


    const [bookingLoading, setBookingLoading] = useState(false);
    const [bookingMessage, setBookingMessage] = useState('');

    const router = useRouter();

    // Check login status on mount
    useEffect(() => {
        fetchUser();
    }, []);


    // Fetch slots whenever date OR DURATION changes
    useEffect(() => {
        if (user) {
            fetchSlots();
        }
    }, [selectedDate, user]);


    const fetchUser = async () => {
        try {
            setLoadingUser(true);
            const res = await fetch('/api/me');
            if (res.ok) {

                const data = await res.json();
                setUser(data);
                // Pre-fill fields BUT NOT "Demo User" if that's the name
                const isDemo = data.email === 'user@example.com';

                setBookingFormData(prev => ({
                    ...prev,
                    name: isDemo ? '' : data.name,
                    email: isDemo ? '' : data.email,
                    // Don't pre-fill mobile yet as we don't have it in user table
                }));

            } else {
                setUser(null);
            }
        } catch (err) {
            setUser(null);
        } finally {
            setLoadingUser(false);
        }
    };


    // --- AUTH HANDLERS ---
    const handleAuthSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setAuthLoading(true);

        const endpoint = isLogin ? '/api/login' : '/api/register';

        try {
            const res = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(authFormData),
            });

            const data = await res.json();

            if (res.ok) {

                if (isLogin) {
                    if (data.role === 'ADMIN') {
                        window.location.href = '/admin'; // Redirect to admin dashboard
                    } else {
                        // User login success -> Just re-fetch user to toggle view
                        await fetchUser();
                    }
                } else {

                    // Register Success -> Auto Login
                    const loginRes = await fetch('/api/login', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ email: authFormData.email, password: authFormData.password }),
                    });
                    if (loginRes.ok) {
                        await fetchUser();
                    } else {
                        setIsLogin(true);
                    }
                }
            } else {
                alert(data.error || 'Authentication failed');
            }
        } catch (err) {
            alert('Something went wrong');
        } finally {
            setAuthLoading(false);
        }
    };

    const handleLogout = async () => {
        await fetch('/api/logout', { method: 'POST' });
        setUser(null);
        window.location.reload(); // Cleanest way to reset everything
    };


    // --- BOOKING HANDLERS ---
    const fetchSlots = async () => {
        try {
            const res = await fetch(`/api/appointments?date=${selectedDate}`);
            const data = await res.json();

            // data returns { time, duration }
            const taken = data.map((appt: any) => {
                const [h, m] = appt.time.split(':').map(Number);
                const start = h * 60 + m;
                const end = start + (appt.duration || 30);
                return { start, end };
            });
            setTakenIntervals(taken);
        } catch (err) {
            console.error(err);
        }
    };

    const validateTime = (startTime: string, endTime: string, intervals: { start: number; end: number }[]) => {
        if (!startTime || !endTime) return '';

        const [startH, startM] = startTime.split(':').map(Number);
        const [endH, endM] = endTime.split(':').map(Number);

        const start = startH * 60 + startM;
        const end = endH * 60 + endM;

        if (end <= start) return 'End time must be after start time';

        // 1. Business Hours: 10:00 AM - 10:00 PM
        const minTime = 10 * 60;
        const maxTime = 22 * 60;

        if (start < minTime) return 'We open at 10:00 AM';
        if (end > maxTime) return 'We close at 10:00 PM. Please select an earlier time.';

        // 2. Break Time: 1:00 PM - 3:00 PM
        const breakStart = 13 * 60;
        const breakEnd = 15 * 60;

        if (start < breakEnd && end > breakStart) return 'Lunch break is from 1:00 PM to 3:00 PM';

        // 3. Status Check (taken intervals)
        const isTaken = intervals.some((taken) =>
            start < taken.end && end > taken.start
        );

        if (isTaken) return 'This time slot is already booked.';

        return '';
    };

    const handleTimeChange = (e: React.ChangeEvent<HTMLInputElement>, type: 'start' | 'end') => {
        const value = e.target.value;
        if (type === 'start') {
            setSelectedSlot(value);
            setBookingError(validateTime(value, selectedEndTime, takenIntervals));
        } else {
            setSelectedEndTime(value);
            setBookingError(validateTime(selectedSlot, value, takenIntervals));
        }
    };

    // Re-validate when intervals change
    useEffect(() => {
        if (selectedSlot && selectedEndTime) {
            setBookingError(validateTime(selectedSlot, selectedEndTime, takenIntervals));
        }
    }, [takenIntervals]);


    const handleBookingSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedSlot || !selectedEndTime || bookingError) return;

        // Calculate duration
        const [startH, startM] = selectedSlot.split(':').map(Number);
        const [endH, endM] = selectedEndTime.split(':').map(Number);
        const duration = (endH * 60 + endM) - (startH * 60 + startM);

        setBookingLoading(true);
        try {
            const res = await fetch('/api/appointments', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...bookingFormData, mobile: bookingFormData.mobile.startsWith('+') ? bookingFormData.mobile : '+91' + bookingFormData.mobile, date: selectedDate, time: selectedSlot, duration }),
            });


            const data = await res.json();
            if (res.ok) {
                setBookingMessage('Request sent! Please wait for approval.');
                fetchSlots();
                setBookingFormData(prev => ({ ...prev, reason: '' }));
                setSelectedSlot('');
                setSelectedEndTime('');
            } else {
                setBookingMessage('Error: ' + data.error);
            }
        } catch (err) {
            setBookingMessage('Something went wrong.');
        } finally {
            setBookingLoading(false);
        }
    };

    if (loadingUser) {
        return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', color: 'white' }}>Loading...</div>;
    }

    // --- RENDER ---

    if (!user) {
        // SHOW LOGIN/REGISTER UI
        return (
            <div className="card" style={{ maxWidth: '400px', margin: 'auto' }}>
                <h1>{isLogin ? 'Welcome Back' : 'Create Account'}</h1>
                <p style={{ textAlign: 'center', marginBottom: '2rem', color: 'var(--text-secondary)' }}>
                    {isLogin ? 'Sign in to access your dashboard' : 'Join us to book your appointments'}
                </p>

                <div style={{ display: 'flex', background: 'rgba(255,255,255,0.05)', padding: '5px', borderRadius: '12px', marginBottom: '2rem' }}>
                    <button
                        onClick={() => setIsLogin(true)}
                        style={{
                            flex: 1,
                            padding: '10px',
                            borderRadius: '8px',
                            background: isLogin ? 'var(--bg-secondary)' : 'transparent',
                            color: isLogin ? '#fff' : 'var(--text-secondary)',
                            fontWeight: isLogin ? '600' : 'normal',
                        }}
                    >
                        Sign In
                    </button>
                    <button
                        onClick={() => setIsLogin(false)}
                        style={{
                            flex: 1,
                            padding: '10px',
                            borderRadius: '8px',
                            background: !isLogin ? 'var(--bg-secondary)' : 'transparent',
                            color: !isLogin ? '#fff' : 'var(--text-secondary)',
                            fontWeight: !isLogin ? '600' : 'normal',
                        }}
                    >
                        Sign Up
                    </button>
                </div>

                <form onSubmit={handleAuthSubmit}>
                    {!isLogin && (
                        <div className="input-group">
                            <label>Full Name</label>
                            <input
                                type="text"
                                required={!isLogin}
                                value={authFormData.name}
                                onChange={(e) => setAuthFormData({ ...authFormData, name: e.target.value })}
                                placeholder="John Doe"
                            />
                        </div>
                    )}

                    <div className="input-group">
                        <label>Email Address</label>
                        <input
                            type="email"
                            required
                            value={authFormData.email}
                            onChange={(e) => setAuthFormData({ ...authFormData, email: e.target.value })}
                            placeholder="name@example.com"
                        />
                    </div>

                    <div className="input-group">
                        <label>Password</label>
                        <input
                            type="password"
                            required
                            value={authFormData.password}
                            onChange={(e) => setAuthFormData({ ...authFormData, password: e.target.value })}
                            placeholder="••••••••"
                        />
                    </div>

                    <button type="submit" className="btn-primary" disabled={authLoading}>
                        {authLoading ? 'Please wait...' : (isLogin ? 'Sign In' : 'Create Account')}
                    </button>
                </form>
            </div>
        );
    }

    // SHOW BOOKING UI
    return (

        <div className="card">
            {user && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '1rem' }}>

                    <span style={{ fontSize: '1.4rem', color: 'var(--text-primary)' }}>
                        Hello, <span style={{ fontWeight: '800', fontSize: '1.6rem' }}>{user.name.split(' ')[0]}</span>
                    </span>
                    <div style={{ display: 'flex', gap: '0.8rem' }}>
                        {user.role === 'ADMIN' && (
                            <button onClick={() => window.location.href = '/admin'} style={{ background: 'var(--accent)', color: '#fff', padding: '0.5rem 1rem', borderRadius: '8px', fontSize: '0.9rem', cursor: 'pointer', fontWeight: '500' }}>
                                Dashboard
                            </button>
                        )}
                        <button onClick={handleLogout} style={{ background: '#333', color: '#fff', padding: '0.5rem 1rem', borderRadius: '8px', fontSize: '0.9rem', cursor: 'pointer', fontWeight: '500' }}>
                            Logout
                        </button>
                    </div>

                </div>
            )}

            <div style={{ marginBottom: '1rem' }}>
                <h1>Book a Meeting</h1>
            </div>


            <p style={{ marginBottom: '1rem', color: 'var(--text-secondary)' }}>
                Select a date and time to schedule a 30-minute chat.
            </p>


            <div className="input-group">
                <label>Date</label>
                <div style={{ display: 'flex', gap: '1rem' }}>
                    <input
                        type="date"
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        min={format(new Date(), 'yyyy-MM-dd')}
                        style={{ flex: 1 }}
                    />
                </div>
            </div>


            <div style={{ display: 'flex', gap: '1rem', width: '100%' }}>
                <div className="input-group" style={{ flex: 1 }}>
                    <label>Start Time</label>
                    <input
                        type="time"
                        value={selectedSlot}
                        onChange={(e) => handleTimeChange(e, 'start')}
                        style={{ width: '100%', padding: '10px', borderRadius: '8px', border: bookingError ? '1px solid red' : '1px solid var(--border)' }}
                    />
                </div>
                <div className="input-group" style={{ flex: 1 }}>
                    <label>End Time</label>
                    <input
                        type="time"
                        value={selectedEndTime}
                        onChange={(e) => handleTimeChange(e, 'end')}
                        style={{ width: '100%', padding: '10px', borderRadius: '8px', border: bookingError ? '1px solid red' : '1px solid var(--border)' }}
                    />
                </div>
            </div>
            {bookingError && <p style={{ color: 'red', marginTop: '5px', fontSize: '0.9rem' }}>{bookingError}</p>}
            {!bookingError && selectedSlot && selectedEndTime && <p style={{ color: 'lightgreen', marginTop: '5px', fontSize: '0.9rem' }}>Available</p>}

            {selectedSlot && selectedEndTime && !bookingError && (
                <form onSubmit={handleBookingSubmit} style={{ marginTop: '2rem', borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
                    <h3>Confirm Booking for {selectedSlot} - {selectedEndTime}</h3>


                    <div className="input-group">
                        <label>Name</label>
                        <input
                            required
                            value={bookingFormData.name}
                            onChange={(e) => setBookingFormData({ ...bookingFormData, name: e.target.value })}
                            placeholder="Your Name"
                        />
                    </div>
                    <div className="input-group">
                        <label>Email</label>
                        <input
                            required
                            type="email"
                            value={bookingFormData.email}
                            onChange={(e) => setBookingFormData({ ...bookingFormData, email: e.target.value })}
                            placeholder="your@email.com"
                        />
                    </div>




                    <div className="input-group">
                        <label>Mobile Number</label>
                        <div style={{ display: 'flex', gap: '10px' }}>
                            <span style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                padding: '10px',
                                background: 'var(--bg-secondary)',
                                border: '1px solid var(--border)',
                                borderRadius: '8px',
                                color: 'var(--text-primary)',
                                userSelect: 'none'
                            }}>
                                +91
                            </span>
                            <input
                                style={{ flex: 1 }}
                                required
                                type="tel"
                                value={bookingFormData.mobile}
                                onChange={(e) => setBookingFormData({ ...bookingFormData, mobile: e.target.value })}
                                placeholder="9876543210"
                            />
                        </div>
                    </div>

                    <div className="input-group">
                        <label>Reason</label>
                        <textarea
                            required
                            value={bookingFormData.reason}
                            onChange={(e) => setBookingFormData({ ...bookingFormData, reason: e.target.value })}
                            placeholder="What do you want to verify/discuss?"
                            rows={3}
                        />
                    </div>
                    <button type="submit" className="btn-primary" disabled={bookingLoading}>
                        {bookingLoading ? 'Submitting...' : 'Request Appointment'}
                    </button>
                </form>
            )}

            {bookingMessage && <p style={{ marginTop: '1rem', padding: '1rem', background: 'rgba(255,255,255,0.1)', borderRadius: '6px' }}>{bookingMessage}</p>}
        </div>
    );
}
