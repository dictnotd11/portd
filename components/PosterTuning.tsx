"use client";

import { createContext, useContext } from "react";
import { DEFAULT_TUNING, type PosterTuning } from "@/lib/posterTuning";

const PosterCtx = createContext<PosterTuning>(DEFAULT_TUNING);
export const PosterTuningProvider = PosterCtx.Provider;
export const usePosterTuning = () => useContext(PosterCtx);
