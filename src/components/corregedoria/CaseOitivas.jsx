import { useState, useEffect } from 'react';
import { MdEventAvailable, MdCheckCircle, MdCancel, MdPerson, MdAdd } from 'react-icons/md';
import { supabase } from '../../supabaseClient';
import { useAuth } from '../../contexts/AuthContext';

export default function CaseOitivas({ caseId, pessoas }) {
  const { user } = useAuth();
  const [statements, setStatements] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Form State
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    person_id: '',
    scheduled_at: '',
    location: '',
  });

  useEffect(() => {
    fetchStatements();
  }, [caseId]);

  const fetchStatements = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('internal_affairs_statements')
        .select(`
          id, scheduled_at, location, status,
          person:internal_affairs_people(name, role_description),
          conductor:profiles!internal_affairs_statements_conducted_by_fkey(nome, patente)
        `)
        .eq('case_id', caseId)
        .order('scheduled_at', { ascending: true });

      if (error) throw error;
      setStatements(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSchedule = async (e) => {
    e.preventDefault();
    if (!formData.person_id || !formData.scheduled_at) return;

    try {
      setSubmitting(true);
      const { error } = await supabase.from('internal_affairs_statements').insert({
        case_id: caseId,
        person_id: formData.person_id,
        scheduled_at: formData.scheduled_at,
        location: formData.location || 'Sede da Corregedoria',
        status: 'Agendado',
        conducted_by: user.id
      });

      if (error) throw error;
      
      // Add timeline event
      const personName = pessoas.find(p => p.person.id === formData.person_id)?.person.name || 'uma pessoa';
      await supabase.from('internal_affairs_movements').insert({
        case_id: caseId,
        user_id: user.id,
        type: 'Oitiva Agendada',
        description: `Oitiva agendada para ${personName} em ${new Date(formData.scheduled_at).toLocaleString('pt-BR')}.`
      });

      setFormData({ person_id: '', scheduled_at: '', location: '' });
      setShowForm(false);
      fetchStatements();
    } catch (err) {
      console.error(err);
      alert('Erro ao agendar oitiva: ' + (err.message || JSON.stringify(err)));
    } finally {
      setSubmitting(false);
    }
  };

  const updateStatus = async (id, status) => {
    try {
      const { error } = await supabase
        .from('internal_affairs_statements')
        .update({ status })
        .eq('id', id);
        
      if (error) throw error;
      fetchStatements();
    } catch (err) {
      console.error(err);
      alert('Erro ao atualizar status.');
    }
  };

  return (
    <div className="animate-fadeIn">
      <div className="flex items-center justify-between border-b border-gray-800 pb-4 mb-6">
        <h3 className="text-xs font-black text-white uppercase tracking-widest">Oitivas e Interrogatórios</h3>
        <button 
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-red-500 border border-red-900/50 px-3 py-1.5 rounded hover:bg-red-900/20"
        >
          {showForm ? <MdCancel className="text-base" /> : <MdAdd className="text-base" />} 
          {showForm ? 'Cancelar' : 'Agendar Oitiva'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSchedule} className="bg-[#111] p-5 rounded-lg border border-gray-800 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">Pessoa a ser ouvida *</label>
              <select
                required
                value={formData.person_id}
                onChange={e => setFormData({ ...formData, person_id: e.target.value })}
                className="w-full bg-[#1a1a1a] border border-gray-700 rounded p-2 text-sm text-gray-300 outline-none focus:border-red-900"
              >
                <option value="">Selecione...</option>
                {pessoas.map(p => (
                  <option key={p.person?.id} value={p.person?.id}>
                    {p.person?.name} ({p.involvement_type})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">Data e Hora *</label>
              <input
                type="datetime-local"
                required
                value={formData.scheduled_at}
                onChange={e => setFormData({ ...formData, scheduled_at: e.target.value })}
                className="w-full bg-[#1a1a1a] border border-gray-700 rounded p-2 text-sm text-gray-300 outline-none focus:border-red-900"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">Local</label>
              <input
                type="text"
                placeholder="Sede da Corregedoria, Sala 2..."
                value={formData.location}
                onChange={e => setFormData({ ...formData, location: e.target.value })}
                className="w-full bg-[#1a1a1a] border border-gray-700 rounded p-2 text-sm text-gray-300 outline-none focus:border-red-900"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="bg-red-900 text-white px-4 py-2 rounded text-[10px] font-bold uppercase tracking-widest hover:bg-red-800 transition-colors disabled:opacity-50"
            >
              {submitting ? 'Agendando...' : 'Confirmar Agendamento'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="text-center py-8 text-gray-500 text-xs">Carregando oitivas...</div>
      ) : statements.length === 0 ? (
        <div className="text-center py-8 border border-dashed border-gray-800 rounded-lg">
          <p className="text-xs text-gray-500 italic">Nenhuma oitiva agendada para este procedimento.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {statements.map(stmt => (
            <div key={stmt.id} className="bg-[#111] border border-gray-800 rounded-lg p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="flex items-center gap-3">
                <div className="bg-gray-800 p-2 rounded-full text-gray-400">
                  <MdPerson className="text-xl" />
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-200">{stmt.person?.name}</p>
                  <p className="text-[10px] text-gray-500 uppercase tracking-widest flex items-center gap-2">
                    <MdEventAvailable /> {new Date(stmt.scheduled_at).toLocaleString('pt-BR')}
                    <span>•</span> {stmt.location}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                <span className={`px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest ${
                  stmt.status === 'Agendado' ? 'bg-choque-yellow/20 text-choque-yellow border border-choque-yellow/30' :
                  stmt.status === 'Concluído' ? 'bg-army-green/20 text-army-green border border-army-green/30' :
                  stmt.status === 'Cancelado' ? 'bg-red-900/20 text-red-500 border border-red-900/50' :
                  'bg-gray-800 text-gray-400'
                }`}>
                  {stmt.status}
                </span>

                {stmt.status === 'Agendado' && (
                  <div className="flex gap-2">
                    <button 
                      onClick={() => updateStatus(stmt.id, 'Concluído')}
                      className="p-1.5 rounded bg-army-green/10 text-army-green hover:bg-army-green/20 transition-colors"
                      title="Marcar como Concluído"
                    >
                      <MdCheckCircle className="text-lg" />
                    </button>
                    <button 
                      onClick={() => updateStatus(stmt.id, 'Cancelado')}
                      className="p-1.5 rounded bg-red-900/10 text-red-500 hover:bg-red-900/20 transition-colors"
                      title="Cancelar Oitiva"
                    >
                      <MdCancel className="text-lg" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
