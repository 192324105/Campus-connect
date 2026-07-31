import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured, fetchUsers, createUser } from '../supabase';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(() => {
        const saved = localStorage.getItem('cc_user');
        return saved ? JSON.parse(saved) : null;
    });
    const [token, setToken] = useState(() => localStorage.getItem('cc_token') || null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (user) {
            localStorage.setItem('cc_user', JSON.stringify(user));
        } else {
            localStorage.removeItem('cc_user');
        }
    }, [user]);

    useEffect(() => {
        if (token) {
            localStorage.setItem('cc_token', token);
        } else {
            localStorage.removeItem('cc_token');
        }
    }, [token]);

    // Supabase Auth State Listener
    useEffect(() => {
        if (isSupabaseConfigured()) {
            const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
                if (session?.user) {
                    setToken(session.access_token);
                    // Fetch extended public profile from users table
                    const { data: profile } = await supabase.from('users').select('*').eq('email', session.user.email).maybeSingle();
                    if (profile) {
                        setUser(profile);
                    }
                } else if (event === 'SIGNED_OUT') {
                    setUser(null);
                    setToken(null);
                }
            });
            return () => subscription.unsubscribe();
        }
    }, []);

    const login = async (email, password, requestedRole) => {
        setLoading(true);
        try {
            if (isSupabaseConfigured()) {
                const { data, error } = await supabase.auth.signInWithPassword({ email, password });
                if (error) throw error;
                
                // Retrieve user profile metadata
                const { data: profile, error: profErr } = await supabase.from('users').select('*').eq('email', email).maybeSingle();
                if (profErr || !profile) {
                    throw new Error('User profile record not found in Supabase users table.');
                }
                if (requestedRole && profile.role !== requestedRole) {
                    throw new Error(`Account registered as ${profile.role}, not ${requestedRole}`);
                }

                setUser(profile);
                setToken(data.session.access_token);
                setLoading(false);
                return { user: profile, redirectPath: getRedirectPath(profile.role) };
            } else {
                // Fallback Mock Login
                const usersList = await fetchUsers();
                let found = usersList.find(u => u.email.toLowerCase() === email.toLowerCase());
                if (!found) {
                    // Auto-create demo account for instant UI testing
                    found = {
                        id: `usr-${Date.now()}`,
                        name: email.split('@')[0],
                        email,
                        role: requestedRole || 'STUDENT',
                        department: 'Computer Science',
                        reputation_score: 100,
                        no_shows: 0
                    };
                }
                if (requestedRole && found.role !== requestedRole) {
                    found.role = requestedRole; // update role for demo test
                }

                setUser(found);
                setToken('mock-jwt-token-' + Date.now());
                setLoading(false);
                return { user: found, redirectPath: getRedirectPath(found.role) };
            }
        } catch (err) {
            setLoading(false);
            throw err;
        }
    };

    const register = async (name, email, password, role, department) => {
        setLoading(true);
        try {
            if (isSupabaseConfigured()) {
                // 1. Register Auth user in Supabase Auth
                const { data: authData, error: authError } = await supabase.auth.signUp({
                    email,
                    password,
                    options: { data: { name, role, department } }
                });
                if (authError) throw authError;

                // 2. Insert into public.users table
                const newUserRecord = await createUser({
                    id: authData.user?.id || undefined,
                    name,
                    email: email.toLowerCase(),
                    role: role.toUpperCase(),
                    department: department || 'General',
                    reputation_score: 100,
                    no_shows: 0
                });

                setUser(newUserRecord);
                if (authData.session) setToken(authData.session.access_token);
                setLoading(false);
                return { user: newUserRecord, redirectPath: getRedirectPath(newUserRecord.role) };
            } else {
                // Fallback Mock Register
                const newUserRecord = await createUser({
                    name,
                    email: email.toLowerCase(),
                    role: role.toUpperCase(),
                    department: department || 'General',
                    reputation_score: 100,
                    no_shows: 0
                });
                setUser(newUserRecord);
                setToken('mock-jwt-token-' + Date.now());
                setLoading(false);
                return { user: newUserRecord, redirectPath: getRedirectPath(newUserRecord.role) };
            }
        } catch (err) {
            setLoading(false);
            throw err;
        }
    };

    const logout = async () => {
        if (isSupabaseConfigured()) {
            await supabase.auth.signOut();
        }
        setUser(null);
        setToken(null);
        localStorage.removeItem('cc_user');
        localStorage.removeItem('cc_token');
    };

    const hasRole = (allowedRoles) => {
        if (!user) return false;
        const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
        return roles.includes(user.role);
    };

    const getRedirectPath = (userRole) => {
        if (userRole === 'ADMIN') return '/admin/dashboard';
        if (userRole === 'TEACHER') return '/teacher/dashboard';
        return '/student/dashboard';
    };

    return (
        <AuthContext.Provider value={{ user, token, loading, login, register, logout, hasRole }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
