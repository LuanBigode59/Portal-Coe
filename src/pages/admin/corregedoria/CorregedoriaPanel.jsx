import { useState, useEffect } from 'react';
import { MdAssignment, MdGavel, MdWarning, MdBlock, MdSearch, MdTrendingUp, MdHistory } from 'react-icons/md';
import { GiScales } from 'react-icons/gi';
import { supabase } from '../../../supabaseClient';
import { useNavigate } from 'react-router-dom';

export default function CorregedoriaPanel() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    emAndamento: 0,
    concluidos: 0,
    denuncias: 0,
    advertencias: 0
  });

  const [recentMovements, setRecentMovements] = useState([]);
  const [alertas, setAlertas] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        // Fetch KPIs
        const { data: casesData } = await supabase.from('internal_affairs_cases').select('status, type, origin, created_at');
        
        if (casesData) {
          const emAndamento = casesData.filter(c => c.status === 'Em Andamento' || c.status === 'Em Fase de Recurso').length;
          const concluidos = casesData.filter(c => c.status === 'Arquivado' || c.status === 'Decisão Aplicada').length;
          const denunciasCount = casesData.filter(c => c.origin === 'Denúncia Anônima' && (c.status === 'Em Andamento' || c.status === 'Aguardando Decisão')).length;
          const advertencias = casesData.filter(c => c.status === 'Decisão Aplicada').length;

          setStats({ emAndamento, concluidos, denuncias: denunciasCount, advertencias });

          // Gerar Alertas Dinâmicos
          const novosAlertas = [];
          
          // 1. Processos Antigos
          const thirtyDaysAgo = new Date();
          thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
          
          const atrasados = casesData.filter(c => 
            (c.status === 'Em Andamento') && 
            new Date(c.created_at) < thirtyDaysAgo
          );
          
          if (atrasados.length > 0) {
            novosAlertas.push({
              id: 'prazos',
              tipo: 'erro',
              titulo: 'Prazos Vencendo',
              mensagem: `Existem ${atrasados.length} processo(s) em andamento abertos há mais de 30 dias.`
            });
          }

          // 2. Volume de Denúncias Ativas
          if (denunciasCount > 5) {
            novosAlertas.push({
              id: 'denuncias',
              tipo: 'aviso',
              titulo: 'Acúmulo de Denúncias',
              mensagem: `Há um alto volume (${denunciasCount}) de denúncias ativas necessitando de triagem ou apuração.`
            });
          }

          if (novosAlertas.length === 0) {
            novosAlertas.push({
              id: 'ok',
              tipo: 'ok',
              titulo: 'Tudo Regular',
              mensagem: 'Nenhum alerta crítico de prazos ou volume no momento.'
            });
          }
          
          setAlertas(novosAlertas);
        }

        // Fetch Recent Activity
        const { data: movData } = await supabase
          .from('internal_affairs_movements')
          .select(`
            id,
            type,
            description,
            created_at,
            case:internal_affairs_cases(number, status)
          `)
          .order('created_at', { ascending: false })
          .limit(5);

        if (movData) {
          setRecentMovements(movData);
        }
      } catch (err) {
        console.error("Error loading dashboard data:", err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchDashboardData();
  }, []);

  return (
    <div className="animate-fadeIn pb-10">
      
      {/* Header */}
      <div className="mb-8 border-b border-red-900/30 pb-4">
        <h1 className="text-2xl font-black text-white uppercase tracking-widest flex items-center gap-3">
          <GiScales className="text-red-600" /> Painel Geral
        </h1>
        <p className="text-xs text-gray-500 mt-1 uppercase tracking-widest font-mono">
          Visão Executiva de Justiça e Disciplina
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Processos em Andamento', value: stats.emAndamento, icon: <MdAssignment />, color: 'text-red-500', border: 'border-red-900/50' },
          { label: 'Denúncias Pendentes', value: stats.denuncias, icon: <MdWarning />, color: 'text-choque-yellow', border: 'border-choque-yellow/50' },
          { label: 'Processos Concluídos', value: stats.concluidos, icon: <MdSearch />, color: 'text-army-green-light', border: 'border-army-green/50' },
          { label: 'Advertências Aplicadas', value: stats.advertencias, icon: <MdGavel />, color: 'text-gray-400', border: 'border-gray-700' },
        ].map((stat, i) => (
          <div key={i} className={`bg-[#0a0a0a] border ${stat.border} p-5 rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.5)] animate-fadeInUp`} style={{ animationDelay: `${i * 0.1}s`, animationFillMode: 'both' }}>
            <div className={`text-2xl mb-3 ${stat.color}`}>{stat.icon}</div>
            <p className={`text-3xl font-black ${stat.color}`}>{stat.value}</p>
            <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Two columns: Atividades Recentes & Gráficos/Avisos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Atividades Recentes */}
        <div className="lg:col-span-2 bg-[#0a0a0a] border border-gray-800 rounded-xl p-5">
          <h2 className="text-xs font-black text-white uppercase tracking-widest mb-4 flex items-center gap-2 border-b border-gray-800 pb-2">
            <MdHistory className="text-red-600" /> Movimentações Recentes
          </h2>
          
          <div className="space-y-4">
            {loading ? (
              <p className="text-xs text-gray-500 py-4">Carregando atividades...</p>
            ) : recentMovements.length === 0 ? (
              <p className="text-xs text-gray-500 py-4">Nenhuma movimentação registrada.</p>
            ) : recentMovements.map((mov, i) => (
              <div key={mov.id || i} className="flex gap-4 items-start border-l-2 border-red-900/50 pl-3">
                <div className="flex-1">
                  <div className="flex justify-between items-start mb-1">
                    <span className="text-xs font-black text-red-400">{mov.case?.number || 'Novo Processo'}</span>
                    <span className="text-[9px] text-gray-600 font-mono">
                      {new Date(mov.created_at).toLocaleString('pt-BR')}
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-300 leading-relaxed font-bold">{mov.type}</p>
                  <p className="text-[10px] text-gray-500 leading-relaxed mb-1">{mov.description}</p>
                  <span className="inline-block mt-1 text-[8px] uppercase tracking-widest font-bold text-gray-500 bg-gray-900 px-2 py-0.5 rounded border border-gray-800">
                    {mov.case?.status || 'Registrado'}
                  </span>
                </div>
              </div>
            ))}
          </div>
          
          <button 
            onClick={() => navigate('/admin/corregedoria/procedimentos')}
            className="w-full mt-5 py-2 border border-red-900/30 text-red-500 text-[10px] uppercase tracking-widest font-bold hover:bg-red-900/10 transition-colors rounded"
          >
            Ver Processos
          </button>
        </div>

        {/* Alertas Internos */}
        <div className="bg-[#0a0a0a] border border-gray-800 rounded-xl p-5">
           <h2 className="text-xs font-black text-white uppercase tracking-widest mb-4 flex items-center gap-2 border-b border-gray-800 pb-2">
            <MdBlock className="text-red-600" /> Alertas Disciplinares
          </h2>

          <div className="space-y-3">
            {alertas.map(alerta => {
              let bgClass = "bg-gray-900/30 border-gray-800";
              let titleClass = "text-gray-400";
              
              if (alerta.tipo === 'erro') {
                bgClass = "bg-red-950/30 border-red-900/50";
                titleClass = "text-red-400";
              } else if (alerta.tipo === 'aviso') {
                bgClass = "bg-choque-yellow/10 border-choque-yellow/30";
                titleClass = "text-choque-yellow";
              } else if (alerta.tipo === 'ok') {
                bgClass = "bg-army-green/10 border-army-green/30";
                titleClass = "text-army-green";
              }

              return (
                <div key={alerta.id} className={`border p-3 rounded ${bgClass}`}>
                  <h3 className={`text-[10px] font-black uppercase tracking-widest mb-1 ${titleClass}`}>
                    {alerta.titulo}
                  </h3>
                  <p className="text-[10px] text-gray-400">{alerta.mensagem}</p>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
}
