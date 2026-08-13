import { useState, useEffect } from 'react';
import { MdGavel, MdSearch, MdEventAvailable, MdVisibility } from 'react-icons/md';
import { supabase } from '../../../supabaseClient';
import { useNavigate } from 'react-router-dom';

export default function CorregedoriaDepoimentos() {
  const navigate = useNavigate();
  const [statements, setStatements] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStatements();
  }, []);

  const fetchStatements = async () => {
    try {
      const { data, error } = await supabase
        .from('internal_affairs_statements')
        .select(`
          id, scheduled_at, location, status,
          case:internal_affairs_cases(id, number, title),
          person:internal_affairs_people(name, role_description),
          conductor:profiles!internal_affairs_statements_conducted_by_fkey(nome, patente)
        `)
        .order('scheduled_at', { ascending: true });
        
      if (error) throw error;
      setStatements(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fadeIn pb-10">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-black text-white uppercase tracking-widest flex items-center gap-3">
            <MdGavel className="text-red-600" /> Central de Depoimentos
          </h1>
          <p className="text-xs text-gray-500 mt-1 uppercase tracking-widest font-mono">
            Agenda e histórico de oitivas e interrogatórios
          </p>
        </div>
        
        <button 
          onClick={() => alert("Para agendar um depoimento, acesse os Detalhes do Processo e vá na Aba Oitivas.")}
          className="bg-red-900 text-white px-4 py-2 rounded text-[10px] font-bold uppercase tracking-widest hover:bg-red-800 transition-colors flex items-center gap-2"
        >
          <MdEventAvailable className="text-base" /> Agendar Oitiva
        </button>
      </div>

      <div className="bg-[#0a0a0a] border border-gray-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-gray-500 text-xs">Carregando depoimentos...</div>
        ) : statements.length === 0 ? (
          <div className="p-10 text-center text-gray-500 text-xs">Nenhum depoimento agendado ou realizado.</div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#111] border-b border-gray-800">
                <th className="p-4 text-[9px] text-gray-500 font-black uppercase tracking-widest">Processo</th>
                <th className="p-4 text-[9px] text-gray-500 font-black uppercase tracking-widest">Pessoa Ouvida</th>
                <th className="p-4 text-[9px] text-gray-500 font-black uppercase tracking-widest">Data / Hora</th>
                <th className="p-4 text-[9px] text-gray-500 font-black uppercase tracking-widest">Status</th>
                <th className="p-4 text-[9px] text-gray-500 font-black uppercase tracking-widest text-center">Ações</th>
              </tr>
            </thead>
            <tbody>
              {statements.map(stmt => (
                <tr key={stmt.id} className="border-b border-gray-900 hover:bg-white/5 transition-colors group">
                  <td className="p-4">
                    <p className="text-xs font-black text-white">{stmt.case?.number}</p>
                    <p className="text-[10px] text-gray-500 truncate max-w-[200px]">{stmt.case?.title}</p>
                  </td>
                  <td className="p-4">
                    <p className="text-xs font-bold text-gray-300">{stmt.person?.name}</p>
                    <p className="text-[10px] text-gray-600">{stmt.person?.role_description}</p>
                  </td>
                  <td className="p-4">
                    <p className="text-[11px] text-gray-300 font-mono">
                      {stmt.scheduled_at ? new Date(stmt.scheduled_at).toLocaleString('pt-BR') : 'A Definir'}
                    </p>
                    <p className="text-[10px] text-gray-500">{stmt.location || 'Sem local'}</p>
                  </td>
                  <td className="p-4">
                    <span className={`inline-block px-2 py-1 rounded text-[8px] font-black uppercase tracking-widest ${
                      stmt.status === 'Agendado' ? 'bg-choque-yellow/20 text-choque-yellow' :
                      stmt.status === 'Concluído' ? 'bg-army-green/20 text-army-green' :
                      'bg-gray-800 text-gray-400'
                    }`}>
                      {stmt.status}
                    </span>
                  </td>
                  <td className="p-4 text-center">
                    <button 
                      onClick={() => navigate(`/admin/corregedoria/procedimentos/${stmt.case?.id}`)}
                      className="p-2 text-gray-500 hover:text-white transition-colors"
                      title="Ver Processo"
                    >
                      <MdVisibility className="text-lg" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
