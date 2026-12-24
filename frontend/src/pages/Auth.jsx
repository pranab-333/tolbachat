import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext.jsx';
import { getLang, setLang, t } from '../lang.js';

const CLIENT_ID = '496019556024-3v30ue8ogh137drbsdf6hhrmgvvkctt7.apps.googleusercontent.com';
const HELP_PHONE = '98XXXXXXXX';

export default function Auth({ register }) {
  const { save } = useAuth();
  const button = useRef(null);
  const [google, setGoogle] = useState(null);
  const [lang, changeLang] = useState(getLang());
  const [help, setHelp] = useState(false);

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
    if (google) return;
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
  }, [google]);

  const submit = async (e) => {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.target));
    const path = google ? 'google' : register ? 'register' : 'login';
    const { data } = await api.post(`/auth/${path}`, google ? { ...values, credential: google.credential } : values);
    save(data);
  };

  const details = register || google;
  return (
    <form onSubmit={submit} className="mx-auto mt-8 max-w-sm space-y-3 rounded-2xl bg-white p-6 shadow-md">
      <button type="button" className="block w-full text-right font-semibold underline" onClick={toggle}>
        {lang === 'en' ? 'नेपाली' : 'English'}
      </button>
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
      <input className="field" name="phone" inputMode="numeric" pattern="9[0-9]{9}" placeholder={t('Mobile number', 'मोबाइल नम्बर')} required />
      {!google && <input className="field" name="password" type="password" minLength={8} placeholder={t('Password', 'पासवर्ड')} required />}
      <button className="btn w-full">{google ? t('Finish', 'सकियो') : register ? t('Create account', 'खाता बनाउनुहोस्') : t('Log in', 'लग इन')}</button>
      {!google && !register && (
        <button type="button" className="block w-full text-center text-sm underline" onClick={() => setHelp(!help)}>
          {t('Forgot password?', 'पासवर्ड बिर्सनुभयो?')}
        </button>
      )}
      {help && !register && !google && (
        <p className="rounded-xl bg-gray-100 p-3 text-sm">
          {t(`Call ${HELP_PHONE} from your registered number. We will give you a new password. If you signed up with Google, use the Google button.`,
            `आफ्नो दर्ता भएको नम्बरबाट ${HELP_PHONE} मा फोन गर्नुहोस्। हामी नयाँ पासवर्ड दिनेछौं। गुगलबाट खाता बनाउनुभएको भए गुगल बटन थिच्नुहोस्।`)}
        </p>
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