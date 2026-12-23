import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  ExternalLink,
  Info,
  MessageCircle,
  Phone,
  RotateCcw,
  Send,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { DM_PROMO_ITEMS } from '../data/toolsConfig';
import { useI18n } from '../i18n/I18nContext';
import { LocalizedText } from '../i18n/types';
import { CompactPromoStrip } from './CompactPromoStrip';
import {
  buildLineIdLink,
  buildWhatsAppLink,
  MessengerPlatform,
  normalizeTaiwanPhone,
  TAIWAN_MESSAGE_TEMPLATES,
} from '../utils/directMessage';

async function copyTextSafe(text: string): Promise<boolean> {
  if (!text) return false;
  let success = false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      success = true;
    }
  } catch {
    success = false;
  }

  if (!success) {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.left = '-9999px';
      document.body.appendChild(textarea);
      textarea.select();
      success = document.execCommand('copy');
      document.body.removeChild(textarea);
    } catch {
      success = false;
    }
  }
  return success;
}

const DL: Record<string, LocalizedText> = {
  openLineTab: {
    'zh-TW': '開啟 LINE 加好友 / 搜尋',
    en: 'Open LINE ID Chat',
    vi: 'Mở LINE bằng ID',
    id: 'Buka Chat LINE ID',
    tl: 'Buksan ang LINE ID',
    th: 'เปิดแชท LINE ID',
  },
  lineIdLabel: {
    'zh-TW': '對方的 LINE ID（一般帳號或官方帳號 @ID）',
    en: 'LINE ID (Personal or @Official)',
    vi: 'LINE ID (Cá nhân hoặc @Official)',
    id: 'LINE ID (Pribadi atau @Official)',
    tl: 'LINE ID (Personal o @Official)',
    th: 'LINE ID (ส่วนตัว หรือ @Official)',
  },
  msgLabel: {
    'zh-TW': '預填開場白訊息（選填，可一鍵帶入）',
    en: 'Pre-filled Message (Optional)',
    vi: 'Tin nhắn mẫu điền sẵn (Tùy chọn)',
    id: 'Pesan Pembuka (Opsional)',
    tl: 'Mensahe (Opsyonal)',
    th: 'ข้อความทักทายล่วงหน้า (ไม่บังคับ)',
  },
  linkPreview: {
    'zh-TW': '產生的傳訊連結預覽',
    en: 'Generated Chat Link Preview',
    vi: 'Xem trước liên kết nhắn tin',
    id: 'Pratinjau Tautan Chat',
    tl: 'Preview ng Chat Link',
    th: 'ตัวอย่างลิงก์แชทที่สร้าง',
  },
  copyLink: {
    'zh-TW': '複製傳訊連結',
    en: 'Copy Link',
    vi: 'Sao chép link',
    id: 'Salin Tautan',
    tl: 'Kopyahin Link',
    th: 'คัดลอกลิงก์',
  },
  copyMsg: {
    'zh-TW': '複製訊息模板',
    en: 'Copy Message',
    vi: 'Sao chép tin nhắn',
    id: 'Salin Pesan',
    tl: 'Kopyahin Mensahe',
    th: 'คัดลอกข้อความ',
  },
};

export const DirectMessageTool: React.FC<{ isActive: boolean }> = ({ isActive }) => {
  const [platform, setPlatform] = useState<MessengerPlatform>('whatsapp');
  const [phoneInput, setPhoneInput] = useState<string>('');
  const [lineIdInput, setLineIdInput] = useState<string>('');
  const [messageText, setMessageText] = useState<string>('');

  const { t, pick } = useI18n();
  const { showToast } = useToast();
  const [copiedMessage, setCopiedMessage] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [copiedPhone, setCopiedPhone] = useState<boolean>(false);

  const parsedPhone = useMemo(() => normalizeTaiwanPhone(phoneInput), [phoneInput]);
  const parsedLineId = useMemo(() => buildLineIdLink(lineIdInput), [lineIdInput]);

  const whatsAppUrl = useMemo(
    () =>
      parsedPhone.isValid
        ? buildWhatsAppLink(parsedPhone.international, messageText)
        : '',
    [parsedPhone, messageText]
  );

  const activeTargetUrl = platform === 'whatsapp' ? whatsAppUrl : parsedLineId.url;
  const canLaunch =
    platform === 'whatsapp' ? parsedPhone.isValid : parsedLineId.isValid;

  const handleApplyTemplate = (text: string) => {
    setMessageText(text);
  };

  const handleCopyMessage = async () => {
    const ok = await copyTextSafe(messageText.trim());
    if (ok) {
      setCopiedMessage(true);
      showToast(t('toastCopied'), 'mint');
      window.setTimeout(() => setCopiedMessage(false), 2200);
    }
  };

  const handleCopyLink = async () => {
    if (!activeTargetUrl) return;
    const ok = await copyTextSafe(activeTargetUrl);
    if (ok) {
      setCopiedLink(true);
      showToast(t('toastCopied'), 'mint');
      window.setTimeout(() => setCopiedLink(false), 2200);
    }
  };

  const handleCopyPhoneForLine = async () => {
    const valueToCopy = parsedPhone.isValid
      ? parsedPhone.normalizedLocal
      : phoneInput.trim();
    const ok = await copyTextSafe(valueToCopy);
    if (ok) {
      setCopiedPhone(true);
      showToast(t('toastCopied'), 'mint');
      window.setTimeout(() => setCopiedPhone(false), 2200);
    }
  };

  const handleReset = () => {
    setPhoneInput('');
    setLineIdInput('');
    setMessageText('');
  };

  return (
    <section
      id="tool-2"
      aria-labelledby="tool-2-heading"
      className={isActive ? 'block' : 'hidden'}
    >
      {/* Section Header */}
      <div className="mb-6">
        <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1 rounded-full bg-[#E9FAF8] dark:bg-[#1B3634] text-xs font-extrabold text-[#147D75] dark:text-[#5CD8CF]">
          <span aria-hidden="true">💬</span>
          <span>免加聯絡人傳訊</span>
          <span aria-hidden="true">·</span>
          <span>台灣 09 門號自動轉 886</span>
        </div>
        <h1
          id="tool-2-heading"
          className="mt-2.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)] text-balance"
        >
          {t('tool_directMessage_full')}
        </h1>
        <p className="mt-2 text-sm sm:text-[15px] text-[var(--text-secondary)] max-w-2xl">
          {t('tool_directMessage_desc')}
        </p>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bento-card-static p-5 sm:p-6">
            {/* Platform Switcher */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-5 border-b-2 border-[var(--border-notebook)]">
              <div
                role="tablist"
                aria-label="選擇傳訊平台"
                className="grid grid-cols-2 p-1.5 bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)] rounded-full w-full sm:w-auto"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={platform === 'whatsapp'}
                  onClick={() => setPlatform('whatsapp')}
                  className={`min-h-[44px] px-4 py-2 text-xs sm:text-sm font-extrabold rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    platform === 'whatsapp'
                      ? 'bg-[#4ECDC4] text-[#173533] shadow-xs'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {t('dm_openWhatsapp')}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={platform === 'line'}
                  onClick={() => setPlatform('line')}
                  className={`min-h-[44px] px-4 py-2 text-xs sm:text-sm font-extrabold rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    platform === 'line'
                      ? 'bg-[#4ECDC4] text-[#173533] shadow-xs'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {pick(DL.openLineTab)}
                </button>
              </div>

              <button
                type="button"
                onClick={handleReset}
                className="tactile-btn-soft inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 text-xs font-bold text-[var(--text-secondary)] bg-[var(--bg-canvas)] whitespace-nowrap shrink-0 self-end sm:self-auto cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                {t('clear')}
              </button>
            </div>

            {/* Contact Input Area */}
            {platform === 'whatsapp' ? (
              <div className="mt-5">
                <label
                  htmlFor="tw-phone-input"
                  className="block text-sm font-bold text-[var(--text-primary)] mb-1.5"
                >
                  {t('dm_phoneLabel')}
                </label>
                <div className="relative">
                  <Phone
                    className="w-4 h-4 text-[var(--text-secondary)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="tw-phone-input"
                    type="tel"
                    inputMode="tel"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="例如：0912-345-678 或 0912345678"
                    className="tactile-input w-full pl-11 pr-4 py-2.5 text-base font-mono font-bold placeholder:font-sans"
                  />
                </div>

                <div className="mt-2.5 min-h-[24px]">
                  {parsedPhone.isValid ? (
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-bold text-[#147D75] dark:text-[#5CD8CF]">
                      <span className="inline-flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        門號格式正確（{parsedPhone.formattedDisplay}）
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-[#1877A8] dark:text-[#74CDF2]">
                        國際格式：{parsedPhone.international}
                      </span>
                    </div>
                  ) : parsedPhone.errorReason ? (
                    <div className="inline-flex items-start gap-1.5 text-xs text-[#9A6700] dark:text-[#FFD97D] font-bold">
                      <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                      <span>{parsedPhone.errorReason}</span>
                    </div>
                  ) : (
                    <p className="text-xs text-[var(--text-secondary)]">
                      支援「0912-345-678」、「0912345678」或「+886 912345678」，系統會自動去除橫線並轉為 886 開頭格式。
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="mt-5 space-y-5">
                <div>
                  <label
                    htmlFor="line-id-input"
                    className="block text-sm font-bold text-[var(--text-primary)] mb-1.5"
                  >
                    {pick(DL.lineIdLabel)}
                  </label>
                  <div className="relative">
                    <MessageCircle
                      className="w-4 h-4 text-[var(--text-secondary)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="line-id-input"
                      type="text"
                      value={lineIdInput}
                      onChange={(e) => setLineIdInput(e.target.value)}
                      placeholder="例如：taiwan_shop88 或 @official_store"
                      className="tactile-input w-full pl-11 pr-4 py-2.5 text-base font-mono font-bold placeholder:font-sans"
                    />
                  </div>
                  <div className="mt-2 min-h-[20px]">
                    {parsedLineId.isValid ? (
                      <span className="inline-flex items-center gap-1 text-xs text-[#147D75] dark:text-[#5CD8CF] font-bold">
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        {parsedLineId.isOfficialAccount
                          ? '已偵測為 LINE 官方帳號（@開頭），點擊可直接開啟聊天/加入頁面'
                          : 'LINE ID 格式正確，可產生一鍵加好友與傳訊跳轉連結'}
                      </span>
                    ) : parsedLineId.errorReason ? (
                      <span className="inline-flex items-start gap-1.5 text-xs text-[#9A6700] dark:text-[#FFD97D] font-bold">
                        <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                        <span>{parsedLineId.errorReason}</span>
                      </span>
                    ) : (
                      <p className="text-xs text-[var(--text-secondary)]">
                        若不知道對方的 LINE ID、只有手機號碼，請參閱下方「台灣人用手機號碼加 LINE 傳訊說明」。
                      </p>
                    )}
                  </div>
                </div>

                {/* Taiwan LINE Phone Number Guardrail Explanation */}
                <div className="pt-4 border-t-2 border-[var(--border-notebook)]">
                  <div className="p-4 rounded-2xl bg-[#EAF7FD] dark:bg-[#1C313D] border-2 border-[#5BC0EB]/35 flex items-start gap-2.5">
                    <Info className="w-4 h-4 text-[#1877A8] dark:text-[#74CDF2] mt-0.5 shrink-0" aria-hidden="true" />
                    <div className="text-xs sm:text-[13px] leading-relaxed text-[var(--text-secondary)] space-y-2">
                      <p className="font-bold text-[var(--text-primary)]">
                        台灣人用「手機號碼」在 LINE 傳訊的防呆說明
                      </p>
                      <p>
                        LINE 基於防詐騙與隱私保護，<strong className="text-[var(--text-primary)]">目前不支援像 WhatsApp 那樣透過網址（line.me）輸入手機號碼直接開啟對話</strong>。若您只有對方的手機號碼：
                      </p>
                      <ul className="list-disc pl-4 space-y-1">
                        <li>
                          <strong className="text-[var(--text-primary)]">方法 A（搜尋門號）：</strong>請複製手機號碼後，打開 LINE App 右上角「加入好友」→「搜尋」→ 選擇「電話號碼」貼上搜尋。
                        </li>
                        <li>
                          <strong className="text-[var(--text-primary)]">方法 B（用 WhatsApp 免加好友）：</strong>若對方有使用 WhatsApp，直接切換上方「開啟 WhatsApp 對話」，輸入 09 門號即可秒開對話框。
                        </li>
                      </ul>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-col sm:flex-row gap-2">
                    <input
                      type="tel"
                      inputMode="tel"
                      aria-label="整理台灣手機號碼供 LINE 搜尋複製"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder="也可在此整理 0912-345-678 門號一鍵複製去 LINE 搜尋"
                      className="tactile-input flex-1 px-4 py-2 text-sm font-mono placeholder:font-sans"
                    />
                    <button
                      type="button"
                      disabled={!phoneInput.trim()}
                      onClick={handleCopyPhoneForLine}
                      className="tactile-btn min-h-[48px] px-5 py-2 text-xs sm:text-sm font-extrabold text-[#173533] bg-[#4ECDC4] disabled:opacity-45 disabled:pointer-events-none whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedPhone ? '已複製乾淨門號！' : '複製門號去 LINE 搜尋'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Quick Message Templates & Message Textarea */}
            <div className="mt-5 pt-5 border-t-2 border-[var(--border-notebook)]">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <label
                  htmlFor="quick-message-text"
                  className="text-sm font-bold text-[var(--text-primary)]"
                >
                  {pick(DL.msgLabel)}
                </label>
                {messageText.trim() && (
                  <button
                    type="button"
                    onClick={handleCopyMessage}
                    className="inline-flex items-center gap-1 text-xs font-extrabold text-[#147D75] dark:text-[#5CD8CF] hover:underline cursor-pointer"
                  >
                    {copiedMessage ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>已複製訊息！</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>僅複製訊息內容</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Template Buttons */}
              <div className="flex flex-wrap gap-2 mb-3">
                {TAIWAN_MESSAGE_TEMPLATES.map((tpl) => {
                  const isActiveTemplate = messageText === tpl.text;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleApplyTemplate(tpl.text)}
                      className={`min-h-[40px] px-3.5 py-1.5 text-xs font-bold rounded-full border-2 transition-all cursor-pointer ${
                        isActiveTemplate
                          ? 'bg-[#5BC0EB] text-[#173242] border-[#5BC0EB]'
                          : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-notebook)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {tpl.label}
                    </button>
                  );
                })}
              </div>

              <textarea
                id="quick-message-text"
                rows={3}
                maxLength={300}
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder="點擊上方台灣常用模板直接帶入，或自行輸入想傳送的訊息內容..."
                className="tactile-input w-full px-4 py-3 text-base sm:text-sm"
              />
              <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
                {platform === 'whatsapp'
                  ? '點選「開啟 WhatsApp 對話」時，這段文字會自動帶入對方的對話輸入框中。'
                  : '跳轉 LINE 加好友頁面時系統不會自動貼上文字，建議先點「複製訊息內容」再過去貼上。'}
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Generated Link Preview & Launch Actions */}
        <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-6">
          <div className="bento-card-static overflow-hidden">
            {/* Result Header */}
            <div className="bg-gradient-to-br from-[#4ECDC4] to-[#5BC0EB] dark:from-[#268D86] dark:to-[#247BA0] text-[#173533] dark:text-white p-5 sm:p-6">
              <div className="inline-block px-3 py-1 rounded-full bg-white/80 dark:bg-black/25 text-xs font-extrabold">
                {platform === 'whatsapp'
                  ? 'WhatsApp 免加聯絡人對話連結'
                  : 'LINE ID 加好友 / 開啟聊天連結'}
              </div>
              <div className="mt-3 bg-white/92 dark:bg-[#262220]/90 rounded-2xl p-4 font-mono font-extrabold text-xl sm:text-2xl tabular-nums tracking-tight break-all text-[#2D3142] dark:text-[#FAF5F0]">
                {platform === 'whatsapp'
                  ? parsedPhone.isValid
                    ? `+${parsedPhone.international}`
                    : '等待輸入 09 門號'
                  : parsedLineId.isValid
                  ? parsedLineId.cleanedId
                  : '等待輸入 LINE ID'}
              </div>
              <p className="mt-2.5 text-xs font-bold opacity-95">
                {platform === 'whatsapp'
                  ? parsedPhone.isValid
                    ? `原輸入門號 ${parsedPhone.formattedDisplay} 已完成國際碼轉換`
                    : '輸入 10 碼台灣手機號碼後，立即產生免加聯絡人傳訊連結'
                  : parsedLineId.isValid
                  ? '點擊下方按鈕將透過 LINE 官方連結開啟加好友／對話視窗'
                  : '輸入對方的 LINE ID 或官方帳號 @ID 即可產生直達連結'}
              </p>
            </div>

            {/* URL Preview & Buttons */}
            <div className="p-5 sm:p-6 space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-display text-sm font-bold text-[var(--text-primary)]">
                    {pick(DL.linkPreview)}
                  </span>
                  {canLaunch && (
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#E9FAF8] dark:bg-[#1B3634] text-[#147D75] dark:text-[#5CD8CF] font-extrabold">
                      Ready
                    </span>
                  )}
                </div>
                <div className="p-3.5 rounded-2xl bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)] font-mono text-xs text-[var(--text-primary)] break-all min-h-[56px] flex items-center">
                  {canLaunch ? (
                    activeTargetUrl
                  ) : (
                    <span className="font-sans text-[var(--text-secondary)]">
                      {platform === 'whatsapp'
                        ? 'https://wa.me/8869xxxxxxxx'
                        : 'https://line.me/ti/p/~line_id'}
                    </span>
                  )}
                </div>
              </div>

              {/* Primary Launch CTA in Mint Soda Green */}
              {canLaunch ? (
                <a
                  href={activeTargetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tactile-btn w-full min-h-[50px] px-5 py-3 font-extrabold text-sm sm:text-base bg-[#4ECDC4] hover:bg-[#41C2B9] text-[#173533] flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {platform === 'whatsapp'
                      ? t('dm_openWhatsapp')
                      : pick(DL.openLineTab)}
                  </span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="w-full min-h-[50px] px-5 py-3 rounded-full font-extrabold text-sm sm:text-base bg-[var(--bg-subtle)] text-[var(--text-secondary)] flex items-center justify-center gap-2 cursor-not-allowed opacity-70"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {platform === 'whatsapp'
                      ? t('dm_phoneLabel')
                      : pick(DL.lineIdLabel)}
                  </span>
                </button>
              )}

              {/* Secondary Copy Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={!canLaunch}
                  onClick={handleCopyLink}
                  className={`tactile-btn-soft min-h-[46px] px-4 py-2.5 text-sm font-extrabold disabled:opacity-45 disabled:pointer-events-none flex items-center justify-center gap-1.5 cursor-pointer ${
                    copiedLink
                      ? 'bg-[#4ECDC4] text-[#173533] border-[#4ECDC4]'
                      : 'bg-[#E9FAF8] dark:bg-[#1B3634] text-[#147D75] dark:text-[#5CD8CF]'
                  }`}
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-4 h-4" aria-hidden="true" />
                      <span>{t('copied')}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" aria-hidden="true" />
                      <span>{pick(DL.copyLink)}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={!messageText.trim()}
                  onClick={handleCopyMessage}
                  className={`tactile-btn-soft min-h-[46px] px-4 py-2.5 text-sm font-extrabold disabled:opacity-45 disabled:pointer-events-none flex items-center justify-center gap-1.5 cursor-pointer ${
                    copiedMessage
                      ? 'bg-[#4ECDC4] text-[#173533] border-[#4ECDC4]'
                      : 'bg-[var(--bg-canvas)] text-[var(--text-primary)]'
                  }`}
                >
                  {copiedMessage ? (
                    <>
                      <Check className="w-4 h-4" aria-hidden="true" />
                      <span>{t('copied')}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" aria-hidden="true" />
                      <span>{pick(DL.copyMsg)}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <CompactPromoStrip
        sectionId="dm-promo-section"
        heading="網拍面交、聯絡陌生號碼，保護個人隱私與包材精選"
        subHint="隱私防護與出貨好物"
        items={DM_PROMO_ITEMS}
      />
    </section>
  );
};
