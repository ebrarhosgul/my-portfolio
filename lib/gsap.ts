'use client';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

let isRegistered = false;

export function registerGSAPPlugins() {
  if (typeof window === 'undefined' || isRegistered) return;

  gsap.registerPlugin(ScrollTrigger);
  isRegistered = true;
}

if (typeof window !== 'undefined') {
  registerGSAPPlugins();
}

export { gsap, ScrollTrigger };
