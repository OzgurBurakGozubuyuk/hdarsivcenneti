import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const AuthModal = ({ showToast }) => {
  const { login, register, loading } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      showToast('Kullanıcı adı ve şifre zorunludur.', 'error');
      return;
    }

    if (isRegister) {
      const res = await register(username.trim(), password.trim());
      if (res.success) {
        showToast('Kayıt başarılı! Hoş geldiniz.', 'success');
      } else {
        showToast(res.message, 'error');
      }
    } else {
      const res = await login(username.trim(), password.trim());
      if (res.success) {
        showToast('Giriş başarılı!', 'success');
      } else {
        showToast(res.message, 'error');
      }
    }
  };

  return (
    <div className="cine-modal-backdrop" style={{ zIndex: 1300 }}>
      <div className="cine-modal-box auth-cine-box" onClick={(e) => e.stopPropagation()}>
        {/* Brand Header */}
        <div className="auth-brand-head">
          <div className="cine-logo auth-logo-center">
            <span className="cine-logo-mark" aria-hidden="true"></span>
            <span className="cine-logo-text">
              hd<em>arşivcenneti</em>
            </span>
          </div>
          <p className="auth-subtitle">
            {isRegister
              ? 'Kişisel sinema koleksiyonunu ve izleme listeni oluştur.'
              : 'Sinematik arşivine ve izleme listene devam et.'}
          </p>
        </div>

        {/* Tab switch */}
        <div className="auth-tabs-toggle">
          <button
            type="button"
            className={`auth-tab-btn ${!isRegister ? 'active' : ''}`}
            onClick={() => setIsRegister(false)}
          >
            Giriş Yap
          </button>
          <button
            type="button"
            className={`auth-tab-btn ${isRegister ? 'active' : ''}`}
            onClick={() => setIsRegister(true)}
          >
            Kayıt Ol
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="auth-form-body">
          <div className="form-group">
            <label className="form-label">Kullanıcı Adı</label>
            <div className="auth-input-wrap">
              <i className="fa-regular fa-user auth-input-icon"></i>
              <input
                type="text"
                className="form-input cine-input"
                placeholder="Örn: sinemasever"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoFocus
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Şifre</label>
            <div className="auth-input-wrap">
              <i className="fa-solid fa-lock auth-input-icon"></i>
              <input
                type="password"
                className="form-input cine-input"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="cine-btn cine-btn-primary auth-submit-btn"
            disabled={loading}
          >
            {loading ? (
              <span>
                <i className="fa-solid fa-spinner fa-spin"></i> İşleniyor...
              </span>
            ) : isRegister ? (
              <>
                <i className="fa-solid fa-user-plus"></i> Hesap Oluştur
              </>
            ) : (
              <>
                <i className="fa-solid fa-arrow-right-to-bracket"></i> Giriş Yap
              </>
            )}
          </button>
        </form>

        <div className="auth-footer-help">
          <span>
            {isRegister ? 'Zaten bir hesabın var mı?' : 'Henüz hesabın yok mu?'}
          </span>
          <button
            type="button"
            className="auth-link-action"
            onClick={() => setIsRegister(!isRegister)}
          >
            {isRegister ? 'Giriş Yap' : 'Hemen Kayıt Ol'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AuthModal;
