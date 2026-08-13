import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { MdSave, MdArrowBack, MdWarning, MdSecurity, MdGroup, MdCloudUpload } from 'react-icons/md';
import PersonSelector from '../../../components/corregedoria/PersonSelector';
import EvidenceUploader from '../../../components/corregedoria/EvidenceUploader';
import { useAuth } from '../../../contexts/AuthContext';
import { supabase } from '../../../supabaseClient';

export default function CorregedoriaNovoProcedimento() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    type: location.state?.defaultType || 'Sindicância',
    origin: 'Denúncia Anônima',
    title: '',
    description: '',
    priority: 'Normal',
    confidentiality_level: 'Comum',
    status: 'Em Andamento'
  });

  // People State
  const [people, setPeople] = useState([]);
  const [showPersonSelector, setShowPersonSelector] = useState(false);
  const [selectorType, setSelectorType] = useState('Investigado');

  // Evidence State
  const [evidenceList, setEvidenceList] = useState([]);

  const handleAddPerson = (person) => {
    setPeople(prev => [...prev, { ...person, localId: Date.now() }]);
    setShowPersonSelector(false);
  };

  const handleRemovePerson = (localId) => {
    setPeople(prev => prev.filter(p => p.localId !== localId));
  };

  const handleEvidenceUpload = (evidence) => {
    setEvidenceList(prev => [...prev, evidence]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title || !formData.description) {
      setError("Título e Descrição são obrigatórios.");
      return;
    }
    
    setLoading(true);
    setError(null);
    try {
      // 1. Generate Case Number
      const year = new Date().getFullYear();
      const { data: latestCases } = await supabase
        .from('internal_affairs_cases')
        .select('number')
        .like('number', `%/${year}`);

      let nextNum = 1;
      if (latestCases && latestCases.length > 0) {
        const nums = latestCases.map(c => {
          if (!c.number) return 0;
          const parts = c.number.split('-');
          if (parts.length < 2) return 0;
          const numStr = parts[1].split('/')[0];
          return parseInt(numStr, 10) || 0;
        });
        const maxNum = Math.max(...nums, 0);
        nextNum = maxNum + 1;
      }
      
      let prefix = 'PRO';
      if (formData.type === 'Sindicância') prefix = 'SIN';
      else if (formData.type === 'Inquérito Policial Militar (IPM)') prefix = 'IPM';
      else if (formData.type === 'Processo Administrativo Disciplinar (PAD)') prefix = 'PAD';
      else if (formData.type === 'Conselho de Disciplina') prefix = 'CD';
      else if (formData.type === 'Investigação Preliminar') prefix = 'INV';

      const formattedNum = `${prefix}-${String(nextNum).padStart(3, '0')}/${year}`;

      // 2. Create Case
      const { data: caseData, error: caseError } = await supabase
        .from('internal_affairs_cases')
        .insert({
          number: formattedNum,
          type: formData.type,
          origin: formData.origin,
          title: formData.title,
          description: formData.description,
          priority: formData.priority,
          confidentiality_level: formData.confidentiality_level,
          status: formData.status,
          created_by: user.id,
          assigned_to: user.id
        })
        .select()
        .single();

      if (caseError) throw caseError;

      // 3. Add People
      if (people.length > 0) {
        for (const person of people) {
          // If external person (profile_id is null) we should create them in internal_affairs_people first
          let finalPersonId = null;
          
          if (!person.profile_id) {
             const { data: newPerson, error: personErr } = await supabase
               .from('internal_affairs_people')
               .insert({
                 name: person.name,
                 document: person.document,
                 role_description: person.role_description
               })
               .select()
               .single();
             if (personErr) throw personErr;
             finalPersonId = newPerson.id;
          } else {
             // Check if exists or insert
             const { data: existing } = await supabase.from('internal_affairs_people').select('id').eq('profile_id', person.profile_id).single();
             if (existing) {
               finalPersonId = existing.id;
             } else {
               const { data: newPerson, error: personErr } = await supabase
                 .from('internal_affairs_people')
                 .insert({
                   profile_id: person.profile_id,
                   name: person.name,
                   document: person.document,
                   role_description: person.role_description
                 })
                 .select()
                 .single();
               if (personErr) throw personErr;
               finalPersonId = newPerson.id;
             }
          }

          // Link person to case
          await supabase.from('internal_affairs_case_people').insert({
            case_id: caseData.id,
            person_id: finalPersonId,
            involvement_type: person.involvement_type,
            created_by: user.id
          });
        }
      }

      // 4. Add Evidence Metadata
      if (evidenceList.length > 0) {
        const evidenceInserts = evidenceList.map(ev => ({
          case_id: caseData.id,
          title: ev.title,
          category: ev.category,
          storage_path: ev.storage_path,
          mime_type: ev.mime_type,
          file_size: ev.file_size,
          file_hash: ev.file_hash,
          confidentiality_level: formData.confidentiality_level,
          created_by: user.id
        }));
        
        await supabase.from('internal_affairs_evidence').insert(evidenceInserts);
      }

      // 5. Initial Movement Log
      await supabase.from('internal_affairs_movements').insert({
        case_id: caseData.id,
        user_id: user.id,
        type: 'Abertura',
        description: 'Procedimento instaurado formalmente no sistema.',
      });

      // Redirect
      if (formData.type === 'Investigação Preliminar') {
        navigate(`/admin/corregedoria/investigacoes/${caseData.id}`);
      } else {
        navigate(`/admin/corregedoria/procedimentos/${caseData.id}`);
      }

    } catch (err) {
      console.error(err);
      setError(err.message || 'Erro ao salvar procedimento.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fadeIn pb-10 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-8 border-b border-red-900/30 pb-4">
        <div>
          <h1 className="text-2xl font-black text-white uppercase tracking-widest flex items-center gap-3">
            <MdWarning className="text-red-600" /> Novo Procedimento
          </h1>
          <p className="text-xs text-gray-500 mt-1 uppercase tracking-widest font-mono">
            Abertura de Inquérito, Sindicância ou Registro
          </p>
        </div>
        <button 
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors text-xs font-bold uppercase tracking-widest"
        >
          <MdArrowBack className="text-lg" /> Voltar
        </button>
      </div>

      {error && (
        <div className="bg-red-900/20 border border-red-500/50 text-red-400 p-4 rounded-xl mb-6 text-sm font-medium">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        
        {/* Bloco 1: Dados Básicos */}
        <div className="bg-[#0a0a0a] border border-gray-800 rounded-xl p-6 shadow-lg relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-red-600"></div>
          <h2 className="text-sm font-black text-white uppercase tracking-widest flex items-center gap-2 mb-6">
            <MdSecurity className="text-red-600 text-lg" /> Dados Básicos
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <label className="block text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-2">
                Tipo de Procedimento
              </label>
              <select 
                value={formData.type}
                onChange={e => setFormData({...formData, type: e.target.value})}
                className="w-full bg-[#111] border border-gray-800 rounded-lg p-3 text-sm text-gray-200 outline-none focus:border-red-500"
              >
                <option value="Sindicância">Sindicância</option>
                <option value="Investigação Preliminar">Investigação Preliminar</option>
                <option value="Ocorrência Interna">Ocorrência Interna</option>
                <option value="Inquérito Policial Militar">Inquérito Policial Militar (IPM)</option>
              </select>
            </div>
            
            <div>
              <label className="block text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-2">
                Origem
              </label>
              <select 
                value={formData.origin}
                onChange={e => setFormData({...formData, origin: e.target.value})}
                className="w-full bg-[#111] border border-gray-800 rounded-lg p-3 text-sm text-gray-200 outline-none focus:border-red-500"
              >
                <option value="Denúncia Anônima">Denúncia Anônima</option>
                <option value="Comando">Comando</option>
                <option value="Ofício">Ofício / Requerimento</option>
                <option value="Parte Militar">Parte Militar</option>
              </select>
            </div>
            
            <div className="md:col-span-2">
              <label className="block text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-2">
                Título / Resumo Curto
              </label>
              <input 
                type="text" 
                value={formData.title}
                onChange={e => setFormData({...formData, title: e.target.value})}
                placeholder="Ex: Conduta irregular durante operação no centro..."
                className="w-full bg-[#111] border border-gray-800 rounded-lg p-3 text-sm text-gray-200 outline-none focus:border-red-500"
              />
            </div>
            
            <div className="md:col-span-2">
              <label className="block text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-2">
                Descrição dos Fatos
              </label>
              <textarea 
                rows="5"
                value={formData.description}
                onChange={e => setFormData({...formData, description: e.target.value})}
                placeholder="Descreva detalhadamente o fato narrado..."
                className="w-full bg-[#111] border border-gray-800 rounded-lg p-3 text-sm text-gray-200 outline-none focus:border-red-500 custom-scrollbar"
              />
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-2">
                Nível de Sigilo
              </label>
              <select 
                value={formData.confidentiality_level}
                onChange={e => setFormData({...formData, confidentiality_level: e.target.value})}
                className="w-full bg-[#111] border border-gray-800 rounded-lg p-3 text-sm text-gray-200 outline-none focus:border-red-500"
              >
                <option value="Comum">Comum (Visível p/ Corregedoria)</option>
                <option value="Restrito">Restrito</option>
                <option value="Sigiloso">Sigiloso (Oculta nomes)</option>
                <option value="Altamente Sigiloso">Altamente Sigiloso (Só Cmt e Encarregado)</option>
              </select>
            </div>
            
            <div>
              <label className="block text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-2">
                Prioridade
              </label>
              <select 
                value={formData.priority}
                onChange={e => setFormData({...formData, priority: e.target.value})}
                className="w-full bg-[#111] border border-gray-800 rounded-lg p-3 text-sm text-gray-200 outline-none focus:border-red-500"
              >
                <option value="Baixa">Baixa</option>
                <option value="Normal">Normal</option>
                <option value="Alta">Alta</option>
                <option value="Urgente">Urgente / Flagrante</option>
              </select>
            </div>
          </div>
        </div>

        {/* Bloco 2: Envolvidos */}
        <div className="bg-[#0a0a0a] border border-gray-800 rounded-xl p-6 shadow-lg relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-choque-yellow"></div>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-sm font-black text-white uppercase tracking-widest flex items-center gap-2">
              <MdGroup className="text-choque-yellow text-lg" /> Envolvidos
            </h2>
            <div className="flex gap-2">
              <button 
                type="button"
                onClick={() => { setSelectorType('Investigado'); setShowPersonSelector(true); }}
                className="text-[10px] uppercase font-bold tracking-widest px-3 py-1 bg-[#111] border border-gray-700 text-gray-300 rounded hover:bg-gray-800 transition-colors"
              >
                + Investigado
              </button>
              <button 
                type="button"
                onClick={() => { setSelectorType('Testemunha'); setShowPersonSelector(true); }}
                className="text-[10px] uppercase font-bold tracking-widest px-3 py-1 bg-[#111] border border-gray-700 text-gray-300 rounded hover:bg-gray-800 transition-colors"
              >
                + Testemunha
              </button>
              <button 
                type="button"
                onClick={() => { setSelectorType('Vítima'); setShowPersonSelector(true); }}
                className="text-[10px] uppercase font-bold tracking-widest px-3 py-1 bg-[#111] border border-gray-700 text-gray-300 rounded hover:bg-gray-800 transition-colors"
              >
                + Vítima
              </button>
            </div>
          </div>

          {showPersonSelector && (
            <div className="mb-6 animate-fadeIn">
              <PersonSelector 
                involvementType={selectorType} 
                onSelect={handleAddPerson} 
                onCancel={() => setShowPersonSelector(false)} 
              />
            </div>
          )}

          {people.length === 0 ? (
             <p className="text-xs text-gray-500 text-center py-4 border border-dashed border-gray-800 rounded-lg">
               Nenhum envolvido cadastrado.
             </p>
          ) : (
            <div className="space-y-2">
              {people.map(p => (
                <div key={p.localId} className="flex justify-between items-center p-3 bg-[#111] border border-gray-800 rounded-lg">
                  <div>
                    <span className="text-[10px] uppercase tracking-widest font-bold text-choque-yellow mr-3">[{p.involvement_type}]</span>
                    <span className="text-sm font-bold text-gray-200">{p.name}</span>
                    <p className="text-[10px] text-gray-500 font-mono mt-1">{p.role_description} {p.document ? `| ${p.document}` : ''}</p>
                  </div>
                  <button type="button" onClick={() => handleRemovePerson(p.localId)} className="text-gray-500 hover:text-red-500 text-xs uppercase font-bold px-2 py-1">
                    Remover
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bloco 3: Evidências Iniciais */}
        <div className="bg-[#0a0a0a] border border-gray-800 rounded-xl p-6 shadow-lg relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-army-green"></div>
          <h2 className="text-sm font-black text-white uppercase tracking-widest flex items-center gap-2 mb-6">
            <MdCloudUpload className="text-army-green text-lg" /> Evidências / Provas
          </h2>
          
          <EvidenceUploader onUploadComplete={handleEvidenceUpload} isSigiloso={formData.confidentiality_level.includes('Sigiloso')} />
          
          {evidenceList.length > 0 && (
            <p className="text-xs font-mono text-army-green mt-4 text-right">
              {evidenceList.length} prova(s) anexada(s) prontas para envio.
            </p>
          )}
        </div>

        <div className="flex justify-end pt-4">
          <button 
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 px-8 py-4 bg-red-900 text-white rounded-xl font-black uppercase tracking-[0.2em] hover:bg-red-800 disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_20px_rgba(153,27,27,0.3)] transition-all transform hover:scale-105 active:scale-95"
          >
            {loading ? 'Instaurando...' : <><MdSave className="text-xl" /> Instaurar Procedimento</>}
          </button>
        </div>

      </form>
    </div>
  );
}
