import { useState, useEffect } from 'react';
import { supabase } from '../../supabaseClient';
import { MdSearch, MdPersonAdd, MdCheck, MdClose } from 'react-icons/md';

export default function PersonSelector({ onSelect, onCancel, involvementType = 'Investigado' }) {
  const [search, setSearch] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  
  // Custom person form
  const [isCustom, setIsCustom] = useState(false);
  const [customData, setCustomData] = useState({ name: '', document: '', role_description: 'Civil' });

  useEffect(() => {
    const searchProfiles = async () => {
      if (search.length < 3) {
        setResults([]);
        return;
      }
      
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('id, nome, cpf, patente, cargo, status')
          .ilike('nome', `%${search}%`)
          .limit(10);
          
        if (!error && data) {
          setResults(data);
        }
      } catch (err) {
        console.error('Error fetching profiles', err);
      } finally {
        setLoading(false);
      }
    };
    
    const timeout = setTimeout(searchProfiles, 500);
    return () => clearTimeout(timeout);
  }, [search]);

  const handleSelectProfile = (profile) => {
    onSelect({
      profile_id: profile.id,
      name: profile.nome,
      document: profile.cpf,
      role_description: profile.patente || profile.cargo,
      involvement_type: involvementType
    });
  };

  const handleSelectCustom = () => {
    if (!customData.name.trim()) return;
    onSelect({
      profile_id: null,
      name: customData.name,
      document: customData.document,
      role_description: customData.role_description,
      involvement_type: involvementType
    });
  };

  return (
    <div className="bg-[#111] border border-gray-800 p-4 rounded-xl shadow-lg">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-sm font-bold text-gray-200">Adicionar {involvementType}</h3>
        <button onClick={onCancel} className="text-gray-500 hover:text-red-500"><MdClose className="text-xl" /></button>
      </div>

      <div className="flex gap-2 mb-4">
        <button 
          onClick={() => setIsCustom(false)} 
          className={`flex-1 py-2 text-xs font-bold uppercase tracking-widest rounded transition-colors ${!isCustom ? 'bg-red-900/40 text-red-400 border border-red-900/50' : 'bg-[#0a0a0a] text-gray-500 hover:text-gray-300'}`}
        >
          Militar Interno
        </button>
        <button 
          onClick={() => setIsCustom(true)} 
          className={`flex-1 py-2 text-xs font-bold uppercase tracking-widest rounded transition-colors ${isCustom ? 'bg-red-900/40 text-red-400 border border-red-900/50' : 'bg-[#0a0a0a] text-gray-500 hover:text-gray-300'}`}
        >
          Pessoa Externa
        </button>
      </div>

      {!isCustom ? (
        <div>
          <div className="relative">
            <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input 
              type="text" 
              placeholder="Buscar por nome do militar..." 
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-[#0a0a0a] border border-gray-800 rounded text-sm text-gray-200 focus:border-red-500 outline-none"
            />
          </div>
          
          <div className="mt-3 space-y-2 max-h-48 overflow-y-auto custom-scrollbar">
            {loading && <p className="text-xs text-center text-gray-500 py-2">Buscando...</p>}
            {!loading && search.length >= 3 && results.length === 0 && <p className="text-xs text-center text-gray-500 py-2">Nenhum militar encontrado.</p>}
            
            {results.map(profile => (
              <div key={profile.id} className="flex justify-between items-center p-3 border border-gray-800 rounded hover:border-red-900/50 hover:bg-red-900/10 cursor-pointer transition-colors" onClick={() => handleSelectProfile(profile)}>
                <div>
                  <p className="text-sm font-bold text-gray-200">{profile.nome}</p>
                  <p className="text-[10px] text-gray-500 font-mono">ID: {profile.cpf} | {profile.patente || profile.cargo}</p>
                </div>
                <button className="text-red-500 p-1 bg-red-500/10 rounded hover:bg-red-500 hover:text-white transition-colors">
                  <MdPersonAdd />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div>
            <label className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Nome Completo</label>
            <input 
              type="text" 
              value={customData.name}
              onChange={e => setCustomData({...customData, name: e.target.value})}
              className="w-full mt-1 px-3 py-2 bg-[#0a0a0a] border border-gray-800 rounded text-sm text-gray-200 focus:border-red-500 outline-none"
            />
          </div>
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Documento (RG/CPF)</label>
              <input 
                type="text" 
                value={customData.document}
                onChange={e => setCustomData({...customData, document: e.target.value})}
                className="w-full mt-1 px-3 py-2 bg-[#0a0a0a] border border-gray-800 rounded text-sm text-gray-200 focus:border-red-500 outline-none"
              />
            </div>
            <div className="flex-1">
              <label className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Vínculo/Cargo</label>
              <input 
                type="text" 
                value={customData.role_description}
                onChange={e => setCustomData({...customData, role_description: e.target.value})}
                className="w-full mt-1 px-3 py-2 bg-[#0a0a0a] border border-gray-800 rounded text-sm text-gray-200 focus:border-red-500 outline-none"
              />
            </div>
          </div>
          <button 
            onClick={handleSelectCustom}
            disabled={!customData.name.trim()}
            className="w-full mt-2 flex items-center justify-center gap-2 py-2 bg-red-900 text-white rounded text-xs font-bold uppercase tracking-widest hover:bg-red-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <MdCheck /> Confirmar Inclusão
          </button>
        </div>
      )}
    </div>
  );
}
