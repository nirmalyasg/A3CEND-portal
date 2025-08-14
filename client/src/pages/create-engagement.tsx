import React, { useState } from 'react';
import { useLocation } from "wouter";
import { useAuth } from '@/hooks/use-auth';
import ModernDashboardLayout from '@/components/layout/modern-dashboard-layout';
import CoachingCompanyEngagementWizard from '@/components/engagement/coaching-company-engagement-wizard';
import EngagementSetupFlow from '@/components/engagement/EngagementSetupFlow';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

export default function CreateEngagementPage() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const isCoachingCompany = user?.userType === 'coaching_company';

  const handleComplete = () => {
    // Navigate back to engagements page after successful creation
    if (isCoachingCompany) {
      setLocation('/coaching-company/dashboard');
    } else {
      setLocation('/coach-dashboard?tab=engagements');
    }
  };

  const handleCancel = () => {
    // Navigate back to previous page
    if (isCoachingCompany) {
      setLocation('/coaching-company/dashboard');
    } else {
      setLocation('/coach-dashboard?tab=engagements');
    }
  };

  // Coaching company users get their own layout
  if (isCoachingCompany) {
    return (
      <ModernDashboardLayout>
        <div className="max-w-7xl mx-auto p-6">
          <div className="mb-6">
            <Button
              variant="ghost"
              onClick={handleCancel}
              className="mb-4"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
            <h1 className="text-3xl font-bold text-gray-900">Create New Engagement</h1>
            <p className="text-gray-600 mt-2">
              Use our guided wizard to create a comprehensive engagement with coach assignments
            </p>
          </div>

          <div className="bg-white rounded-lg shadow-sm border">
            <CoachingCompanyEngagementWizard 
              onComplete={handleComplete}
              onCancel={handleCancel}
            />
          </div>
        </div>
      </ModernDashboardLayout>
    );
  }

  // Individual coaches get the regular layout
  return (
    <ModernDashboardLayout>
      <div className="max-w-7xl mx-auto p-6">
        <div className="mb-6">
          <Button
            variant="ghost"
            onClick={handleCancel}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Engagements
          </Button>
          <h1 className="text-3xl font-bold text-gray-900">Create New Engagement</h1>
          <p className="text-gray-600 mt-2">
            Complete engagement setup with client selection, engagement details, participants, and invoice configuration
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border">
          <EngagementSetupFlow 
            coachId={0}
            onSuccess={handleComplete}
            onCancel={handleCancel}
          />
        </div>
      </div>
    </ModernDashboardLayout>
  );
}