"use client";

import { useSyncExternalStore } from "react";

const noSubscribe = () => () => {};

/** Текущий год: в HTML — год сборки, в браузере — настоящий (страница собрана заранее) */
export default function CurrentYear({ builtYear }) {
  return useSyncExternalStore(noSubscribe, () => new Date().getFullYear(), () => builtYear);
}
