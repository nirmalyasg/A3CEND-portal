import React from 'react';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function SimpleCoachDashboard() {
  const { user } = useAuth();
  
  return (
    <div className="container mx-auto py-6">
      <h1 className="text-2xl font-bold mb-6">Coach Dashboard</h1>
      
      <Card>
        <CardHeader>
          <CardTitle>Welcome, {user?.displayName || 'Coach'}</CardTitle>
        </CardHeader>
        <CardContent>
          <p>This is a simplified dashboard for debugging routing issues.</p>
          <div className="mt-4">
            <Button>Test Button</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}