import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import LearningJourneyFlow from '@/components/learning-journey/LearningJourneyFlow';

export default function LearningJourneyPage() {
  const { data: user, isLoading } = useQuery({
    queryKey: ['/api/user'],
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  const [, setLocation] = useLocation();

  React.useEffect(() => {
    if (!user?.isAuthenticated) {
      setLocation('/login');
      return;
    }
    if (user.userType !== 'learner') {
      setLocation('/');
      return;
    }
  }, [user, setLocation]);

  if (!user?.isAuthenticated || user.userType !== 'learner') {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <LearningJourneyFlow />
    </div>
  );
}