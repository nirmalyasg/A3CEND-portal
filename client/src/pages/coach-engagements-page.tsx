import React from 'react';
import { useAuth } from '@/hooks/use-auth';
import DashboardLayout from '@/components/layout/dashboard-layout';
import { createCoachNavSections } from '@/pages/coach-dashboard-updated';
import CoachEngagementManagement from './coach-engagement-management-simple';

export default function CoachEngagementsPage() {
  const { user } = useAuth();

  const handleTabChange = (tab: string) => {
    // This function can be used for navigation if needed
    console.log('Tab changed to:', tab);
  };

  const navSections = createCoachNavSections("engagements", handleTabChange);
  
  // Update navigation to highlight engagements section
  if (navSections) {
    const engagementSection = navSections.find(section => section.id === "engagements");
    if (engagementSection) {
      engagementSection.items = engagementSection.items.map(item => ({
        ...item,
        active: item.to === "/coach/engagements"
      }));
    }
  }

  return (
    <DashboardLayout navSections={navSections}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Engagements</h1>
            <p className="text-muted-foreground">
              Manage your coaching engagements and track progress
            </p>
          </div>
        </div>
        
        <CoachEngagementManagement initialTab="engagements" />
      </div>
    </DashboardLayout>
  );
}