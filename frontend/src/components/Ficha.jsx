import React, { forwardRef, useState } from 'react';
import './Ficha.css';

const InfoRow = ({ label, value }) => (
  <div className="info-row">
    <span className="info-label">{label}</span>
    <span className="info-value">{value || '—'}</span>
  </div>
);

const InfoCell = ({ label, value }) => (
  <div className="info-cell">
    <span className="info-label">{label}</span>
    <span className="info-value">{value || '—'}</span>
  </div>
);

const Ficha = forwardRef(({ student }, ref) => {
  const [imgError, setImgError] = useState(false);

  const nome = student.NOME_CLIENTE || student.NOME || 'NOME INDISPONÍVEL';
  const nomeFormatado = nome.toUpperCase();
  const idCliente = student.ID_CLIENTE || 'N/A';
  const contrato = student.CODIGO_CONTRATO || 'N/A';
  const nroControle = student.NRO_CONTROLE || 'N/A';
  const curso = student.CURSO || 'N/A';
  const cpf = student.CPFCNPJ_CLIENTE || student.CPF || 'N/A';
  const fotoUrl = student.FOTO_URL;

  const now = new Date();
  const dataHora = now.toLocaleString('pt-BR');

  return (
    <div className="ficha-premium" ref={ref} id={`ficha-${idCliente}`}>

      {/* Barra decorativa superior */}
      <div className="ficha-accent-bar" />

      {/* HEADER */}
      <div className="ficha-header">
        <div className="ficha-header-info">
          <div className="ficha-logo-mark">
            <span className="ficha-logo-s">S</span>
          </div>
          <div className="ficha-ids">
            <div className="ficha-contrato-num">{contrato}</div>
            <div className="ficha-id-num">{idCliente}</div>
          </div>
          <div className="ficha-title-block">
            <div className="ficha-title-label">FICHA DE IDENTIFICAÇÃO</div>
            <div className="ficha-subtitle">{nroControle}</div>
          </div>
        </div>

        <div className="ficha-photo-block">
          {!imgError && fotoUrl ? (
            <img
              src={fotoUrl}
              alt={nome}
              className="ficha-photo"
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="ficha-photo-placeholder">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                <circle cx="12" cy="7" r="4"/>
              </svg>
              <span>Sem Foto</span>
            </div>
          )}
        </div>
      </div>

      {/* NOME DESTAQUE */}
      <div className="ficha-nome-banner">
        <span className="ficha-nome-label">FORMANDO(A)</span>
        <span className="ficha-nome-valor">{nomeFormatado}</span>
      </div>

      {/* GRID PRINCIPAL */}
      <div className="ficha-body">
        <div className="ficha-section">
          <div className="ficha-grid-2">
            <InfoCell label="CURSO" value={curso} />
            <InfoCell label="CPF" value={cpf} />
          </div>
        </div>

        <div className="ficha-divider" />

        <div className="ficha-section">
          <div className="ficha-section-title">Dados de Contato</div>
          <div className="ficha-grid-2">
            <InfoCell label="CELULAR" value="—" />
            <InfoCell label="RESIDÊNCIA" value="—" />
            <InfoCell label="PAI" value="—" />
            <InfoCell label="MÃE" value="—" />
          </div>
          <InfoRow label="OUTROS CONTATOS" value="—" />
          <InfoRow label="E-MAIL" value="—" />
          <InfoRow label="ENDEREÇO" value="—" />
        </div>

        <div className="ficha-divider" />

        {/* CAIXAS FINAIS */}
        <div className="ficha-footer-grid">
          <div className="ficha-footer-box">
            <div className="ficha-footer-box-title">CONFERÊNCIA</div>
            <div className="ficha-footer-box-body">
              <div className="ficha-footer-line">
                <span>Por:</span>
                <span className="ficha-footer-blank" />
              </div>
              <div className="ficha-footer-line">
                <span>Em:</span>
                <span className="ficha-footer-blank" />
              </div>
            </div>
          </div>
          <div className="ficha-footer-box">
            <div className="ficha-footer-box-title">ÁLBUM</div>
          </div>
          <div className="ficha-footer-box">
            <div className="ficha-footer-box-title">FOTOS</div>
          </div>
        </div>
      </div>

      {/* RODAPÉ */}
      <div className="ficha-timestamp">{dataHora}</div>
    </div>
  );
});

export default Ficha;
