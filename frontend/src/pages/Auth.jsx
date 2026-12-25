import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext.jsx';
import { getLang, setLang, t } from '../lang.js';

const CLIENT_ID = '496019556024-3v30ue8ogh137drbsdf6hhrmgvvkctt7.apps.googleusercontent.com';

export default function Auth({ register }) {
  const { save } = useAuth();
  const button = useRef(null);
  const [google, setGoogle] = useState(null);
  const [lang, changeLang] = useState(getLang());
  const [reset, setReset] = useState(null); // null, 'email' or 'code'
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);

  const toggle = () => {
    const next = lang === 'en' ? 'ne' : 'en';
    setLang(next);
    changeLang(next);
  };

  const onGoogle = async ({ credential }) => {
    const { data } = await api.post('/auth/google', { credential });
    if (data.needProfile) setGoogle({ credential, name: data.name });
    else save(data);
  };

  useEffect(() => {
    if (google || reset) return;
    const draw = () => {
      if (!button.current) return;
      window.google.accounts.id.initialize({ client_id: CLIENT_ID, callback: onGoogle });
      window.google.accounts.id.renderButton(button.current, { theme: 'outline', size: 'large', width: 300 });
    };
    if (window.google?.accounts) return draw();
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.onload = draw;
    document.body.appendChild(script);
  }, [google, reset]);

  const submit = async (e) => {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.target));
    setBusy(true);
    try {
      if (reset === 'email') {
        await api.post('/auth/forgot', values);
        setEmail(values.email);
        setReset('code');
        toast.success(t('If that email has an account, we sent a code', 'यो इमेलमा खाता भए कोड पठाइएको छ'));
      } else if (reset === 'code') {
        await api.post('/auth/reset', { ...values, email });
        setReset(null);
        toast.success(t('Password changed. Log in now.', 'पासवर्ड बदलियो। अब लग इन गर्नुहोस्।'));
      } else {
        const path = google ? 'google' : register ? 'register' : 'login';
        const { data } = await api.post(`/auth/${path}`, google ? { ...values, credential: google.credential } : values);
        save(data);
      }
    } catch {
      // the error message is shown by api.js
    }
    setBusy(false);
  };

  const card = 'mx-auto mt-8 max-w-sm space-y-3 rounded-2xl bg-white p-6 shadow-md';
  const language = (
    <button type="button" className="block w-full text-right font-semibold underline" onClick={toggle}>
      {lang === 'en' ? 'नेपाली' : 'English'}
    </button>
  );

  if (reset) return (
    <form key={reset} onSubmit={submit} className={card}>
      {language}
      <h1 className="text-3xl font-extrabold">{t('Reset password', 'पासवर्ड रिसेट')}</h1>
      {reset === 'email' ? (
        <input className="field" name="email" type="email" placeholder={t('Your email', 'तपाईंको इमेल')} required />
      ) : (
        <>
          <p className="text-sm">{t('Check your email, including spam.', 'आफ्नो इमेल र स्प्याम हेर्नुहोस्।')}</p>
          <input className="field" name="code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} placeholder={t('6-digit code', '६ अंकको कोड')} required />
          <input className="field" name="password" type="password" minLength={8} placeholder={t('New password', 'नयाँ पासवर्ड')} required />
        </>
      )}
      <button className="btn w-full" disabled={busy}>
        {reset === 'email' ? t('Send code', 'कोड पठाउनुहोस्') : t('Change password', 'पासवर्ड बदल्नुहोस्')}
      </button>
      <button type="button" className="block w-full text-center underline" onClick={() => setReset(null)}>
        {t('Back to login', 'लग इनमा फर्कनुहोस्')}
      </button>
    </form>
  );

  const details = register || google;
  return (
    <form onSubmit={submit} className={card}>
      {language}
      <h1 className="text-3xl font-extrabold">
        {google ? t('Add your shop details', 'पसलको विवरण भर्नुहोस्') : t('Buy together, pay wholesale', 'सँगै किनौं, होलसेल मूल्य तिरौं')}
      </h1>
      {details && <>
        <input className="field" name="name" placeholder={t('Shop or business name', 'पसल वा व्यवसायको नाम')} defaultValue={google?.name} required />
        <input className="field" name="area" placeholder={t('Tole / area', 'टोल / ठाउँ')} required />
        <select className="field" name="role">
          <option value="shopkeeper">{t('I run a shop', 'मेरो पसल छ')}</option>
          <option value="wholesaler">{t('I am a wholesaler', 'म होलसेलर हुँ')}</option>
        </select>
      </>}
      {register && !google && <input className="field" name="email" type="email" placeholder={t('Email', 'इमेल')} required />}
      <input className="field" name="phone" inputMode="numeric" pattern="9[0-9]{9}" placeholder={t('Mobile number', 'मोबाइल नम्बर')} required />
      {!google && <input className="field" name="password" type="password" minLength={8} placeholder={t('Password', 'पासवर्ड')} required />}
      <button className="btn w-full" disabled={busy}>{google ? t('Finish', 'सकियो') : register ? t('Create account', 'खाता बनाउनुहोस्') : t('Log in', 'लग इन')}</button>
      {!google && !register && (
        <button type="button" className="block w-full text-center text-sm underline" onClick={() => setReset('email')}>
          {t('Forgot password?', 'पासवर्ड बिर्सनुभयो?')}
        </button>
      )}
      {!google && <>
        <p className="text-center text-sm text-gray-500">{t('or', 'वा')}</p>
        <div ref={button} className="flex justify-center" />
        <Link className="block text-center underline" to={register ? '/login' : '/register'}>
          {register ? t('I already have an account', 'मेरो खाता छ') : t('Create an account', 'नयाँ खाता बनाउनुहोस्')}
        </Link>
      </>}
    </form>
  );
}