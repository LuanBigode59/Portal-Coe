import { useState, useEffect } from 'react';
import { MdWarning, MdSearch, MdDownload, MdVisibility, MdPictureAsPdf, MdVideocam, MdImage } from 'react-icons/md';
import { supabase } from '../../../supabaseClient';
import { useNavigate } from 'react-router-dom';

export default function CorregedoriaProvas() {
  const navigate = useNavigate();
  const [evidence, setEvidence] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchEvidence();
  }, []);

  const fetchEvidence = async () => {
    try {
      const { data, error } = await supabase
        .from('internal_affairs_evidence')
        .select(`
          id, title, category, file_size, file_hash, created_at, confidentiality_level,
          case:internal_affairs_cases(id, number, title),
          uploader:profiles!internal_affairs_evidence_created_by_fkey(nome, patente)
        `)
        .is('deleted_at', null)
        .order('created_at', { ascending: false });
        
      if (error) throw error;
      setEvidence(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filteredEvidence = evidence.filter(ev => {
    const term = search.toLowerCase();
    return ev.title.toLowerCase().includes(term) || 
           (ev.file_hash && ev.file_hash.toLowerCase().includes(term)) ||
           (ev.case?.number && ev.case.number.toLowerCase().includes(term));
  });

  return (
    <div className="animate-fadeIn pb-10">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-black text-white uppercase tracking-widest flex items-center gap-3">
            <MdWarning className="text-red-600" /> Central de Provas
          </h1>
          <p className="text-xs text-gray-500 mt-1 uppercase tracking-widest font-mono">
            Auditoria, Cadeia de Custódia e Mídias
          </p>
        </div>
        
        <button 
          onClick={() => alert("Para anexar uma prova, acesse um Processo > Aba Provas e Mídias")}
          className="bg-[#111] border border-gray-700 text-gray-300 px-4 py-2 rounded text-[10px] font-bold uppercase tracking-widest hover:bg-gray-800 transition-colors"
        >
          Anexar Prova (Via Processo)
        </button>
      </div>

      <div className="bg-[#0a0a0a] border border-gray-800 rounded-xl p-6 mb-6">
        <div className="relative">
          <MdSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 text-xl" />
          <input
            type="text"
            placeholder="Buscar por título da prova, HASH ou número do processo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#111] border border-gray-800 text-white text-sm rounded-lg pl-12 pr-4 py-3 focus:outline-none focus:border-red-900 transition-colors"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {loading ? (
          <div className="col-span-full p-10 text-center text-gray-500 text-xs">Carregando provas...</div>
        ) : filteredEvidence.length === 0 ? (
          <div className="col-span-full p-10 text-center text-gray-500 text-xs">Nenhuma evidência encontrada.</div>
        ) : (
          filteredEvidence.map(ev => (
            <div key={ev.id} className="flex flex-col bg-[#111] border border-gray-800 rounded-lg overflow-hidden group hover:border-gray-600 transition-colors">
              <div className="p-4 flex items-start gap-4">
                <div className={`text-4xl ${ev.category === 'Documento' ? 'text-red-400' : ev.category === 'Vídeo' ? 'text-purple-400' : 'text-blue-400'}`}>
                  {ev.category === 'Documento' ? <MdPictureAsPdf /> : ev.category === 'Vídeo' ? <MdVideocam /> : <MdImage />}
                </div>
                <div className="flex-1 overflow-hidden">
                  <p className="text-sm font-bold text-gray-300 truncate" title={ev.title}>{ev.title}</p>
                  <p className="text-[10px] text-gray-500 uppercase tracking-widest mt-1">
                    {(ev.file_size / 1024 / 1024).toFixed(2)} MB • {ev.category}
                  </p>
                  {ev.confidentiality_level && ev.confidentiality_level !== 'Comum' && (
                    <span className="inline-block mt-1 bg-red-900/30 text-red-500 text-[8px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded border border-red-900/50">
                      {ev.confidentiality_level}
                    </span>
                  )}
                </div>
              </div>
              <div className="px-4 py-2 bg-[#050505] border-t border-gray-800 text-[9px] text-gray-500 font-mono truncate" title={ev.file_hash}>
                HASH: {ev.file_hash || 'Sem Hash'}
              </div>
              <div className="p-4 border-t border-gray-800 flex items-center justify-between">
                <div>
                  <p className="text-[9px] text-gray-600 font-bold uppercase tracking-widest">Processo Vinculado</p>
                  <button 
                    onClick={() => navigate(`/admin/corregedoria/procedimentos/${ev.case?.id}`)}
                    className="text-xs font-black text-red-500 hover:text-red-400 mt-0.5 transition-colors"
                  >
                    {ev.case?.number || 'Ver Processo'}
                  </button>
                </div>
                <div className="flex gap-2">
                  <button className="text-gray-500 hover:text-white p-1" title="Baixar Arquivo">
                    <MdDownload className="text-lg" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
