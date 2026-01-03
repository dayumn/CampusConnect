import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { Logo } from './ui/Logo';
import { Button } from './ui/Button';

interface OnboardingScreenProps {
  onComplete: () => void;
}

const slides = [
  {
    icon: '🔍',
    title: 'Report Lost & Found Items Safely',
    description: 'Help reunite students with their belongings through our secure campus platform.',
  },
  {
    icon: '🎭',
    title: 'Your Identity is Protected',
    description: 'Use a pseudonym to stay safe. Your real name and details remain private.',
  },
  {
    icon: '✅',
    title: 'Verified Students Only',
    description: 'Only verified Bauan T.I.H.S. students can post and claim items for maximum security.',
  },
];

export function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const [currentSlide, setCurrentSlide] = useState(0);

  const handleNext = () => {
    if (currentSlide < slides.length - 1) {
      setCurrentSlide(currentSlide + 1);
    } else {
      onComplete();
    }
  };

  const handleSkip = () => {
    onComplete();
  };

  return (
    <div className="min-h-full bg-gradient-to-br from-blue-900 via-blue-950 to-blue-900 flex flex-col">
      {/* Skip button */}
      <div className="px-6 pt-12 pb-4 flex justify-end">
        <button
          onClick={handleSkip}
          className="text-white/80 hover:text-white transition-colors"
        >
          Skip
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-8 pb-16">
        {/* Icon/Logo */}
        <div className="mb-12">
          {currentSlide === 0 ? (
            <div className="bg-white/20 backdrop-blur-sm p-8 rounded-3xl">
              <Logo size={96} className="text-yellow-400" />
            </div>
          ) : (
            <div className="text-8xl">{slides[currentSlide].icon}</div>
          )}
        </div>

        {/* Text */}
        <div className="text-center space-y-4 mb-16">
          <h1 className="text-white">{slides[currentSlide].title}</h1>
          <p className="text-blue-100 max-w-sm leading-relaxed">
            {slides[currentSlide].description}
          </p>
        </div>

        {/* Dots indicator */}
        <div className="flex items-center space-x-2 mb-12">
          {slides.map((_, index) => (
            <div
              key={index}
              className={`h-2 rounded-full transition-all ${
                index === currentSlide
                  ? 'w-8 bg-white'
                  : 'w-2 bg-white/40'
              }`}
            />
          ))}
        </div>

        {/* Next button */}
        <Button
          variant="secondary"
          onClick={handleNext}
          className="w-full max-w-xs shadow-xl"
        >
          {currentSlide < slides.length - 1 ? (
            <>
              Next
              <ChevronRight className="w-5 h-5 ml-2" />
            </>
          ) : (
            'Get Started'
          )}
        </Button>
      </div>
    </div>
  );
}