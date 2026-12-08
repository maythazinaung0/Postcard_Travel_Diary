import { Session } from '@supabase/supabase-js';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

type AuthContextType = {
    session: Session | null;
    loading: boolean;
}

const AuthContext = createContext<AuthContextType>({
    session: null,
    loading: true,
});

export function AuthProvider({children}: {children: ReactNode}) {
    const [session, setSession] = useState<Session | null>(null);
    const [loading, setLoading] = useState(true);   
    useEffect(() => {
    const savedSession = async () => {
        const {data: {session}} = await supabase.auth.getSession();
        setSession(session);
        setLoading(false);
    };
    savedSession();
    
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, newSession) => {
    setSession(newSession);
    });
    return () => {
        subscription.unsubscribe();
    }
}, []);

return (
    <AuthContext.Provider value={{session, loading}}>
        {children}
    </AuthContext.Provider>
);


}

export const useAuth = () => useContext(AuthContext);

