import { useState, useEffect } from 'react';
import { MdSearch, MdFilterList, MdAdd, MdAssignment, MdGavel, MdVisibility } from 'react-icons/md';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '../../../supabaseClient';
import { useAuth } from '../../../contexts/AuthContext';

export default function ProcessosCorregedoria({ filterType }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [processos, setProcessos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProcessos();
  }, [filterType]);

  const fetchProcessos = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('internal_affairs_cases')
        .select(`
          id, number, type, status, created_at, priority, confidentiality_level, title, origin,
          profiles!internal_affairs_cases_assigned_to_fkey (nome, patente)
        `)
        .order('created_at', { ascending: false });
        
      if (filterType === 'arquivados') {
        query = query.eq('status', 'Arquivado');
      }

      const { data, error } = await query;

      if (error) throw error;
      setProcessos(data || []);
    } catch (err) {
      console.error('Erro ao buscar processos:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredProcessos = processos.filter(p => {
    const matchSearch = p.title.toLowerCase().includes(search.toLowerCase()) || 
                        (p.number && p.number.toLowerCase().includes(search.toLowerCase()));
    
    // Se a aba for "arquivados", o status já vem filtrado do backend. Senão, aplicamos o statusFilter local.
    const matchStatus = statusFilter ? p.status === statusFilter : (filterType !== 'arquivados' ? p.status !== 'Arquivado' : true);
    
    return matchSearch && matchStatus;
  });
  
  const getPageTitle = () => {
    if (filterType === 'arquivados') return { title: 'Processos Arquivados', subtitle: 'Histórico e processos encerrados' };
    if (filterType === 'provas') return { title: 'Central de Provas', subtitle: 'Auditoria de evidências e mídias' };
    return { title: 'Processos Disciplinares', subtitle: 'Gerenciamento de IPMs, Sindicâncias e Denúncias' };
  };

  const pageInfo = getPageTitle();

  return (
    <div className="animate-fadeIn pb-10">
      
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-black text-white uppercase tracking-widest flex items-center gap-3">
            <MdAssignment className="text-red-600" /> {pageInfo.title}
          </h1>
          <p className="text-xs text-gray-500 mt-1 uppercase tracking-widest font-mono">
            {pageInfo.subtitle}
          </p>
        </div>
        
        {filterType !== 'arquivados' && (
          <button 
            onClick={() => navigate('/admin/corregedoria/procedimentos/novo', { 
              state: { defaultType: 'Sindicância' } 
            })}
            className="bg-red-900 text-white px-4 py-2 rounded text-[10px] font-bold uppercase tracking-widest hover:bg-red-800 transition-colors flex items-center gap-2"
          >
            <MdAdd className="text-base" /> Novo Processo
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-[#0a0a0a] border border-gray-800 rounded-xl p-4 sm:p-5 mb-8 flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <MdSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 text-xl" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Buscar por número, militar ou responsável..."
            className="w-full pl-12 pr-4 py-3 bg-[#111] border border-gray-800 rounded-lg text-gray-200 text-sm font-medium transition-all duration-300 outline-none focus:border-red-900/50"
          />
        </div>
        <div className="flex gap-4 sm:w-1/3">
          <div className="flex-1 relative">
             <MdFilterList className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 text-lg pointer-events-none" />
             <select 
               value={statusFilter}
               onChange={e => setStatusFilter(e.target.value)}
               className="w-full pl-12 pr-8 py-3 bg-[#111] border border-gray-800 rounded-lg text-gray-400 text-sm appearance-none outline-none focus:border-red-900/50"
             >
               <option value="">Status: Todos</option>
               <option value="Em Andamento">Em Andamento</option>
               <option value="Aguardando Decisão">Aguardando Decisão</option>
               <option value="Decisão Aplicada">Decisão Aplicada</option>
               <option value="Em Fase de Recurso">Em Fase de Recurso</option>
               <option value="Arquivado">Arquivado</option>
             </select>
          </div>
        </div>
      </div>

      {/* Tabela de Processos */}
      <div className="bg-[#0a0a0a] border border-gray-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr>
                <th className="bg-[#111] text-gray-500 font-bold text-[10px] uppercase tracking-widest py-4 px-5 border-b border-gray-800">Número</th>
                <th className="bg-[#111] text-gray-500 font-bold text-[10px] uppercase tracking-widest py-4 px-5 border-b border-gray-800">Tipo</th>
                <th className="bg-[#111] text-gray-500 font-bold text-[10px] uppercase tracking-widest py-4 px-5 border-b border-gray-800">Militar/Envolvido</th>
                <th className="bg-[#111] text-gray-500 font-bold text-[10px] uppercase tracking-widest py-4 px-5 border-b border-gray-800">Responsável</th>
                <th className="bg-[#111] text-gray-500 font-bold text-[10px] uppercase tracking-widest py-4 px-5 border-b border-gray-800">Status</th>
                <th className="bg-[#111] text-gray-500 font-bold text-[10px] uppercase tracking-widest py-4 px-5 border-b border-gray-800 text-right">Ação</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="text-center py-8 text-gray-500 text-xs">Carregando procedimentos...</td>
                </tr>
              ) : filteredProcessos.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center py-8 text-gray-500 text-xs">Nenhum procedimento encontrado.</td>
                </tr>
              ) : filteredProcessos.map((proc) => (
                <tr key={proc.id} className="border-b border-gray-800/50 hover:bg-[#111] transition-colors">
                  <td className="py-4 px-5">
                    <span className="text-xs font-black text-red-400">{proc.number || 'AGUARDANDO Nº'}</span>
                    <br/><span className="text-[9px] text-gray-600 font-mono">
                      {new Date(proc.created_at).toLocaleDateString('pt-BR')}
                    </span>
                  </td>
                  <td className="py-4 px-5">
                    <span className="text-xs text-gray-300 font-bold block">{proc.type}</span>
                    <span className="text-[9px] text-choque-yellow uppercase tracking-widest">{proc.priority}</span>
                  </td>
                  <td className="py-4 px-5 max-w-[200px] truncate">
                    <span className="text-xs text-gray-400" title={proc.title}>{proc.title}</span>
                  </td>
                  <td className="py-4 px-5">
                    <span className="text-xs text-gray-400">{proc.profiles ? `${proc.profiles.patente} ${proc.profiles.nome}` : 'Não Atribuído'}</span>
                  </td>
                  <td className="py-4 px-5">
                    <span className={`inline-block text-[9px] uppercase tracking-widest font-bold px-2 py-1 rounded border ${
                      proc.status.includes('Decisão') ? 'bg-army-green/10 text-army-green border-army-green/30' :
                      proc.status === 'Arquivado' ? 'bg-gray-800 text-gray-400 border-gray-700' :
                      proc.status === 'Rascunho' ? 'bg-choque-yellow/10 text-choque-yellow border-choque-yellow/30' :
                      'bg-red-900/20 text-red-400 border-red-900/50'
                    }`}>
                      {proc.status}
                    </span>
                  </td>
                  <td className="py-4 px-5 text-right">
                    <button 
                      onClick={() => navigate(`/admin/corregedoria/procedimentos/${proc.id}`)}
                      className="inline-flex items-center justify-center p-2 rounded-lg bg-[#1a1a1a] border border-gray-700 text-gray-400 hover:text-white hover:border-red-500 transition-all"
                      title="Visualizar Procedimento"
                    >
                      <MdVisibility className="text-lg" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      
    </div>
  );
}
