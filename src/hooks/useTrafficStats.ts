import { useCallback, useEffect, useState } from 'react';
import { ToolId } from '../data/toolsConfig';
import {
  DetailedTrafficStats,
  fetchDetailedTrafficStats,
  readCachedTraffic,
  recordOrLoadSiteVisit,
  recordToolView as recordToolViewService,
  TrafficSummaryData,
} from '../services/trafficStats';

export interface UseTrafficStatsReturn {
  summary: TrafficSummaryData | null;
  details: DetailedTrafficStats | null;
  isLoadingSummary: boolean;
  isLoadingDetails: boolean;
  isOfflineFallback: boolean;
  recordToolView: (toolId: ToolId) => void;
  loadDetailedStats: (forceRefresh?: boolean) => Promise<boolean>;
}

export function useTrafficStats(): UseTrafficStatsReturn {
  const cached = readCachedTraffic();
  const [summary, setSummary] = useState<TrafficSummaryData | null>(cached?.summary ?? null);
  const [details, setDetails] = useState<DetailedTrafficStats | null>(cached?.details ?? null);
  const [isLoadingSummary, setIsLoadingSummary] = useState<boolean>(!cached?.summary);
  const [isLoadingDetails, setIsLoadingDetails] = useState<boolean>(false);
  const [isOfflineFallback, setIsOfflineFallback] = useState<boolean>(false);

  useEffect(() => {
    let active = true;

    const bootVisit = async () => {
      try {
        const freshSummary = await recordOrLoadSiteVisit();
        if (!active) return;
        setSummary(freshSummary);
        setIsOfflineFallback(false);
      } catch {
        if (!active) return;
        const fallback = readCachedTraffic();
        if (fallback?.summary) {
          setSummary(fallback.summary);
        }
        setIsOfflineFallback(true);
      } finally {
        if (active) {
          setIsLoadingSummary(false);
        }
      }
    };

    void bootVisit();

    return () => {
      active = false;
    };
  }, []);

  const recordToolView = useCallback((toolId: ToolId) => {
    void recordToolViewService(toolId).catch(() => {
      // Non-blocking: tool remains 100% usable even if Firestore is unavailable
    });
  }, []);

  const loadDetailedStats = useCallback(async (forceRefresh = false): Promise<boolean> => {
    setIsLoadingDetails(true);
    try {
      const freshDetails = await fetchDetailedTrafficStats(forceRefresh);
      setDetails(freshDetails);
      setSummary({
        totalVisits: freshDetails.totalVisits,
        todayVisits: freshDetails.todayVisits,
        todayDateKey: freshDetails.todayDateKey,
      });
      setIsOfflineFallback(false);
      return true;
    } catch {
      const fallback = readCachedTraffic();
      if (fallback?.details) {
        setDetails(fallback.details);
      }
      setIsOfflineFallback(true);
      return false;
    } finally {
      setIsLoadingDetails(false);
    }
  }, []);

  return {
    summary,
    details,
    isLoadingSummary,
    isLoadingDetails,
    isOfflineFallback,
    recordToolView,
    loadDetailedStats,
  };
}
