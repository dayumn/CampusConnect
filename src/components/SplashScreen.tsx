import React from "react";
import { Button } from "./ui/Button";
import { Logo } from "./ui/Logo";

interface SplashScreenProps {
  onGetStarted: () => void;
}

export function SplashScreen({
  onGetStarted,
}: SplashScreenProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 via-blue-600 to-blue-700 flex flex-col items-center justify-center px-6">
      <div className="flex flex-col items-center space-y-8">
        <div className="bg-white/20 backdrop-blur-sm p-8 rounded-3xl">
          <Logo size={96} className="text-white" />
        </div>

        <div className="text-center space-y-3">
          <h1 className="text-white">Campus Connect</h1>
          <p className="text-blue-100 max-w-xs">Lost & Found</p>
        </div>

        <div className="pt-12">
          <Button
            variant="secondary"
            onClick={onGetStarted}
            className="shadow-xl"
          >
            Get Started
          </Button>
        </div>
      </div>
    </div>
  );
}