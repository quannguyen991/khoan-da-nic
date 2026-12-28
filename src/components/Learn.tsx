import { useState, useMemo } from 'react';
import { 
  X, 
  Search, 
  BookOpen, 
  ShieldAlert, 
  ShieldCheck, 
  Phone, 
  PhoneCall, 
  CheckCircle2, 
  AlertTriangle, 
  AlertOctagon, 
  Volume2, 
  VolumeX, 
  HelpCircle, 
  Copy, 
  Check, 
  Award,
  Landmark,
  Users,
  Laptop,
  Gift,
  MailWarning,
} from 'lucide-react';
import { DauMan } from './DauMan';
import { motion, AnimatePresence } from 'motion/react';
import { EMERGENCY_NUMBERS, SCAM_LESSONS, ScamLesson } from '../data/scamData';
import { NHAN, tra } from '../catalog';
import { ViewState } from '../App';
import { docTo, dungDocTo } from '../native';
import { xungHo } from '../lib/xung-ho';

interface LearnProps {
  setView: (v: ViewState) => void;
  t: (key: string) => string;
  lang?: 'vi' | 'en';
  onTriggerEmergency?: () => void;
}

export function LearnView({ setView, t, lang = 'vi', onTriggerEmergency }: LearnProps) {
  const [activeTab, setActiveTab] = useState<'lessons' | 'emergency'>('lessons');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLesson, setSelectedLesson] = useState<ScamLesson | null>(null);
  const [quizState, setQuizState] = useState<{ [lessonId: string]: number | null }>({});
  const [copiedPhone, setCopiedPhone] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const lessons = useMemo(() => {
    return SCAM_LESSONS[lang] || SCAM_LESSONS.vi;
  }, [lang]);

  const emergencyContacts = useMemo(() => {
    return EMERGENCY_NUMBERS[lang] || EMERGENCY_NUMBERS.vi;
  }, [lang]);

  const filteredLessons = useMemo(() => {
    return lessons.filter(item => {
      const matchCategory = selectedCategory === 'all' || item.category === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchQuery = !q || 
        item.title.toLowerCase().includes(q) || 
        item.shortDesc.toLowerCase().includes(q) ||
        item.tags.some(tag => tag.toLowerCase().includes(q)) ||
        item.scenario.story.toLowerCase().includes(q);
      return matchCategory && matchQuery;
    });
  }, [lessons, selectedCategory, searchQuery]);

  const handleCopy = (phone: string) => {
    navigator.clipboard?.writeText(phone);
    setCopiedPhone(phone);
    setTimeout(() => setCopiedPhone(null), 2000);
  };

  const speakText = (text: string) => {
    if (isSpeaking) {
      void dungDocTo();
      setIsSpeaking(false);
      return;
    }

    setIsSpeaking(true);
    void docTo(text, lang === 'en' ? 'en-US' : 'vi-VN').then((kq) => {
      if (!kq.ok) setIsSpeaking(false);
    });
  };

  const stopSpeaking = () => {
    void dungDocTo();
    setIsSpeaking(false);
  };

  const getLessonIcon = (type: ScamLesson['iconType']) => {
    switch (type) {
      case 'shield-alert': return <ShieldAlert className="w-6 h-6 text-red-500" />;
      case 'landmark': return <Landmark className="w-6 h-6 text-[#5b21b6]" />;
      case 'users': return <Users className="w-6 h-6 text-purple-500" />;
      case 'laptop': return <Laptop className="w-6 h-6 text-[#5b21b6]" />;
      case 'gift': return <Gift className="w-6 h-6 text-amber-500" />;
      case 'mail-warning': return <MailWarning className="w-6 h-6 text-rose-500" />;
      default: return <BookOpen className="w-6 h-6 text-purple-500" />;
    }
  };

  const categories = [
    { id: 'all', label: lang === 'en' ? 'All' : 'Tất cả' },
    { id: 'impersonation', label: lang === 'en' ? 'Police' : 'Công an' },
    { id: 'bank', label: lang === 'en' ? 'Bank' : 'Ngân hàng' },
    { id: 'family', label: lang === 'en' ? 'Family' : 'Người thân' },
    { id: 'tech', label: lang === 'en' ? 'Fake apps' : 'App giả' },
    { id: 'job_reward', label: lang === 'en' ? 'Jobs, prizes' : 'Quà, việc làm' },
  ];

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="flex-1 flex flex-col w-full relative z-10 p-4 sm:p-6 overflow-y-auto pb-28 md:pb-12 max-w-5xl mx-auto"
    >
      {/* Top Header */}
      <DauMan ve={() => { stopSpeaking(); setView('home'); }} nhanVe={t("Quay lại")} tieuDe={t("Cẩm nang")} veNha />

      {/* Main Mode Toggle: Lessons vs Emergency Numbers */}
      <div className="thanh-gon kinh w-full p-1.5 rounded-full flex items-center gap-1.5 mb-4">
        <button
          onClick={() => {
            stopSpeaking();
            setActiveTab('lessons');
          }}
          className={`flex-1 py-3 px-2 rounded-full font-bold flex items-center justify-center gap-2 ${
            activeTab === 'lessons'
              ? 'nut-tim'
              : 'text-[#3b1a78]'
          }`}
        >
          <BookOpen size={17} />
          {/*
            ⚠️ NHÃN NGẮN, VÀ BỎ HẲN CON SỐ ĐẾM.

            Ảnh người dùng gửi 20/8/2026: nhãn "Hotlines & Authorities" dài tới
            mức vỡ ra thành "Authoritie" / "s" trên hai dòng. Tiếng Việt còn dài
            hơn tiếng Anh ~30% (§4.5), nên nhãn nào vừa khít ở một thứ tiếng thì
            vỡ ở thứ tiếng kia.

            Con số "6" bên cạnh cũng đã bỏ: nó không giúp bác quyết định gì —
            bác không chọn thẻ vì nó có 6 hay 9 mục — mà lại chiếm chỗ đúng ở
            chỗ nhãn đang thiếu.
          */}
          <span>{t('Bài học')}</span>
        </button>

        <button
          onClick={() => {
            stopSpeaking();
            setActiveTab('emergency');
          }}
          className={`flex-1 py-3 px-2 rounded-full font-bold flex items-center justify-center gap-2 ${
            activeTab === 'emergency'
              ? 'nut-tim'
              : 'text-[#3b1a78]'
          }`}
        >
          <PhoneCall size={17} />
          <span>{t('Số khẩn cấp')}</span>
        </button>
      </div>

      {/* TAB 1: SCAM LESSONS */}
      {activeTab === 'lessons' && (
        <div className="w-full space-y-4">
          <div className="loc-bai space-y-4">
          {/* Search bar */}
          <div className="thanh-gon kinh relative flex items-center rounded-full p-1.5 pl-4 pr-2 focus-within:ring-4 ring-[#9e76ea]/40">
            <Search size={18} className="text-purple-500 mr-2 shrink-0" />
            <input 
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={lang === 'en' ? 'Search scams' : 'Tìm chiêu trò'}
              className="flex-1 bg-transparent border-none outline-none py-2 text-[color:var(--color-ink)] font-semibold text-[16px] placeholder:text-[color:var(--color-placeholder)]"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="text-[14px] text-purple-600 font-bold px-2 py-1 rounded-lg hover:bg-purple-50"
              >
                {lang === 'en' ? 'Clear' : 'Xóa'}
              </button>
            )}
          </div>

          {/* Category Chips Horizontal Scroll */}
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-4 py-2 rounded-full font-bold ${
                    isSelected
                      ? 'nut-tim'
                      : 'nut-trang'
                  }`}
                >
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          </div>

          {/* Lesson Cards Grid */}
          <div className="luoi-o luoi-bai pt-1">
            {filteredLessons.map((lesson) => {
              const hasCompletedQuiz = quizState[lesson.id] !== undefined && quizState[lesson.id] !== null;
              const isDangerHigh = lesson.dangerLevel === 'CAO';

              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => {
                    setSelectedLesson(lesson);
                    stopSpeaking();
                  }}
                  className="kinh o-viec flex"
                >
                  <span className="giot" aria-hidden="true">{getLessonIcon(lesson.iconType)}</span>
                  <span className="min-w-0">
                    <span className="block text-[1.0625rem] font-bold text-[color:var(--color-ink)]">{lesson.title}</span>
                    <span className="bai-tom-tat">{lesson.shortDesc}</span>
                    {/*
                      ⚠️ §4.1 — NHÃN NGUYÊN VĂN, TRA TỪ CATALOG. Bài học dùng chung ba enum với
                      đường phân tích; chữ ở đây khác chữ ở màn kết quả thì bác học hai bộ từ.
                    */}
                    <span className={`mt-1 inline-flex items-center gap-1.5 text-[14px] font-bold ${isDangerHigh ? 'text-[#a11212]' : 'text-[#7a4300]'}`}>
                      {isDangerHigh ? <AlertOctagon size={16} aria-hidden="true" /> : <AlertTriangle size={16} aria-hidden="true" />}
                      {tra(NHAN, lesson.dangerLevel, lang) ?? lesson.dangerLevel}
                      {hasCompletedQuiz && <span className="ml-1 text-[#046245]">· {t('Đã làm bài tập')}</span>}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {filteredLessons.length === 0 && (
            <div className="kinh w-full rounded-[26px] p-8 text-center ">
              <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto mb-2">
                <Search size={24} />
              </div>
              <h4 className="font-bold text-slate-800 text-sm">
                {lang === 'en' ? 'No lessons matching your search' : 'Không tìm thấy bài học phù hợp'}
              </h4>
              <p className="text-[14px] text-slate-500 mt-1">
                {lang === 'en' ? 'Try searching for other keywords like "bank", "IRS", or "crypto".' : xungHo('Bác hãy thử tìm từ khóa khác như "công an", "mã OTP", hoặc "Zalo".')}
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: EMERGENCY NUMBERS (VIETNAM & INTERNATIONAL) */}
      {activeTab === 'emergency' && (
        <div className="w-full space-y-4">
          <p className="px-2 text-[16px] font-semibold text-[color:var(--color-ink)]">
            {lang === 'en' ? 'If someone threatens you or demands money, hang up and call one of these numbers.' : xungHo('Bị đe dọa hay đòi tiền: bác cúp máy rồi gọi các số này.')}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {emergencyContacts.map((contact) => (
              <div
                key={contact.id}
 className="kinh rounded-[26px] p-4 sm:p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <span className={`px-2 py-0.5 rounded-md text-[14px] font-extrabold border ${contact.badgeColor}`}>
                        {contact.tag}
                      </span>
                      <h4 className="font-black text-slate-900 text-base sm:text-lg mt-1.5 leading-tight">
                        {contact.name}
                      </h4>
                      <p className="text-[14px] text-purple-700 font-bold mt-0.5">{contact.agency}</p>
                    </div>

                    <span className="text-[14px] font-extrabold px-2 py-1 rounded-lg bg-slate-100 text-slate-600">
                      {contact.country}
                    </span>
                  </div>

                  <p className="text-[14px] text-slate-600 leading-relaxed mb-4">
                    {contact.description}
                  </p>
                </div>

                {/* Call & Copy Button Row */}
                <div className="flex items-center gap-2 pt-3 border-t border-purple-50">
                  <a
                    href={`tel:${contact.cleanPhone}`}
                    className="flex-1 py-2.5 nut-do rounded-full font-bold flex items-center justify-center gap-2"
                  >
                    <Phone size={14} />
                    <span>{lang === 'en' ? `Call ${contact.phone}` : `Gọi ${contact.phone}`}</span>
                  </a>

                  <button
                    onClick={() => handleCopy(contact.cleanPhone)}
                    className="nut-trang grid w-14 place-items-center rounded-full shrink-0"
                    aria-label={lang === 'en' ? 'Copy phone number' : 'Sao chép số'}
                  >
                    {copiedPhone === contact.cleanPhone ? (
                      <Check size={16} className="text-emerald-600" />
                    ) : (
                      <Copy size={16} />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Quick family trigger option */}
          {onTriggerEmergency && (
            <div className="kinh w-full rounded-[26px] p-4 flex flex-col gap-3">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                <span className="text-[14px] font-bold text-amber-900">
                  {lang === 'en' ? 'Need to stop an ongoing transaction right now?' : xungHo('Bác đang bị thúc ép chuyển tiền và cần báo động khẩn cấp?')}
                </span>
              </div>
              <button
                onClick={onTriggerEmergency}
                className="nut-do w-full rounded-full font-bold"
              >
                {lang === 'en' ? 'Trigger 60s Alert' : 'Báo động 60s'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* MODAL: LESSON DETAIL & QUIZ */}
      <AnimatePresence>
        {selectedLesson && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#1b0a45]/60 flex items-center justify-center p-3 sm:p-5"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
 className="nen-kinh w-full max-w-2xl rounded-[32px] overflow-hidden max-h-[90vh] flex flex-col"
            >
              {/* Modal Header */}
              <div className="p-4 bg-white/80 border-b border-[#7c3aed]/15 flex items-center justify-between sticky top-0 z-10">
                <div className="flex items-center gap-2.5 min-w-0 pr-2">
                  <div className="giot">
                    {getLessonIcon(selectedLesson.iconType)}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-[color:var(--color-ink)] text-[1.0625rem]">
                      {selectedLesson.title}
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => {
                      const fullReadText = `${selectedLesson.title}. Tình huống: ${selectedLesson.scenario.story}. Dấu hiệu nhận biết: ${selectedLesson.redFlags.join('. ')}. Cách xử lý: ${selectedLesson.goldenRules.join('. ')}`;
                      speakText(fullReadText);
                    }}
                    className={`grid w-14 place-items-center rounded-full ${
                      isSpeaking ? 'nut-tim' : 'nut-trang'
                    }`}
                    aria-label={isSpeaking ? t('Dừng') : t('Đọc to')}
                  >
                    {isSpeaking ? <VolumeX size={24} /> : <Volume2 size={24} />}
                  </button>

                  <button
                    onClick={() => {
                      stopSpeaking();
                      setSelectedLesson(null);
                    }}
                    aria-label={t("Đóng")}
                    className="nut-trang grid w-14 place-items-center rounded-full"
                  >
                    <X size={24} aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Modal Body (Scrollable) */}
              <div className="p-4 sm:p-6 overflow-y-auto space-y-5 text-slate-800">
                {/* Story / Scenario */}
                <div className="kinh rounded-[26px] p-4 sm:p-5 ">
                  <h4 className="font-bold text-[14px] text-purple-700 mb-2 flex items-center gap-1.5">
                    <Users size={15} />
                    {lang === 'en' ? 'Simulated Scenario' : 'Tình huống'}
                  </h4>
                  <p className="text-[16px] text-slate-700 leading-relaxed mb-3">
                    {selectedLesson.scenario.story}
                  </p>

                  {/* Scammer Quote */}
                  <div className="bg-rose-50 border-l-4 border-rose-500 rounded-r-xl p-3 text-[14px] text-rose-950 italic">
                    <span className="font-bold not-italic block text-rose-700 mb-0.5">
                      {lang === 'en' ? 'Typical Scammer Line:' : 'Lời kẻ lừa đảo thường nói:'}
                    </span>
                    {selectedLesson.scenario.scammerQuote}
                  </div>
                </div>

                {/* Red Flags */}
                <div className="kinh rounded-[26px] p-4 sm:p-5">
                  <h4 className="font-bold text-[14px] text-red-700 mb-2.5 flex items-center gap-1.5">
                    <AlertOctagon size={15} />
                    {lang === 'en' ? 'Critical Red Flags' : 'Dấu hiệu'}
                  </h4>
                  <ul className="space-y-2">
                    {selectedLesson.redFlags.map((flag, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-[16px] text-slate-700">
                        <span className="w-4 h-4 rounded-full bg-red-100 text-red-600 flex items-center justify-center font-bold text-[14px] shrink-0 mt-0.5">
                          ✕
                        </span>
                        <span className="leading-snug">{flag}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Golden Rules */}
                <div className="kinh rounded-[26px] p-4 sm:p-5">
                  <h4 className="font-bold text-[14px] text-emerald-800 mb-2.5 flex items-center gap-1.5">
                    <ShieldCheck size={15} />
                    {lang === 'en' ? 'Khoan Đã Defense Actions' : xungHo('Bác làm gì')}
                  </h4>
                  <ul className="space-y-2">
                    {selectedLesson.goldenRules.map((rule, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-[16px] text-emerald-950 font-medium">
                        <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                        <span className="leading-snug">{rule}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Interactive Practice Quiz */}
                <div className="kinh rounded-[26px] p-4 sm:p-5 ">
                  <div className="flex items-center gap-2 mb-2">
                    <HelpCircle className="w-5 h-5 text-purple-600" />
                    <h4 className="font-extrabold text-sm text-[#2e1065]">
                      {lang === 'en' ? 'Quick Reflex Quiz' : 'Thử một câu'}
                    </h4>
                  </div>
                  
                  <p className="text-[16px] text-slate-800 font-bold mb-3">
                    {selectedLesson.quiz.question}
                  </p>

                  <div className="space-y-2">
                    {selectedLesson.quiz.options.map((opt, optIdx) => {
                      const selectedIdx = quizState[selectedLesson.id];
                      const isSelected = selectedIdx === optIdx;
                      const hasAnswered = selectedIdx !== undefined && selectedIdx !== null;

                      let btnStyle = 'bg-white border-[#9a80d3] text-[color:var(--color-ink)]';
                      if (hasAnswered) {
                        if (opt.isCorrect) {
                          btnStyle = 'bg-emerald-50 border-emerald-400 text-emerald-900 font-bold';
                        } else if (isSelected && !opt.isCorrect) {
                          btnStyle = 'bg-rose-50 border-rose-400 text-rose-900 font-bold';
                        } else {
                          btnStyle = 'bg-slate-50 border-slate-200 text-slate-400 opacity-60';
                        }
                      }

                      return (
                        <div key={optIdx} className="space-y-1">
                          <button
                            disabled={hasAnswered}
                            onClick={() => {
                              setQuizState(prev => ({ ...prev, [selectedLesson.id]: optIdx }));
                            }}
                            className={`w-full p-3 rounded-2xl border text-left text-[16px] transition-all flex items-start gap-2.5 ${btnStyle}`}
                          >
                            <span className="w-5 h-5 rounded-full border flex items-center justify-center font-bold text-[14px] shrink-0 mt-0.5">
                              {String.fromCharCode(65 + optIdx)}
                            </span>
                            <span className="leading-snug">{opt.text}</span>
                          </button>

                          {hasAnswered && (isSelected || opt.isCorrect) && (
                            <p className={`text-[14px] px-3 py-1 rounded-lg ${
                              opt.isCorrect ? 'text-emerald-700 bg-emerald-50/60 font-semibold' : 'text-rose-700 bg-rose-50/60'
                            }`}>
                              {opt.explanation}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {quizState[selectedLesson.id] !== undefined && quizState[selectedLesson.id] !== null && (
                    <div className="mt-3 pt-3 border-t border-purple-50 flex items-center justify-between">
                      <span className="text-[14px] font-bold text-emerald-700 flex items-center gap-1">
                        <Award size={15} />
                        {lang === 'en' ? 'Reflex practice recorded!' : xungHo('Bác đã làm xong!')}
                      </span>
                      <button
                        onClick={() => {
                          setQuizState(prev => ({ ...prev, [selectedLesson.id]: null }));
                        }}
                        className="text-[14px] font-bold text-purple-700 hover:underline"
                      >
                        {lang === 'en' ? 'Retry Quiz' : 'Làm lại'}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="p-4 bg-white border-t border-purple-100 flex items-center justify-between">
                <button
                  onClick={() => {
                    stopSpeaking();
                    setSelectedLesson(null);
                  }}
                  className="nut-tim block mx-auto w-full py-3 rounded-[28px] font-bold text-[16px] text-center"
                >
                  {lang === 'en' ? 'Done & Return' : xungHo('Bác đã hiểu và nắm rõ')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
