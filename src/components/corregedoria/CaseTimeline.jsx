import { MdOutlineCircle, MdOutlineCheckCircle, MdOutlineErrorOutline } from 'react-icons/md';

export default function CaseTimeline({ movements }) {
  if (!movements || movements.length === 0) {
    return <p className="text-xs text-gray-500 italic p-4">Nenhuma movimentação registrada.</p>;
  }

  return (
    <div className="relative pl-3 border-l-2 border-red-900/30 space-y-6">
      {movements.map((mov, index) => {
        let Icon = MdOutlineCircle;
        let iconColor = "text-gray-500";
        
        if (mov.type === 'Abertura' || mov.type === 'Provas Adicionadas') {
          Icon = MdOutlineCheckCircle;
          iconColor = "text-army-green";
        }
        if (mov.type === 'Atenção' || mov.type === 'Advertência Aplicada') {
          Icon = MdOutlineErrorOutline;
          iconColor = "text-red-500";
        }

        return (
          <div key={mov.id || index} className="relative">
            <div className={`absolute -left-[23px] top-1 bg-[#111] rounded-full ${iconColor}`}>
              <Icon className="text-xl" />
            </div>
            <div className="pl-6">
              <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3 mb-1">
                <span className="text-xs font-bold text-gray-200 uppercase tracking-widest">{mov.type}</span>
                <span className="text-[10px] text-gray-500 font-mono">
                  {new Date(mov.created_at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                </span>
              </div>
              <p className="text-[11px] text-gray-400 leading-relaxed mb-1">{mov.description}</p>
              
              {mov.user && (
                <p className="text-[9px] text-gray-600 uppercase tracking-widest font-bold">
                  Por: {mov.user.name} ({mov.user.role})
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
