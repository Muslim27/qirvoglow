import React, { useEffect, useState } from 'react';

// After-prayer summary card — shared by Prayer Lock page and Home.
// Distinct premium look (deep emerald + gold arch), logic/privacy unchanged:
// local only, sender + app + time, deleted after 24 hours.
const sumUi: Record<string, { title: string; sub: string; callPerm: string; msgPerm: string; ready: string; empty: string; missed: string; message: string; appCall: string; clear: string; privacy: string }> = {
  en: { title: 'After-Prayer Summary', sub: 'When the 20-minute prayer window ends, see together who called or messaged during prayer.', callPerm: '📞 Allow call log (missed calls)', msgPerm: '💬 Allow notification access (messages)', ready: 'Prayer finished — during prayer:', empty: 'No calls or messages during prayer. Alhamdulillah 🤲', missed: 'Missed call', message: 'Message', appCall: 'Call', clear: 'Clear summary', privacy: 'Only on this phone, never uploaded. Only who + app + time is kept (not the message text), only during prayer, deleted after 24 hours.' },
  bn: { title: 'নামাজের পর সারাংশ', sub: 'নামাজের ২০ মিনিট শেষ হলে একসাথে দেখুন — নামাজের সময় কে কল/মেসেজ দিয়েছিল।', callPerm: '📞 কল লগের অনুমতি দিন (মিসড কল)', msgPerm: '💬 নোটিফিকেশন অনুমতি দিন (মেসেজ)', ready: 'নামাজ শেষ — নামাজের সময়:', empty: 'নামাজের সময় কোনো কল/মেসেজ আসেনি। আলহামদুলিল্লাহ 🤲', missed: 'মিসড কল', message: 'মেসেজ', appCall: 'কল', clear: 'সারাংশ মুছে ফেলুন', privacy: 'শুধু এই ফোনেই থাকে, কোথাও পাঠানো হয় না। শুধু কে + কোন অ্যাপ + সময় রাখা হয় (মেসেজের লেখা নয়), শুধু নামাজের সময়টুকু, ২৪ ঘণ্টা পর নিজে মুছে যায়।' },
  ru: { title: 'Сводка после намаза', sub: 'Когда 20 минут намаза закончатся, увидите вместе, кто звонил или писал во время намаза.', callPerm: '📞 Разрешить журнал звонков (пропущенные)', msgPerm: '💬 Разрешить доступ к уведомлениям (сообщения)', ready: 'Намаз завершён — во время намаза:', empty: 'Во время намаза звонков и сообщений не было. Альхамдулиллях 🤲', missed: 'Пропущенный звонок', message: 'Сообщение', appCall: 'Звонок', clear: 'Очистить сводку', privacy: 'Только на этом телефоне, никуда не отправляется. Хранится только кто + приложение + время (не текст сообщения), только во время намаза, удаляется через 24 часа.' },
  es: { title: 'Resumen después de la oración', sub: 'Al terminar los 20 minutos de oración, ve junto quién llamó o escribió durante la oración.', callPerm: '📞 Permitir registro de llamadas (perdidas)', msgPerm: '💬 Permitir acceso a notificaciones (mensajes)', ready: 'Oración terminada — durante la oración:', empty: 'Sin llamadas ni mensajes durante la oración. Alhamdulillah 🤲', missed: 'Llamada perdida', message: 'Mensaje', appCall: 'Llamada', clear: 'Borrar resumen', privacy: 'Solo en este teléfono, nunca se sube. Solo se guarda quién + app + hora (no el texto), solo durante la oración, se borra tras 24 horas.' },
  ur: { title: 'نماز کے بعد خلاصہ', sub: 'نماز کے 20 منٹ ختم ہونے پر ایک ساتھ دیکھیں — نماز کے وقت کس نے کال/پیغام کیا تھا۔', callPerm: '📞 کال لاگ کی اجازت دیں (مسڈ کال)', msgPerm: '💬 نوٹیفکیشن اجازت دیں (پیغامات)', ready: 'نماز ختم — نماز کے وقت:', empty: 'نماز کے وقت کوئی کال/پیغام نہیں آیا۔ الحمدللہ 🤲', missed: 'مسڈ کال', message: 'پیغام', appCall: 'کال', clear: 'خلاصہ مٹائیں', privacy: 'صرف اسی فون پر رہتا ہے، کہیں نہیں بھیجا جاتا۔ صرف کون + ایپ + وقت رکھا جاتا ہے (پیغام کا متن نہیں)، صرف نماز کے وقت، 24 گھنٹے بعد خود مٹ جاتا ہے۔' },
  hi: { title: 'नमाज़ के बाद सारांश', sub: 'नमाज़ के 20 मिनट ख़त्म होने पर एक साथ देखें — नमाज़ के समय किसने कॉल/मैसेज किया था।', callPerm: '📞 कॉल लॉग अनुमति दें (मिस्ड कॉल)', msgPerm: '💬 नोटिफ़िकेशन अनुमति दें (मैसेज)', ready: 'नमाज़ ख़त्म — नमाज़ के समय:', empty: 'नमाज़ के समय कोई कॉल/मैसेज नहीं आया। अल्हम्दुलिल्लाह 🤲', missed: 'मिस्ड कॉल', message: 'मैसेज', appCall: 'कॉल', clear: 'सारांश मिटाएँ', privacy: 'सिर्फ़ इसी फ़ोन पर रहता है, कहीं नहीं भेजा जाता। सिर्फ़ कौन + ऐप + समय रखा जाता है (मैसेज का लेख नहीं), सिर्फ़ नमाज़ के समय, 24 घंटे बाद खुद मिट जाता है।' },
  id: { title: 'Ringkasan Setelah Salat', sub: 'Saat 20 menit salat selesai, lihat bersama siapa yang menelepon atau mengirim pesan saat salat.', callPerm: '📞 Izinkan log panggilan (tak terjawab)', msgPerm: '💬 Izinkan akses notifikasi (pesan)', ready: 'Salat selesai — selama salat:', empty: 'Tidak ada panggilan/pesan saat salat. Alhamdulillah 🤲', missed: 'Panggilan tak terjawab', message: 'Pesan', appCall: 'Panggilan', clear: 'Hapus ringkasan', privacy: 'Hanya di ponsel ini, tidak pernah diunggah. Hanya siapa + aplikasi + waktu (bukan isi pesan), hanya saat salat, terhapus setelah 24 jam.' },
  tr: { title: 'Namaz Sonrası Özet', sub: '20 dakikalık namaz süresi bitince, namazda kim aradı/mesaj attı birlikte görün.', callPerm: '📞 Arama kaydına izin ver (cevapsız)', msgPerm: '💬 Bildirim erişimine izin ver (mesajlar)', ready: 'Namaz bitti — namaz sırasında:', empty: 'Namazda arama/mesaj gelmedi. Elhamdülillah 🤲', missed: 'Cevapsız arama', message: 'Mesaj', appCall: 'Arama', clear: 'Özeti sil', privacy: 'Yalnızca bu telefonda kalır, asla yüklenmez. Yalnızca kim + uygulama + saat saklanır (mesaj metni değil), yalnızca namazda, 24 saat sonra silinir.' },
  fr: { title: 'Résumé après la prière', sub: 'À la fin des 20 minutes de prière, voyez ensemble qui a appelé ou écrit pendant la prière.', callPerm: '📞 Autoriser le journal d’appels (manqués)', msgPerm: '💬 Autoriser l’accès aux notifications (messages)', ready: 'Prière terminée — pendant la prière :', empty: 'Aucun appel ni message pendant la prière. Alhamdulillah 🤲', missed: 'Appel manqué', message: 'Message', appCall: 'Appel', clear: 'Effacer le résumé', privacy: 'Uniquement sur ce téléphone, jamais envoyé. Seuls qui + app + heure sont gardés (pas le texte), uniquement pendant la prière, effacé après 24 h.' },
  ms: { title: 'Ringkasan Selepas Solat', sub: 'Apabila 20 minit solat tamat, lihat bersama siapa yang menelefon atau mesej waktu solat.', callPerm: '📞 Benarkan log panggilan (terlepas)', msgPerm: '💬 Benarkan akses notifikasi (mesej)', ready: 'Solat selesai — waktu solat:', empty: 'Tiada panggilan/mesej waktu solat. Alhamdulillah 🤲', missed: 'Panggilan terlepas', message: 'Mesej', appCall: 'Panggilan', clear: 'Padam ringkasan', privacy: 'Hanya dalam telefon ini, tidak pernah dimuat naik. Hanya siapa + aplikasi + masa disimpan (bukan teks mesej), hanya waktu solat, dipadam selepas 24 jam.' },
  ar: { title: 'ملخص بعد الصلاة', sub: 'عند انتهاء ٢٠ دقيقة الصلاة، شاهد معًا من اتصل أو راسل وقت الصلاة.', callPerm: '📞 السماح بسجل المكالمات (الفائتة)', msgPerm: '💬 السماح بالوصول إلى الإشعارات (الرسائل)', ready: 'انتهت الصلاة — وقت الصلاة:', empty: 'لا مكالمات ولا رسائل وقت الصلاة. الحمد لله 🤲', missed: 'مكالمة فائتة', message: 'رسالة', appCall: 'مكالمة', clear: 'مسح الملخص', privacy: 'يبقى في هذا الهاتف فقط ولا يُرفع أبدًا. يُحفظ فقط من + التطبيق + الوقت (لا نص الرسالة)، وقت الصلاة فقط، ويُحذف بعد ٢٤ ساعة.' },
};
const sumUnknown: Record<string, string> = { en: 'Unknown', bn: 'অজানা নম্বর', ru: 'Неизвестный номер', es: 'Número desconocido', ur: 'نامعلوم نمبر', hi: 'अज्ञात नंबर', id: 'Nomor tak dikenal', tr: 'Bilinmeyen numara', fr: 'Numéro inconnu', ms: 'Nombor tidak dikenali', ar: 'رقم غير معروف' };

export const PrayerSummaryCard: React.FC<{
  language: string;
  enabled: boolean;
  onOpenLock?: () => void;
}> = ({ language, enabled, onOpenLock }) => {
  const sui = { ...(sumUi[language] || sumUi.en), unknown: sumUnknown[language] || sumUnknown.en };
  const [summary, setSummary] = useState<any>(null);
  const [perms, setPerms] = useState<Record<string, boolean>>({});
  const refresh = () => {
    try { const raw = (window as any).QirvoBridge?.getPrayerSummary?.(); if (raw) setSummary(JSON.parse(raw)); } catch {}
    try { const csv: string = (window as any).QirvoBridge?.getLockPermissions?.() || ''; const map: Record<string, boolean> = {}; csv.split(',').forEach((part) => { const [k, v] = part.split('='); if (k) map[k] = v === '1'; }); if (Object.keys(map).length) setPerms(map); } catch {}
  };
  useEffect(() => { refresh(); const t = setInterval(refresh, 5000); return () => clearInterval(t); }, []);
  const items = summary?.ready ? [
    ...(summary.calls || []).map((c: any) => ({ time: c.time, icon: '📞', iconImg: c.icon || '', label: sui.missed, who: c.name || sui.unknown, sub: c.number || '' })),
    ...(summary.msgs || []).map((mm: any) => ({ time: mm.time, icon: mm.type === 'call' ? '📞' : '💬', iconImg: mm.icon || '', label: `${mm.app} · ${mm.type === 'call' ? sui.appCall : sui.message}`, who: mm.sender, sub: '' })),
  ].sort((a: any, b: any) => a.time - b.time) : [];
  return (
    <div className="qg-summary-card qg-summary-look rounded-[28px] border p-4 space-y-3">
      {summary?.ready && items.length > 0 && <span className="qg-summary-count qg-summary-count-abs">{items.length}</span>}
      <svg className="qg-summary-arch" viewBox="0 0 320 150" preserveAspectRatio="none" aria-hidden="true"><path d="M14 150 V84 C14 52 52 44 82 30 C112 16 136 8 160 2 C184 8 208 16 238 30 C268 44 306 52 306 84 V150" fill="none" stroke="rgba(246,221,159,.85)" strokeWidth="2" /></svg>
      <div className="qg-summary-head">
        <span className="qg-summary-medallion qg-summary-medallion-round"><img decoding="async" src="/icons/prayer.png" alt="" /></span>
        <span className="block text-[20px] font-extrabold leading-snug qg-summary-title">{sui.title}</span>
        <span className="qg-summary-divider" aria-hidden="true">✦</span>
        <span className="block text-[11.5px] leading-snug qg-summary-sub px-2">{sui.sub}</span>
      </div>
      {!enabled && onOpenLock && (
        <button type="button" onClick={onOpenLock} className="qg-summary-open w-full cursor-pointer">{sui.title} ›</button>
      )}
      {enabled && perms.calllog === false && (
        <button type="button" onClick={() => { (window as any).QirvoBridge?.requestCallLogPermission?.(); setTimeout(refresh, 1500); }} className="qg-perm-btn qg-perm-gold w-full cursor-pointer">{sui.callPerm}</button>
      )}
      {enabled && perms.listener === false && (
        <button type="button" onClick={() => (window as any).QirvoBridge?.openNotificationListenerSettings?.()} className="qg-perm-btn qg-perm-green w-full cursor-pointer">{sui.msgPerm}</button>
      )}
      {enabled && summary?.ready && (
        <div className="space-y-2">
          <p className="text-sm font-extrabold qg-summary-title">{sui.ready}</p>
          {items.length === 0 && <p className="text-sm font-bold text-center py-2 qg-summary-empty">{sui.empty}</p>}
          {items.map((it: any, i: number) => (
            <div key={i} style={{background:"linear-gradient(150deg,#0a4a34,#06351f)",color:"#ffffff"}} className="qg-summary-item flex items-center gap-3 rounded-2xl border px-3.5 py-2.5">
              {it.iconImg
                ? <img decoding="async" src={it.iconImg} alt="" className="qg-summary-appicon shrink-0" />
                : <span className="qg-summary-appicon qg-summary-appicon-fallback shrink-0">{it.icon}</span>}
              <span className="flex-1 min-w-0">
                <span style={{color:"#ffffff"}} className="block text-sm font-extrabold truncate qg-summary-title">{it.who}</span>
                <span className="block text-[11px] font-bold qg-summary-sub">{it.label}{it.sub ? ` · ${it.sub}` : ''}</span>
              </span>
              <span className="qg-summary-timewrap shrink-0"><span className="text-xs font-extrabold qg-summary-time">{new Date(it.time).toLocaleTimeString(language === 'bn' ? 'bn-BD' : language, { hour: 'numeric', minute: '2-digit' })}</span></span>
            </div>
          ))}
          <button type="button" onClick={() => { (window as any).QirvoBridge?.clearPrayerSummary?.(); setTimeout(refresh, 300); }} className="qg-summary-clear w-full cursor-pointer">{sui.clear}</button>
        </div>
      )}
      <p className="text-[11px] leading-snug qg-summary-sub">🔒 {sui.privacy}</p>
    </div>
  );
};
