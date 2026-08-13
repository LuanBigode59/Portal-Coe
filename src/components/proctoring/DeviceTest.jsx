import { useState, useEffect, useRef } from 'react';
import { MdCheckCircle, MdCancel, MdMic, MdScreenShare, MdWarning } from 'react-icons/md';

export default function DeviceTest({ 
  requireMicrophone, 
  requireScreenShare, 
  onTestComplete 
}) {
  const [micOk, setMicOk] = useState(null);
  const [screenOk, setScreenOk] = useState(null);
  const [termsAccepted, setTermsAccepted] = useState(false);

  const testMic = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: false, 
        audio: requireMicrophone 
      });
      if (requireMicrophone) setMicOk(true);
      
      // Stop the mic stream immediately after testing
      stream.getTracks().forEach(track => track.stop());
    } catch (err) {
      console.error("Mic test failed:", err);
      if (requireMicrophone) setMicOk(false);
    }
  };

  const testScreenShare = async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      setScreenOk(true);
      // Immediately stop it, just testing permissions
      stream.getTracks().forEach(track => track.stop());
    } catch (err) {
      console.error("Screen share test failed:", err);
      setScreenOk(false);
    }
  };

  const checkCompletion = () => {
    const isMicReady = !requireMicrophone || micOk === true;
    const isScreenReady = !requireScreenShare || screenOk === true;
    
    if (isMicReady && isScreenReady && termsAccepted) {
      onTestComplete(true);
    } else {
      onTestComplete(false);
    }
  };

  useEffect(() => {
    checkCompletion();
  }, [micOk, screenOk, termsAccepted]);

  return (
    <div className="bg-[#111] p-6 rounded-xl border border-gray-800 space-y-6">
      <h3 className="text-lg font-bold text-white uppercase tracking-widest border-b border-gray-800 pb-2">Checklist de Dispositivos</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">

          {requireMicrophone && (
            <div className="flex items-center justify-between p-3 rounded-lg bg-mil-black border border-gray-800">
              <div className="flex items-center gap-3">
                <MdMic className="text-xl text-gray-400" />
                <div>
                  <p className="text-sm font-bold text-white">Microfone</p>
                  <p className="text-xs text-gray-500">Obrigatório</p>
                </div>
              </div>
              <div>
                {micOk === null ? (
                  <button onClick={testMic} className="btn-gold text-xs !py-1 !px-3">Testar</button>
                ) : micOk ? (
                  <MdCheckCircle className="text-2xl text-green-500" />
                ) : (
                  <MdCancel className="text-2xl text-red-500" />
                )}
              </div>
            </div>
          )}

          {requireScreenShare && (
            <div className="flex items-center justify-between p-3 rounded-lg bg-mil-black border border-gray-800">
              <div className="flex items-center gap-3">
                <MdScreenShare className="text-xl text-gray-400" />
                <div>
                  <p className="text-sm font-bold text-white">Compartilhar Tela</p>
                  <p className="text-xs text-gray-500">Obrigatório</p>
                </div>
              </div>
              <div>
                {screenOk === null ? (
                  <button onClick={testScreenShare} className="btn-gold text-xs !py-1 !px-3">Testar</button>
                ) : screenOk ? (
                  <MdCheckCircle className="text-2xl text-green-500" />
                ) : (
                  <MdCancel className="text-2xl text-red-500" />
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="bg-orange-500/10 border border-orange-500/30 p-4 rounded-lg mt-6">
        <h4 className="flex items-center gap-2 text-orange-400 font-bold text-sm mb-2"><MdWarning /> Termo de Responsabilidade</h4>
        <div className="text-xs text-gray-300 space-y-2 mb-4">
          <p>Ao solicitar autorização, você concorda que:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>A avaliação será supervisionada em tempo real por um instrutor.</li>
            <li>O compartilhamento de microfone e tela devem permanecer ativos durante todo o tempo.</li>
            <li>Interrupções na conexão ou saída da página (troca de abas) serão registradas e poderão invalidar sua tentativa.</li>
            <li>O instrutor responsável tem autonomia para pausar ou cancelar sua sessão caso identifique irregularidades.</li>
          </ul>
        </div>
        <label className="flex items-start gap-3 cursor-pointer">
          <input 
            type="checkbox" 
            checked={termsAccepted} 
            onChange={(e) => setTermsAccepted(e.target.checked)} 
            className="mt-1 accent-gold w-4 h-4" 
          />
          <span className="text-sm font-bold text-white">
            Li e aceito os termos para a realização desta sessão supervisionada.
          </span>
        </label>
      </div>

    </div>
  );
}
