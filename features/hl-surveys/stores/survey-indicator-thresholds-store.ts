"use client";

import { createJSONStorage, persist } from "zustand/middleware";
import { create } from "zustand";

import {
  DEFAULT_SURVEY_INDICATOR_THRESHOLDS_V1,
  normalizeSurveyIndicatorThresholdsV1,
  type SurveyIndicatorThresholdsV1,
} from "../lib/survey-indicator-thresholds-schema";

const STORAGE_KEY = "mcs-fe-survey-indicator-thresholds-v1";

type SurveyIndicatorThresholdsState = {
  thresholds: SurveyIndicatorThresholdsV1;
  setThresholds: (next: SurveyIndicatorThresholdsV1) => void;
  resetThresholds: () => void;
};

export const useSurveyIndicatorThresholdsStore = create<SurveyIndicatorThresholdsState>()(
  persist(
    (set) => ({
      thresholds: DEFAULT_SURVEY_INDICATOR_THRESHOLDS_V1,
      setThresholds: (next) => {
        set({ thresholds: normalizeSurveyIndicatorThresholdsV1(next) });
      },
      resetThresholds: () => {
        set({ thresholds: DEFAULT_SURVEY_INDICATOR_THRESHOLDS_V1 });
      },
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ thresholds: s.thresholds }),
      merge: (persistedState, currentState) => {
        if (persistedState === null || typeof persistedState !== "object") {
          return currentState;
        }
        const rec = persistedState as Record<string, unknown>;
        const raw = rec.thresholds;
        if (raw === null || typeof raw !== "object") {
          return currentState;
        }
        return {
          ...currentState,
          thresholds: normalizeSurveyIndicatorThresholdsV1({
            ...DEFAULT_SURVEY_INDICATOR_THRESHOLDS_V1,
            ...(raw as Partial<SurveyIndicatorThresholdsV1>),
            version: 1,
          }),
        };
      },
    },
  ),
);
