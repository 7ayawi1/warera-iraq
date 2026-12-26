import React from 'react';
import {
  Bot,
  Send,
  Copy,
  Check,
  Trash2,
  Sparkles,
  Settings,
} from 'lucide-react';
import type { AdminConfig, IraqSnapshot } from '../types';
import { askAiAdvisor, buildIraqContextSummary } from '../lib/aiAdvisor';
import { copyText } from '../lib/format';
import { MinistryBanner } from '../components/Atoms';

interface AiAssistantPageProps {
  snap: IraqSnapshot;
  config: AdminConfig;
  initialPrompt?: string | null;
  onConsumeInitialPrompt: () => void;
  onOpenAdmin: () => void;
}

interface ChatMsg {
  id: string;
  role: 'user' | 'ai';
  text: string;
  source?: 'local' | 'gemini' | 'openai';
  note?: string;
}

const PERSONAS = [
  { id: 'all', label: 'المستشار العام للدولة' },
  { id: 'defense', label: 'مستشار الدفاع والتوسع' },
  { id: 'foreign', label: 'مستشار الخارجية والتحالف' },
  { id: 'interior', label: 'مستشار الداخلية والكونغرس' },
  { id: 'economy', label: 'مستشار الاقتصاد والخزينة' },
  { id: 'education', label: 'مستشار التعليم والتأهيل' },
];

const QUICK_PROMPTS = [
  'أعطني تقييماً شاملاً لوضع العراق الحالي في WarEra.',
  'ما هي أفضل خطة توسع عسكرية بناءً على أقرب الموارد الاستراتيجية؟',
  'حلل اقتصاد العراق وأسعار السوق والضرائب وكيف نزيد السيولة.',
  'ما وضع تحالف P.A.S.T.A. وتهديدات الجيران ومواثيق الدفاع؟',
  'كيف نستثمر المرتبة #2 عالمياً بالتعداد النشط لرفع الداميج؟',
  'اكتب لي تقرير ديسكورد رسمي جاهز للنشر الآن.',
];

export const AiAssistantPage: React.FC<AiAssistantPageProps> = ({
  snap,
  config,
  initialPrompt,
  onConsumeInitialPrompt,
  onOpenAdmin,
}) => {
  const [persona, setPersona] = React.useState('all');
  const [input, setInput] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [showContext, setShowContext] = React.useState(false);
  const [messages, setMessages] = React.useState<ChatMsg[]>([
    {
      id: 'welcome',
      role: 'ai',
      source: config.aiProvider,
      text: `أهلاً بك في غرفة المستشار الذكي لجمهورية العراق (WarEra).\nأنا متصل بالبيانات الحية للدولة (${snap.iraqRegions.length} أقاليم، ${snap.iraq.allies.length} حليف، ${snap.activeBattles.length} معركة نشطة، وخزينة ${snap.iraq.money.toFixed(1)} عملة).\nاختر تخصص المستشار من القائمة الجانبية أو اسألني أي سؤال عن الدفاع أو الاقتصاد أو الخارجية أو الداخلية أو التعليم!`,
    },
  ]);

  const endRef = React.useRef<HTMLDivElement>(null);

  const sendMessage = React.useCallback(
    async (text: string) => {
      const q = text.trim();
      if (!q || loading) return;
      const userMsg: ChatMsg = { id: `u-${Date.now()}`, role: 'user', text: q };
      setMessages((prev) => [...prev, userMsg]);
      setInput('');
      setLoading(true);
      try {
        const res = await askAiAdvisor(
          q,
          snap,
          config,
          persona === 'all' ? undefined : persona
        );
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'ai',
            text: res.text,
            source: res.source,
            note: res.note,
          },
        ]);
      } finally {
        setLoading(false);
        setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
      }
    },
    [loading, snap, config, persona]
  );

  React.useEffect(() => {
    if (initialPrompt) {
      onConsumeInitialPrompt();
      void sendMessage(initialPrompt);
    }
  }, [initialPrompt, onConsumeInitialPrompt, sendMessage]);

  const handleCopy = async (id: string, text: string) => {
    const ok = await copyText(text);
    if (ok) {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    }
  };

  const providerBadge =
    config.aiProvider === 'gemini' && config.aiApiKey
      ? 'Gemini Live'
      : config.aiProvider === 'openai' && config.aiApiKey
        ? 'OpenAI Live'
        : 'المحرك الذكي المحلي (مرتبط بالبيانات الحية)';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <MinistryBanner
        kicker="STRATEGIC AI ADVISOR · المستشار الاستراتيجي بالذكاء الاصطناعي"
        title="مساعد AI لقيادة جمهورية العراق والوزارات الست"
        description="يقرأ المساعد جميع بيانات العراق الحية (الخزينة، الأقاليم، المخابئ، أهداف التوسع، التحالف، الكونغرس، السوق والمعارك). يعمل فوراً بالوضع المحلي، ويمكن ربطه بمفتاح Gemini أو OpenAI من لوحة التحكم."
        accent="gold"
        extra={
          <button type="button" className="btn" onClick={onOpenAdmin}>
            <Settings size={15} />
            <span>إعدادات نموذج AI</span>
          </button>
        }
      />

      <div className="chat-shell">
        <aside className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <div className="field-label">الوضع الحالي</div>
            <span className="pill gold">
              <Sparkles size={12} /> {providerBadge}
            </span>
          </div>

          <div>
            <div className="field-label">تخصص المستشار</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              {PERSONAS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`nav-item ${persona === p.id ? 'active-gold' : ''}`}
                  style={{ fontSize: '0.8rem', padding: '7px 10px' }}
                  onClick={() => setPersona(p.id)}
                >
                  <Bot size={14} />
                  <span>{p.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="field-label">أسئلة جاهزة</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  className="btn btn-sm"
                  style={{ justifyContent: 'flex-start', textAlign: 'right', whiteSpace: 'normal', lineHeight: 1.4 }}
                  onClick={() => void sendMessage(q)}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <button type="button" className="btn btn-sm" onClick={() => setShowContext((s) => !s)}>
            {showContext ? 'إخفاء السياق الحي' : 'عرض السياق الحي المرسل للذكاء'}
          </button>
          {showContext && (
            <pre
              className="hero-stat-box mono"
              style={{ fontSize: '0.68rem', maxHeight: 180, overflowY: 'auto', margin: 0, whiteSpace: 'pre-wrap' }}
            >
              {buildIraqContextSummary(snap, config)}
            </pre>
          )}
        </aside>

        <section className="panel" style={{ display: 'flex', flexDirection: 'column', padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Bot size={18} style={{ color: 'var(--gold-text)' }} />
              <strong>{PERSONAS.find((p) => p.id === persona)?.label}</strong>
            </div>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setMessages((prev) => prev.slice(0, 1))}
            >
              <Trash2 size={13} /> مسح المحادثة
            </button>
          </div>

          <div className="chat-messages">
            {messages.map((m) => (
              <div key={m.id} className={`msg-bubble ${m.role}`}>
                {m.note && (
                  <div style={{ fontSize: '0.72rem', color: 'var(--amber-text)', marginBottom: 6 }}>
                    {m.note}
                  </div>
                )}
                <div>{m.text}</div>
                {m.role === 'ai' && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, paddingTop: 6, borderTop: '1px solid var(--border-subtle)', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    <span>المصدر: {m.source === 'gemini' ? 'Gemini API' : m.source === 'openai' ? 'OpenAI API' : 'تحليل محلي مباشر'}</span>
                    <button type="button" className="btn btn-sm" style={{ padding: '2px 8px' }} onClick={() => void handleCopy(m.id, m.text)}>
                      {copiedId === m.id ? <Check size={12} /> : <Copy size={12} />}
                      <span>{copiedId === m.id ? 'نُسخ' : 'نسخ'}</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="msg-bubble ai" style={{ color: 'var(--text-muted)' }}>
                جارٍ تحليل البيانات الحية للعراق…
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            style={{
              padding: 12,
              borderTop: '1px solid var(--border-subtle)',
              display: 'flex',
              gap: 8,
            }}
          >
            <input
              className="input"
              placeholder="اكتب سؤالك عن الدفاع أو الاقتصاد أو التحالف أو الكونغرس…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit" className="btn btn-primary" disabled={loading || !input.trim()}>
              <Send size={15} />
              <span>إرسال</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
