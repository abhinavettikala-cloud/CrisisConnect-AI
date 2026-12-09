import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useAuth } from '../context/AuthContext';
import { useWebGL } from '../hooks/useWebGL';
import { useReducedMotion } from '../hooks/useReducedMotion';
import LandingNavbar from '../components/landing/LandingNavbar';
import HeroSection from '../components/landing/HeroSection';
import ProblemSection from '../components/landing/ProblemSection';
import SwarmSection from '../components/landing/SwarmSection';
import HowItWorksSection, { WORKFLOW_STEPS } from '../components/landing/HowItWorksSection';
import DemoSection from '../components/landing/DemoSection';
import FeaturesSection from '../components/landing/FeaturesSection';
import LandingFooter from '../components/landing/LandingFooter';

gsap.registerPlugin(ScrollTrigger);

const LandingScene = lazy(() => import('../components/three/LandingScene'));

function StaticPosterBackdrop() {
  return (
    <div
      className="fixed inset-0 z-0 pointer-events-none"
      aria-hidden="true"
      style={{
        background:
          'radial-gradient(circle at 72% 28%, rgba(34, 211, 238, 0.16), transparent 46%), radial-gradient(circle at 20% 72%, rgba(59, 130, 246, 0.14), transparent 50%), linear-gradient(180deg, #070B14 0%, #0B1222 50%, #070B14 100%)',
      }}
    />
  );
}

export default function Landing() {
  const navigate = useNavigate();
  const { startDemoSession, mockMode, quality3D } = useAuth();
  const webgl = useWebGL();
  const reducedMotion = useReducedMotion();

  const containerRef = useRef(null);
  const [activeSection, setActiveSection] = useState('hero');
  const [highlightedAgentId, setHighlightedAgentId] = useState(null);
  const [activeStepIndex, setActiveStepIndex] = useState(0);

  const shouldRender3D =
    webgl.supported && !webgl.isLowPower && !reducedMotion && quality3D !== 'off';

  const handleLaunch = () => {
    if (mockMode) {
      startDemoSession();
      navigate('/app');
    } else {
      navigate('/login');
    }
  };

  useEffect(() => {
    if (reducedMotion || !containerRef.current) return undefined;

    const ctx = gsap.context(() => {
      const sections = containerRef.current.querySelectorAll('[data-scene-section]');
      sections.forEach((sec) => {
        const name = sec.getAttribute('data-scene-section');
        ScrollTrigger.create({
          trigger: sec,
          start: 'top 55%',
          end: 'bottom 45%',
          onEnter: () => setActiveSection(name),
          onEnterBack: () => setActiveSection(name),
        });
      });

      const howEl = containerRef.current.querySelector('#how-it-works');
      if (howEl) {
        ScrollTrigger.create({
          trigger: howEl,
          start: 'top center',
          end: 'bottom center',
          scrub: true,
          onUpdate: (self) => {
            const idx = Math.min(
              WORKFLOW_STEPS.length - 1,
              Math.floor(self.progress * WORKFLOW_STEPS.length)
            );
            setActiveStepIndex(idx);
          },
        });
      }
    }, containerRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <div ref={containerRef} className="relative min-h-screen bg-[#070B14] text-slate-100">
      <StaticPosterBackdrop />

      {shouldRender3D && (
        <Suspense fallback={null}>
          <LandingScene
            activeSection={activeSection}
            highlightedAgentId={highlightedAgentId}
            activeStepIndex={activeSection === 'howitworks' ? activeStepIndex : -1}
            quality={quality3D}
          />
        </Suspense>
      )}

      <div className="relative z-10">
        <LandingNavbar onLaunch={handleLaunch} />
        <main>
          <HeroSection onLaunch={handleLaunch} is3DActive={shouldRender3D} />
          <ProblemSection />
          <SwarmSection
            highlightedAgentId={highlightedAgentId}
            onHoverAgent={setHighlightedAgentId}
          />
          <HowItWorksSection
            activeStepIndex={activeStepIndex}
            onSelectStep={setActiveStepIndex}
          />
          <DemoSection onLaunch={handleLaunch} />
          <FeaturesSection />
        </main>
        <LandingFooter onLaunch={handleLaunch} />
      </div>
    </div>
  );
}
