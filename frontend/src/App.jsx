import React, { useState, useRef } from 'react';
import axios from 'axios';
import html2canvas from 'html2canvas';
import JSZip from 'jszip';
import Ficha from './components/Ficha';
import logo from './assets/logoparafundopreto.png';
import './App.css';

const API_URL = 'http://localhost:3001';

function App() {
  const [contrato, setContrato] = useState('');
  const [formandos, setFormandos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const fichaRefs = useRef({});

  const buscarFormandos = async () => {
    if (!contrato) return;
    setLoading(true);
    setError('');
    setFormandos([]);
    try {
      const response = await axios.get(`${API_URL}/api/fichas/${contrato}`);
      if (response.data.length === 0) {
        setError('Nenhum formando encontrado para este contrato.');
      }
      setFormandos(response.data);
    } catch (err) {
      const msg = err?.response?.data?.error || err.message || 'Erro desconhecido';
      setError(`Erro ao buscar formandos: ${msg}`);
      console.error('Erro:', err);
    } finally {
      setLoading(false);
    }
  };

  const downloadFicha = async (student) => {
    const fichaElement = document.getElementById(`ficha-${student.ID_CLIENTE}`);
    if (!fichaElement) return;

    try {
      const canvas = await html2canvas(fichaElement, { useCORS: true, scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = imgData;
      link.download = `Ficha_${student.ID_CLIENTE}_${student.NOME_CLIENTE || student.NOME}.png`;
      link.click();
    } catch (err) {
      console.error('Erro ao gerar ficha:', err);
    }
  };

  const downloadAllFichas = async () => {
    if (formandos.length === 0) return;
    const zip = new JSZip();

    for (const student of formandos) {
      const fichaElement = document.getElementById(`ficha-${student.ID_CLIENTE}`);
      if (fichaElement) {
        try {
          const canvas = await html2canvas(fichaElement, { useCORS: true, scale: 2 });
          const imgData = canvas.toDataURL('image/png').split('base64,')[1];
          zip.file(`Ficha_${student.ID_CLIENTE}_${student.NOME_CLIENTE || student.NOME}.png`, imgData, { base64: true });
        } catch (err) {
          console.error('Erro ao processar ficha do aluno ' + student.ID_CLIENTE, err);
        }
      }
    }

    zip.generateAsync({ type: 'blob' }).then(content => {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(content);
      link.download = `Fichas_Contrato_${contrato}.zip`;
      link.click();
    });
  };

  const downloadPhoto = async (student, fullFormat) => {
    if (!student.FOTO) {
      alert('Aluno não possui foto no banco.');
      return;
    }
    try {
      const response = await axios.get(student.FOTO, { responseType: 'blob' });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = url;

      // Formatting the name
      const nomeFormatado = (student.NOME_CLIENTE || student.NOME || '').replace(/ /g, '_');

      if (fullFormat) {
        link.download = `${student.CODIGO_CONTRATO}-${student.ID_CLIENTE}-${nomeFormatado}.jpg`;
      } else {
        link.download = `${student.CODIGO_CONTRATO}-${student.ID_CLIENTE}.jpg`;
      }

      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Erro ao baixar foto:', err);
      // Fallback to direct link download if blob fetching fails due to CORS
      const link = document.createElement('a');
      link.href = student.FOTO;
      link.target = "_blank";
      const nomeFormatado = (student.NOME_CLIENTE || student.NOME || '').replace(/ /g, '_');
      link.download = fullFormat
        ? `${student.CODIGO_CONTRATO}-${student.ID_CLIENTE}-${nomeFormatado}.jpg`
        : `${student.CODIGO_CONTRATO}-${student.ID_CLIENTE}.jpg`;
      link.click();
    }
  };

  return (
    <div className="app-container">
      <div className="header-actions">
        <div className="logo-container">
          {/* Logo imported from assets */}
          <img src={logo} alt="Stillos Produções e Eventos" onError={(e) => { e.target.onerror = null; e.target.src = "https://via.placeholder.com/250x70/12141a/f00078?text=STILLOS" }} />
        </div>
        <h2>Portal Fichas de Identificação</h2>
        <div className="search-bar">
          <input
            type="text"
            placeholder="Digite o código do contrato"
            value={contrato}
            onChange={(e) => setContrato(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && buscarFormandos()}
          />
          <button onClick={buscarFormandos} disabled={loading}>
            {loading ? 'Buscando...' : 'Buscar'}
          </button>
        </div>

        {error && (
          <div className="error-banner">
            <span>&#9888;</span> {error}
          </div>
        )}

        {formandos.length > 0 && (
          <div className="global-actions">
            <button onClick={downloadAllFichas}>Baixar Todas as Fichas (ZIP)</button>
          </div>
        )}
      </div>

      <div className="fichas-list">
        {formandos.map((student, index) => (
          <div key={student.ID_CLIENTE || index} className="ficha-wrapper">
            <div className="ficha-actions">
              <button onClick={() => downloadFicha(student)}>Baixar Ficha Completa</button>
              <button onClick={() => downloadPhoto(student, true)}>
                Baixar Foto (Contrato-ID-Nome)
              </button>
              <button onClick={() => downloadPhoto(student, false)}>
                Baixar Foto (Contrato-ID)
              </button>
            </div>

            <Ficha
              student={student}
              index={index}
              ref={el => fichaRefs.current[student.ID_CLIENTE] = el}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;
