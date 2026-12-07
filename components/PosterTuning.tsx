"use client";

import { createContext, useContext } from "react";
import { DEFAULT_TUNING, type PosterTuning } from "@/lib/posterTuning";
import { DEFAULT_PINKY, type PinkyTuning } from "@/lib/pinky";

const PosterCtx = createContext<PosterTuning>(DEFAULT_TUNING);
export const PosterTuningProvider = PosterCtx.Provider;
export const usePosterTuning = () => useContext(PosterCtx);

const PinkyCtx = createContext<PinkyTuning>(DEFAULT_PINKY);
export const PinkyTuningProvider = PinkyCtx.Provider;
export const usePinkyTuning = () => useContext(PinkyCtx);
