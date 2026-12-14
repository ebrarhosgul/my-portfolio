'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { getImageProps } from 'next/image';
import { FaLinkedinIn, FaGithub } from 'react-icons/fa';
import dynamic from 'next/dynamic';
import { trackEvent } from '@/lib/analytics';

const Beams = dynamic(() => import('./Beams'), {
  ssr: false,
});

const Hero = () => {
  const containerRef = useRef<HTMLElement>(null);
  const mobileVideoRef = useRef<HTMLVideoElement>(null);

  const [shouldMountBeams, setShouldMountBeams] = useState(false);
  const [isBeamsReady, setIsBeamsReady] = useState(false);

  const [shouldMountMobileVideo, setShouldMountMobileVideo] = useState(false);
  const [isMobileVideoReady, setIsMobileVideoReady] = useState(false);
  const [isHeroInView, setIsHeroInView] = useState(true);

  const handleBeamsReady = useCallback(() => {
    setIsBeamsReady(true);
  }, []);

  useEffect(() => {
    const desktopQuery = window.matchMedia('(min-width: 768px)');
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let idleId: number | null = null;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const clearScheduledVideo = () => {
      if (idleId !== null && 'cancelIdleCallback' in window) {
        window.cancelIdleCallback(idleId);
        idleId = null;
      }
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
    };

    const syncMedia = () => {
      clearScheduledVideo();

      if (motionQuery.matches) {
        setShouldMountBeams(false);
        setIsBeamsReady(false);
        setShouldMountMobileVideo(false);
        setIsMobileVideoReady(false);
        return;
      }

      if (desktopQuery.matches) {
        setShouldMountBeams(true);
        setShouldMountMobileVideo(false);
        setIsMobileVideoReady(false);
      } else {
        setShouldMountBeams(false);
        setIsBeamsReady(false);

        const activateMobileVideo = () => {
          setShouldMountMobileVideo(true);
        };

        if ('requestIdleCallback' in window) {
          idleId = window.requestIdleCallback(activateMobileVideo, {
            timeout: 500,
          });
        } else {
          timeoutId = setTimeout(activateMobileVideo, 150);
        }
      }
    };

    syncMedia();

    desktopQuery.addEventListener('change', syncMedia);
    motionQuery.addEventListener('change', syncMedia);

    return () => {
      clearScheduledVideo();
      desktopQuery.removeEventListener('change', syncMedia);
      motionQuery.removeEventListener('change', syncMedia);
    };
  }, []);

  useEffect(() => {
    if (!shouldMountMobileVideo) return;

    const section = containerRef.current;
    if (!section) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsHeroInView(entry.isIntersecting);
      },
      { rootMargin: '100px 0px', threshold: 0 },
    );

    observer.observe(section);

    return () => observer.disconnect();
  }, [shouldMountMobileVideo]);

  useEffect(() => {
    const video = mobileVideoRef.current;
    if (!video || !shouldMountMobileVideo) return;

    if (isHeroInView) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [isHeroInView, shouldMountMobileVideo]);

  const {
    props: { srcSet: desktopPosterSrcSet },
  } = getImageProps({
    alt: '',
    width: 1920,
    height: 1080,
    priority: true,
    sizes: '100vw',
    src: '/images/beams-poster.webp',
  });

  const { props: mobilePosterImgProps } = getImageProps({
    alt: '',
    width: 720,
    height: 1280,
    priority: true,
    sizes: '100vw',
    src: '/images/beams-poster-mobile.webp',
  });

  return (
    <section id="hero" ref={containerRef} aria-label="Introduction">
      <div className="absolute inset-0 w-full h-full z-0" aria-hidden="true">
        <picture>
          <source
            media="(min-width: 768px)"
            srcSet={desktopPosterSrcSet}
            sizes="100vw"
          />
          <img
            {...mobilePosterImgProps}
            alt=""
            className="absolute inset-0 w-full h-full object-cover"
          />
        </picture>

        {shouldMountBeams && (
          <div
            className={`absolute inset-0 w-full h-full transition-opacity duration-700 ${
              isBeamsReady ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <Beams
              beamWidth={3}
              beamHeight={30}
              beamNumber={20}
              lightColor="#83a2d2"
              speed={1.5}
              noiseIntensity={1.25}
              scale={0.2}
              rotation={45}
              onReady={handleBeamsReady}
            />
          </div>
        )}

        {shouldMountMobileVideo && (
          <video
            ref={mobileVideoRef}
            autoPlay
            muted
            loop
            playsInline
            preload="none"
            poster="/images/beams-poster-mobile.webp"
            onPlaying={() => setIsMobileVideoReady(true)}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
              isMobileVideoReady ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <source src="/videos/beams-mobile.webm" type="video/webm" />
            <source src="/videos/beams-mobile.mp4" type="video/mp4" />
          </video>
        )}
      </div>

      <div className="hero-content">
        <div className="name-badge hero-badge-reveal">
          <div className="pulse" aria-hidden="true"></div>
          <span>Ebrar Hosgul — Frontend Dev.</span>
        </div>

        <h1 className="title">
          <span className="hero-line-mask">
            <span className="hero-line hero-reveal-up hero-delay-0">
              Architecting
            </span>
          </span>{' '}
          <span className="hero-line-mask">
            <span className="hero-line hero-reveal-up hero-delay-1">
              <span className="title-gradient">Digital Perfection</span>
            </span>
          </span>
        </h1>

        <div className="subtitle-wrapper">
          <p className="subtitle hero-reveal-up hero-delay-2">
            Engineering robust digital products with a focus on architectural
            scalability. Blending technical depth with fluid motion for the
            modern web.
          </p>
        </div>

        <div className="cta-buttons-mask">
          <div className="cta-buttons hero-reveal-up hero-delay-3">
            <a
              href="#projects"
              className="bg-white text-black font-bold hover:scale-105 transition-transform shadow-[0_0_20px_rgba(255,255,255,0.3)]"
              onClick={() =>
                trackEvent('button_click', {
                  label: 'View Projects',
                  location: 'hero',
                })
              }
            >
              View Projects
            </a>

            <a
              href="#contact"
              className="bg-white/5 backdrop-blur-md border border-white/10 text-white font-medium hover:bg-white/10 transition-colors"
              onClick={() =>
                trackEvent('button_click', {
                  label: 'Contact Me',
                  location: 'hero',
                })
              }
            >
              Contact Me
            </a>
          </div>
        </div>

        <div className="hero-social-container hero-social-reveal">
          <a
            href="https://www.linkedin.com/in/ebrarhosgul/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Visit Ebrar's LinkedIn Profile"
            onClick={() =>
              trackEvent('social_click', {
                label: 'LinkedIn',
                location: 'hero',
              })
            }
          >
            <FaLinkedinIn aria-hidden="true" />
          </a>
          <a
            href="https://github.com/ebrarhosgul"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Visit Ebrar's GitHub Profile"
            onClick={() =>
              trackEvent('social_click', {
                label: 'GitHub',
                location: 'hero',
              })
            }
          >
            <FaGithub aria-hidden="true" />
          </a>
        </div>
      </div>

      <div className="scroll-wrapper" aria-hidden="true">
        <span className="scroll-text">Scroll to explore</span>
        <div className="scroll-line"></div>
      </div>
    </section>
  );
};

export default Hero;
