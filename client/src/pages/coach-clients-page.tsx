import React from 'react';
import { useAuth } from '@/hooks/use-auth';
import DashboardLayout from '@/components/layout/dashboard-layout';
import { createCoachNavSections } from '@/pages/coach-dashboard-updated';
import CoachEngagementManagement from './coach-engagement-management-simple';

export default function CoachClientsPage() {
  const { user } = useAuth();

  const handleTabChange = (tab: string) => {
    // This function can be used for navigation if needed
    console.log('Tab changed to:', tab);
  };

  const navSections = createCoachNavSections("clients", handleTabChange);
  
  // Update navigation to highlight clients section
  if (navSections) {
    const engagementSection = navSections.find(section => section.id === "engagements");
    if (engagementSection) {
      engagementSection.items = engagementSection.items.map(item => ({
        ...item,
        active: item.to === "/coach/clients"
      }));
    }
  }

  return (
    <DashboardLayout navSections={navSections}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Clients</h1>
            <p className="text-muted-foreground">
              Manage your client companies and individual clients
            </p>
          </div>
        </div>
        
        <CoachEngagementManagement initialTab="clients" />
      </div>
    </DashboardLayout>
  );
}