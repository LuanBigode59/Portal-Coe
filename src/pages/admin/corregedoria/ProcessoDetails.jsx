import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  MdArrowBack, MdGavel, MdPerson, MdAssignment, MdImage, MdVideocam,
  MdHistory, MdDownload, MdPictureAsPdf, MdOutlineAddBox, MdSecurity, MdGroup, MdDelete
} from 'react-icons/md';
import { supabase } from '../../../supabaseClient';
import { useAuth } from '../../../contexts/AuthContext';
import CaseTimeline from '../../../components/corregedoria/CaseTimeline';
import EvidenceUploader from '../../../components/corregedoria/EvidenceUploader';
import CaseOitivas from '../../../components/corregedoria/CaseOitivas';

export default function ProcessoDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [activeTab, setActiveTab] = useState('detalhes');
  const [processo, setProcesso] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pessoas, setPessoas] = useState([]);
  const [movimentacoes, setMovimentacoes] = useState([]);
  const [evidencias, setEvidencias] = useState([]);

  const fetchDetails = useCallback(async () => {
    try {
      setLoading(true);
      // Fetch Case
      const { data: caseData, error: caseErr } = await supabase
        .from('internal_affairs_cases')
        .select(`
          *,
          responsavel:profiles!internal_affairs_cases_assigned_to_fkey(nome, patente)
        `)
        .eq('id', id)
        .single();
        
      if (caseErr) throw caseErr;
      setProcesso(caseData);

      // Fetch People
      const { data: peopleData } = await supabase
        .from('internal_affairs_case_people')
        .select(`
          involvement_type,
          is_anonymous,
          person:internal_affairs_people(id, name, role_description)
        `)
        .eq('case_id', id);
      setPessoas(peopleData || []);

      // Fetch Movements
      const { data: movData } = await supabase
        .from('internal_affairs_movements')
        .select(`
          *,
          user:profiles(nome, cargo)
        `)
        .eq('case_id', id)
        .order('created_at', { ascending: false });
      
      const formattedMovs = (movData || []).map(m => ({
        id: m.id,
        type: m.type,
        description: m.description,
        created_at: m.created_at,
        user: m.user ? { name: m.user.nome, role: m.user.cargo } : null
      }));
      setMovimentacoes(formattedMovs);

      // Fetch Evidencias
      const { data: evData } = await supabase
        .from('internal_affairs_evidence')
        .select('*')
        .eq('case_id', id)
        .is('deleted_at', null)
        .order('created_at', { ascending: false });
      setEvidencias(evData || []);

    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetails();
  }, [fetchDetails]);

  const handleUploadComplete = async (ev) => {
    try {
      const { error } = await supabase.from('internal_affairs_evidence').insert({
        case_id: id,
        title: ev.title,
        category: ev.category,
        storage_path: ev.storage_path,
        mime_type: ev.mime_type,
        file_size: ev.file_size,
        file_hash: ev.file_hash,
        confidentiality_level: processo?.confidentiality_level || 'Comum',
        created_by: user?.id
      });
      
      if (error) throw error;
      
      // Registrar movimento na linha do tempo
      await supabase.from('internal_affairs_movements').insert({
        case_id: id,
        user_id: user?.id,
        type: 'Nova Prova/Mídia',
        description: `Um arquivo de ${ev.category} foi anexado aos autos.`
      });

      await fetchDetails();
    } catch (err) {
      console.error('Erro ao salvar prova:', err);
      alert('Não foi possível anexar o arquivo ao processo.');
    }
  };

  const handleDeleteCase = async () => {
    if (!window.confirm('TEM CERTEZA ABSOLUTA? Isso irá deletar o processo, pessoas vinculadas, provas e linha do tempo permanentemente.')) {
      return;
    }
    
    try {
      setLoading(true);
      const { error } = await supabase
        .from('internal_affairs_cases')
        .delete()
        .eq('id', id);
        
      if (error) throw error;
      
      alert('Processo deletado com sucesso!');
      navigate('/admin/corregedoria/procedimentos');
    } catch (err) {
      console.error('Erro ao deletar:', err);
      alert('Ocorreu um erro ao deletar o processo.');
      setLoading(false);
    }
  };

  if (loading) return <div className="text-center p-10 text-gray-500 text-sm">Carregando procedimento...</div>;
  if (!processo) return <div className="text-center p-10 text-red-500 font-bold text-sm">Procedimento não encontrado!</div>;

  return (
    <div className="animate-fadeIn pb-10 max-w-5xl mx-auto">
      
      {/* Botão voltar */}
      <button 
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-gray-500 hover:text-red-500 transition-colors mb-6 text-xs font-bold uppercase tracking-widest"
      >
        <MdArrowBack className="text-lg" /> Voltar
      </button>

      {/* Header Processo */}
      <div className="bg-[#0a0a0a] border border-gray-800 rounded-xl p-6 mb-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <MdGavel className="text-9xl text-red-500" />
        </div>
        
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-3xl font-black text-white">{processo.number || 'PROCEDIMENTO SEM NÚMERO'}</h1>
              <span className={`border text-[10px] uppercase tracking-widest font-bold px-2 py-1 rounded ${
                processo.status === 'Em Andamento' ? 'bg-red-900/20 text-red-500 border-red-900/50' :
                'bg-gray-800 text-gray-400 border-gray-700'
              }`}>
                {processo.status}
              </span>
            </div>
            <p className="text-sm text-gray-400 font-bold">{processo.type} | {processo.priority}</p>
          </div>
          
          <div className="flex gap-2">
            <button 
              onClick={handleDeleteCase}
              className="flex items-center gap-2 px-4 py-2 border border-red-900/50 rounded text-[10px] uppercase tracking-widest text-red-500 hover:bg-red-900/20 hover:text-red-400 transition-all"
            >
              <MdDelete className="text-lg" /> Excluir
            </button>
            <button className="flex items-center gap-2 px-4 py-2 border border-gray-700 rounded text-[10px] uppercase tracking-widest text-gray-300 hover:bg-[#111] hover:text-white transition-all">
              <MdPictureAsPdf className="text-lg text-red-400" /> Gerar PDF
            </button>
            <button className="flex items-center gap-2 px-4 py-2 bg-red-900 text-white rounded text-[10px] uppercase tracking-widest font-bold hover:bg-red-800 transition-all">
              Nova Movimentação
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-800 mb-6">
        {[
          { id: 'detalhes', label: 'Autos do Processo', icon: <MdAssignment /> },
          { id: 'midias', label: 'Provas e Mídias', icon: <MdVideocam /> },
          { id: 'oitivas', label: 'Oitivas e Depoimentos', icon: <MdGroup /> },
          { id: 'timeline', label: 'Linha do Tempo', icon: <MdHistory /> },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-6 py-3 text-xs font-bold uppercase tracking-widest border-b-2 transition-colors ${
              activeTab === tab.id 
                ? 'border-red-500 text-red-500' 
                : 'border-transparent text-gray-500 hover:text-gray-300 hover:bg-white/5'
            }`}
          >
            <span className="text-lg">{tab.icon}</span> {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="bg-[#0a0a0a] border border-gray-800 rounded-xl p-6 min-h-[400px]">
        
        {/* DETALHES */}
        {activeTab === 'detalhes' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="p-4 bg-[#111] border border-gray-800 rounded-lg">
                <p className="text-[9px] text-gray-500 uppercase tracking-widest mb-1 font-bold">Título</p>
                <p className="text-sm text-gray-200 font-bold">{processo.title}</p>
              </div>
              <div className="p-4 bg-[#111] border border-gray-800 rounded-lg">
                <p className="text-[9px] text-gray-500 uppercase tracking-widest mb-1 font-bold">Responsável</p>
                <p className="text-sm text-gray-200 font-bold">{processo.responsavel ? `${processo.responsavel.patente} ${processo.responsavel.nome}` : 'Aguardando Designação'}</p>
              </div>
              <div className="p-4 bg-[#111] border border-gray-800 rounded-lg">
                <p className="text-[9px] text-gray-500 uppercase tracking-widest mb-1 font-bold">Data de Abertura</p>
                <p className="text-sm text-gray-200 font-bold font-mono">{new Date(processo.created_at).toLocaleDateString('pt-BR')}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="p-5 bg-[#111] border border-gray-800 rounded-lg">
                <h3 className="text-xs font-black text-white uppercase tracking-widest mb-3 border-b border-gray-800 pb-2">
                  Fato Gerador / Descrição
                </h3>
                <p className="text-sm text-gray-400 leading-relaxed whitespace-pre-wrap">
                  {processo.description}
                </p>
              </div>
              
              <div className="p-5 bg-[#111] border border-gray-800 rounded-lg">
                <h3 className="text-xs font-black text-white uppercase tracking-widest mb-3 border-b border-gray-800 pb-2">
                  Envolvidos
                </h3>
                {pessoas.length === 0 ? (
                  <p className="text-xs text-gray-500 italic">Nenhum envolvido registrado.</p>
                ) : (
                  <ul className="space-y-3">
                    {pessoas.map((p, i) => (
                       <li key={i} className="flex flex-col">
                         <span className="text-[10px] text-choque-yellow font-bold uppercase tracking-widest">{p.involvement_type}</span>
                         <span className="text-sm text-gray-300 font-bold flex items-center gap-2">
                           <MdPerson className="text-gray-500" />
                           {p.is_anonymous ? 'Identidade Oculta (Anônimo)' : p.person?.name}
                         </span>
                         {!p.is_anonymous && p.person?.role_description && (
                           <span className="text-[10px] text-gray-500 ml-6">{p.person.role_description}</span>
                         )}
                       </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}

        {/* MÍDIAS */}
        {activeTab === 'midias' && (
          <div className="animate-fadeIn">
            <div className="flex items-center justify-between border-b border-gray-800 pb-4 mb-6">
              <h3 className="text-xs font-black text-white uppercase tracking-widest">Documentos e Provas</h3>
              <button className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-red-500 border border-red-900/50 px-3 py-1.5 rounded hover:bg-red-900/20">
                <MdOutlineAddBox className="text-base" /> Anexar Arquivo
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              {evidencias.length === 0 ? (
                <div className="col-span-full py-8 text-center border border-dashed border-gray-800 rounded-lg">
                  <p className="text-xs text-gray-500 italic">Nenhuma prova anexada aos autos.</p>
                </div>
              ) : evidencias.map(anexo => (
                <div key={anexo.id} className="flex items-center gap-4 p-4 bg-[#111] border border-gray-800 rounded-lg group hover:border-gray-600 transition-colors">
                  <div className={`text-3xl ${anexo.category === 'Documento' ? 'text-red-400' : anexo.category === 'Vídeo' ? 'text-purple-400' : 'text-blue-400'}`}>
                    {anexo.category === 'Documento' ? <MdPictureAsPdf /> : anexo.category === 'Vídeo' ? <MdVideocam /> : <MdImage />}
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <p className="text-sm font-bold text-gray-300 truncate" title={anexo.title}>{anexo.title}</p>
                    <p className="text-[10px] text-gray-500 uppercase tracking-widest">
                      {(anexo.file_size / 1024 / 1024).toFixed(2)} MB • {anexo.category}
                    </p>
                    <p className="text-[8px] text-gray-600 font-mono truncate mt-0.5">HASH: {anexo.file_hash}</p>
                  </div>
                  <button className="text-gray-500 hover:text-white p-2" title="Baixar Arquivo">
                    <MdDownload className="text-xl" />
                  </button>
                </div>
              ))}
            </div>

            <div className="mt-8 border-t border-gray-800 pt-6">
               <EvidenceUploader onUploadComplete={handleUploadComplete} isSigiloso={processo.confidentiality_level.includes('Sigiloso')} />
            </div>
          </div>
        )}

        {/* OITIVAS */}
        {activeTab === 'oitivas' && (
          <div className="animate-fadeIn">
            <CaseOitivas caseId={id} pessoas={pessoas} />
          </div>
        )}

        {/* TIMELINE */}
        {activeTab === 'timeline' && (
          <div className="animate-fadeIn p-4">
             <CaseTimeline movements={movimentacoes} />
          </div>
        )}

      </div>
    </div>
  );
}
