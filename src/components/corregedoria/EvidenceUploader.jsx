import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { MdCloudUpload, MdClose, MdCheckCircle, MdError, MdLock } from 'react-icons/md';

// Utilitário para gerar SHA-256 no Frontend
const generateHash = async (file) => {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
};

export default function EvidenceUploader({ onUploadComplete, isSigiloso = false }) {
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);

  const onDrop = useCallback(async (acceptedFiles) => {
    const newFiles = await Promise.all(acceptedFiles.map(async file => {
      const hash = await generateHash(file);
      return {
        file,
        name: file.name,
        size: file.size,
        type: file.type,
        hash,
        progress: 0,
        status: 'pending', // pending, uploading, success, error
        category: getCategoryFromMime(file.type)
      };
    }));
    
    setFiles(prev => [...prev, ...newFiles]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    maxSize: 104857600, // 100MB
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.webp'],
      'application/pdf': ['.pdf'],
      'video/*': ['.mp4', '.webm'],
      'audio/*': ['.mp3', '.wav']
    }
  });

  const getCategoryFromMime = (mime) => {
    if (mime.startsWith('image/')) return 'Imagem';
    if (mime.startsWith('video/')) return 'Vídeo';
    if (mime.startsWith('audio/')) return 'Áudio';
    if (mime === 'application/pdf') return 'Documento';
    return 'Outro';
  };

  const removeFile = (index) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    setUploading(true);
    // Simulação do Upload (No mundo real, usa supabase.storage.from('internal-affairs-evidence').upload(...))
    
    for (let i = 0; i < files.length; i++) {
      if (files[i].status === 'success') continue;
      
      // Update progress
      setFiles(prev => {
        const newFiles = [...prev];
        newFiles[i].status = 'uploading';
        newFiles[i].progress = 50;
        return newFiles;
      });
      
      await new Promise(r => setTimeout(r, 1000)); // Fake delay
      
      setFiles(prev => {
        const newFiles = [...prev];
        newFiles[i].status = 'success';
        newFiles[i].progress = 100;
        return newFiles;
      });
      
      // Aciona o callback pro backend salvar na tabela internal_affairs_evidence
      if (onUploadComplete) {
        onUploadComplete({
          title: files[i].name,
          category: files[i].category,
          storage_path: `mock_path/${files[i].hash}.ext`, // Mock path
          mime_type: files[i].type,
          file_size: files[i].size,
          file_hash: files[i].hash
        });
      }
    }
    setUploading(false);
  };

  return (
    <div className="bg-[#0a0a0a] border border-gray-800 p-5 rounded-xl">
      <div className="mb-4">
        <h3 className="text-sm font-bold text-gray-200 uppercase tracking-widest flex items-center gap-2">
          Anexar Provas <MdLock className={isSigiloso ? "text-red-500" : "text-gray-600"} title={isSigiloso ? "Sigilo Ativado" : "Upload Seguro"} />
        </h3>
        <p className="text-[10px] text-gray-500 font-mono mt-1">
          SHA-256 Checksum será gerado automaticamente. Máx 100MB por arquivo.
        </p>
      </div>

      <div 
        {...getRootProps()} 
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
          isDragActive ? 'border-red-500 bg-red-900/10' : 'border-gray-700 hover:border-gray-500 bg-[#111]'
        }`}
      >
        <input {...getInputProps()} />
        <MdCloudUpload className="text-4xl text-gray-600 mx-auto mb-3" />
        <p className="text-sm font-bold text-gray-300">Arraste os arquivos aqui</p>
        <p className="text-[10px] text-gray-500 mt-1">Imagens, PDFs, MP4 ou MP3 permitidos</p>
      </div>

      {files.length > 0 && (
        <div className="mt-6 space-y-3">
          {files.map((file, index) => (
            <div key={index} className="bg-[#111] border border-gray-800 p-3 rounded-lg flex items-center gap-4 relative overflow-hidden">
              {/* Progress bar background */}
              {file.status === 'uploading' && (
                <div 
                  className="absolute left-0 top-0 bottom-0 bg-red-900/20 transition-all duration-300"
                  style={{ width: `${file.progress}%` }}
                />
              )}
              
              <div className="flex-1 relative z-10">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-xs font-bold text-gray-200 truncate max-w-[200px] sm:max-w-xs">{file.name}</p>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-[9px] text-gray-500 font-mono">{(file.size / 1024 / 1024).toFixed(2)} MB</span>
                      <span className="text-[9px] text-red-400 font-bold uppercase tracking-widest">{file.category}</span>
                    </div>
                    <p className="text-[8px] text-gray-600 font-mono truncate mt-1">SHA256: {file.hash}</p>
                  </div>
                  
                  {file.status === 'pending' && (
                    <button onClick={() => removeFile(index)} className="text-gray-600 hover:text-red-500 p-1">
                      <MdClose />
                    </button>
                  )}
                  {file.status === 'success' && <MdCheckCircle className="text-army-green text-lg" />}
                  {file.status === 'error' && <MdError className="text-red-500 text-lg" />}
                </div>
              </div>
            </div>
          ))}

          <button 
            onClick={handleUpload}
            disabled={uploading || files.every(f => f.status === 'success')}
            className="w-full py-3 bg-red-900 hover:bg-red-800 text-white text-xs font-bold uppercase tracking-widest rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {uploading ? 'Processando Custódia...' : 'Fazer Upload e Registrar'}
          </button>
        </div>
      )}
    </div>
  );
}
