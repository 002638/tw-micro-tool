import React, { useState } from 'react';
import { ChevronDown, ChevronUp, ExternalLink, Sparkles } from 'lucide-react';
import { AffiliateCardItem } from '../data/toolsConfig';
import { useI18n } from '../i18n/I18nContext';

interface CompactPromoStripProps {
  sectionId: string;
  heading: string;
  subHint?: string;
  items: AffiliateCardItem[];
  highlightedId?: string | null;
  defaultExpanded?: boolean;
}

export const CompactPromoStrip: React.FC<CompactPromoStripProps> = ({
  sectionId,
  heading,
  subHint,
  items,
  highlightedId = null,
  defaultExpanded = false,
}) => {
  const { t } = useI18n();
  const [expanded, setExpanded] = useState<boolean>(defaultExpanded);
  const [noticeId, setNoticeId] = useState<string | null>(null);

  if (items.length === 0) return null;

  return (
    <section
      id={sectionId}
      aria-labelledby={`${sectionId}-heading`}
      className="mt-8 pt-2"
    >
      <div className="bento-card-static overflow-hidden">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="w-full min-h-[56px] px-5 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[var(--bg-subtle)]/60 transition-colors"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1 font-extrabold text-[#D94E43] dark:text-[#FF9E96]">
                <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {t('promoLabel')}
              </span>
              {subHint && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{subHint}</span>
                </>
              )}
            </div>
            <h2
              id={`${sectionId}-heading`}
              className="mt-0.5 font-display text-sm sm:text-[15px] font-bold text-[var(--text-primary)]"
            >
              {heading}
            </h2>
          </div>

          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[var(--bg-canvas)] border-2 border-[var(--border-notebook)] text-xs font-extrabold text-[var(--text-primary)] whitespace-nowrap shrink-0">
            <span>{expanded ? t('promoToggleHide') : t('promoToggleShow')}</span>
            {expanded ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </span>
        </button>

        {expanded && (
          <div className="px-5 pb-5 pt-2 border-t-2 border-[var(--border-notebook)]">
            <div
              className={`mt-3 grid grid-cols-1 gap-3.5 ${
                items.length >= 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'
              }`}
            >
              {items.map((item) => {
                const isHighlighted = highlightedId === item.id;
                return (
                  <div
                    key={item.id}
                    className={`rounded-[18px] p-4 border-2 flex flex-col justify-between transition-all ${
                      isHighlighted
                        ? 'bg-[#E9FAF8] dark:bg-[#1B3634] border-[#4ECDC4]'
                        : 'bg-[var(--bg-canvas)] border-[var(--border-notebook)]'
                    }`}
                  >
                    <div>
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                          isHighlighted
                            ? 'bg-[#4ECDC4] text-[#173533]'
                            : 'bg-[#FFF8E1] dark:bg-[#3A301B] text-[#9A6700] dark:text-[#FFD97D]'
                        }`}
                      >
                        {item.category}
                      </span>
                      <h3 className="mt-2 font-display text-sm font-bold text-[var(--text-primary)] leading-snug">
                        {item.title}
                      </h3>
                      {item.description && (
                        <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                          {item.description}
                        </p>
                      )}
                    </div>

                    <div className="mt-4">
                      <button
                        type="button"
                        onClick={() =>
                          setNoticeId((prev) => (prev === item.id ? null : item.id))
                        }
                        className={`tactile-btn w-full min-h-[42px] px-4 py-2 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                          isHighlighted
                            ? 'bg-[#4ECDC4] text-[#173533]'
                            : 'bg-[#FFD166] dark:bg-[#D9A73B] text-[#2D3142]'
                        }`}
                      >
                        <span className="truncate">{item.ctaText}</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      </button>
                      {noticeId === item.id && (
                        <p className="mt-2 text-[11px] text-[var(--text-secondary)]">
                          {t('promoPlaceholderNote')}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
