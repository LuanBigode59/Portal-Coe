import { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { ranks } from '../data/ranks';

const AuthContext = createContext(null);

export const RANKS = [
  { id: 'tenente_coronel', level: 15, name: 'Tenente-Coronel PM', insignia: '*** |' },
  { id: 'major', level: 14, name: 'Major PM', insignia: '*** |' },
  { id: 'capitao', level: 13, name: 'Capitão PM', insignia: '☆☆☆ |' },
  { id: 'primeiro_tenente', level: 12, name: '1° Tenente PM', insignia: '** |' },
  { id: 'segundo_tenente', level: 11, name: '2° Tenente PM', insignia: '* |' },
  { id: 'aspirante', level: 10, name: 'Aspirante a Oficial PM', insignia: '✩ |' },
  { id: 'aluno_oficial', level: 9, name: 'Aluno-Oficial PM', insignia: '' },
  { id: 'subtenente', level: 8, name: 'Subtenente PM', insignia: 'A❘' },
  { id: 'primeiro_sargento', level: 7, name: '1° Sargento PM', insignia: '>>>>> |' },
  { id: 'segundo_sargento', level: 6, name: '2° Sargento PM', insignia: '>>>> |' },
  { id: 'terceiro_sargento', level: 5, name: '3° Sargento PM', insignia: '>>> |' },
  { id: 'aluno_sargento', level: 4, name: 'Aluno-Sargento PM', insignia: '>>> |' },
  { id: 'cabo', level: 3, name: 'Cabo PM', insignia: '>> |' },
  { id: 'soldado_primeira', level: 2, name: 'Soldado 1a Classe PM', insignia: '> |' },
  { id: 'soldado_segunda', level: 1, name: 'Soldado 2a Classe PM', insignia: '> |' },
];

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    // Safety timeout: if Supabase takes longer than 2 seconds or network/DNS fails, unlock the UI
    const timeoutId = setTimeout(() => {
      if (isMounted) {
        setLoading(false);
      }
    }, 2000);

    // Check active sessions and sets the user
    supabase.auth.getSession()
      .then(({ data }) => {
        if (!isMounted) return;
        if (data?.session) {
          fetchProfile(data.session.user.id);
        } else {
          setLoading(false);
        }
      })
      .catch((err) => {
        console.warn('Falha ao verificar sessão no Supabase:', err);
        if (isMounted) setLoading(false);
      });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!isMounted) return;
      if (session) {
        fetchProfile(session.user.id);
      } else {
        setUser(null);
        setLoading(false);
      }
    });

    return () => {
      isMounted = false;
      clearTimeout(timeoutId);
      subscription?.unsubscribe();
    };
  }, []);

  const fetchProfile = async (userId, throwOnBlocked = false) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
        
      if (error && error.code !== 'PGRST116') throw error;
      
      if (data) {
        // Block exonerated users from accessing the system
        if (data.status === 'Exonerado') {
          await supabase.auth.signOut();
          setUser(null);
          if (throwOnBlocked) {
            throw new Error('CONTA BLOQUEADA — Militar exonerado do Batalhão. Procure o Comando para reintegração.');
          }
          return;
        }
        setUser({ ...data, auth_id: userId });
      } else {
        setUser(null);
      }
    } catch (err) {
      console.error('Error fetching profile:', err);
      setUser(null);
      if (throwOnBlocked) throw err;
    } finally {
      setLoading(false);
    }
  };

  const login = async (cpf, senha) => {
    const email = `${cpf}@provaschoque.com.br`;
    let res;
    try {
      res = await supabase.auth.signInWithPassword({
        email,
        password: senha,
      });
    } catch (networkErr) {
      console.error('Supabase connection error:', networkErr);
      throw new Error("Erro de conexão com o banco de dados. O projeto Supabase está offline, pausado ou inacessível.");
    }

    if (res.error) {
      const msg = res.error.message || '';
      if (msg.includes('fetch') || msg.includes('network') || res.error.status === 0 || res.error.name === 'AuthRetryableFetchError') {
        throw new Error("Erro de conexão com o banco de dados. O projeto Supabase está offline, pausado ou inacessível.");
      }
      throw new Error("Credenciais inválidas (Matrícula ou senha incorreta).");
    }

    await fetchProfile(res.data.user.id, true);
  };

  const register = async (cpf, senha, nome, whatsapp) => {
    const email = `${cpf}@provaschoque.com.br`;
    
    // Check if user exists
    const { data: existingProfiles } = await supabase
      .from('profiles')
      .select('cpf')
      .eq('cpf', cpf);
      
    if (existingProfiles && existingProfiles.length > 0) {
      throw new Error("Matrícula (ID) já cadastrada no sistema.");
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password: senha,
    });
    
    if (error) {
      console.error("Supabase signUp error:", error);
      let msg = error.message;
      if (msg === '{}' || !msg) {
        msg = "Erro interno do servidor: " + JSON.stringify(error) + " | Status: " + error.status + " | Name: " + error.name;
      }
      throw new Error(msg);
    }

    if (data.user) {
      // Create profile for new user
      const { error: profileError } = await supabase
        .from('profiles')
        .insert([
          {
            id: data.user.id,
            nome,
            cpf,
            cargo: 'soldado_segunda',
            patente: 'soldado_segunda',
            companhia: 'Aguardando Designação',
            discord: whatsapp || '',
            horas_servico: '0h',
            status: 'Ativo',
            ativo: true,
            cursos: [],
            advertencias: [],
            elogios: [],
            promocoes: [],
            condecoracoes: [],
            historico: [
               { data: new Date().toISOString(), tipo: 'Ingresso', descricao: 'Alistamento via Portal Oficial.' }
            ]
          }
        ]);
        
      if (profileError) throw new Error("Erro ao criar ficha militar: " + profileError.message);
      
      await fetchProfile(data.user.id);
    }
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  // Permission logic
  const userRankLevel = RANKS.find(r => r.id === user?.cargo)?.level || 0;

  const isAdmin = userRankLevel >= 14; 
  const isOfficer = userRankLevel >= 10; 
  const isNCO = userRankLevel >= 3 && userRankLevel < 10; 
  const isSoldado = userRankLevel >= 1 && userRankLevel <= 2;
  const isInstrutor = false; 

  const corregedoriaRole = user?.perfil_corregedoria || null;
  const isCorregedoria = !!corregedoriaRole || isAdmin;

  const hasPermission = (roles) => {
    if (!user) return false;
    return roles.includes(user.cargo);
  };

  const hasMinLevel = (level) => {
    return userRankLevel >= level;
  };

  const isCommandLevel = isAdmin || user?.cargo === 'capitao';

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center text-white">
        <div className="w-12 h-12 border-4 border-amber-500/20 border-t-amber-500 rounded-full animate-spin mb-4" />
        <p className="text-gray-400 font-mono text-xs tracking-widest uppercase animate-pulse">Carregando Sistema...</p>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{
      user, loading, login, register, logout,
      isAdmin, isInstrutor, isOfficer, isNCO, isSoldado,
      hasPermission, hasMinLevel, isCommandLevel, userRankLevel,
      isCorregedoria, corregedoriaRole
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export default AuthContext;
