/**
 * A test page for the cancel session button component
 */
import React from 'react';
import { CancelSessionButton } from '@/components/coaching/CancelSessionButton';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import DashboardLayout from '@/components/layout/dashboard-layout';

export default function TestCancelPage() {
  // A test session ID - this should be a valid coaching session in your database
  const testSessionId = 41;
  
  return (
    <DashboardLayout>
      <div className="container max-w-5xl mx-auto py-8">
        <h1 className="text-2xl font-bold mb-6">Test Cancel Session Button</h1>
        
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Testing the Two-Step Cancellation Process</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-4">
              This page tests the new CancelSessionButton component that implements
              the two-step cancellation process:
            </p>
            <ol className="list-decimal pl-6 space-y-2 mb-4">
              <li>Click "Cancel Session" below</li>
              <li>Confirm the initial cancellation</li>
              <li>The server will return requiresConfirmation=true</li>
              <li>Confirm the final cancellation</li>
              <li>The session should be completely removed from the database</li>
            </ol>
            <p className="text-amber-600">
              Note: This test uses session ID {testSessionId}. If this session doesn't exist
              in your database, edit this file to use a valid session ID.
            </p>
          </CardContent>
          <CardFooter className="flex flex-col items-start gap-4">
            <div className="flex items-center gap-4">
              <CancelSessionButton sessionId={testSessionId} />
              <span className="text-sm text-muted-foreground">
                ← Click to test the cancel functionality
              </span>
            </div>
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.location.href = '/coaching/sessions'}
              className="mt-4"
            >
              Back to Sessions Page
            </Button>
          </CardFooter>
        </Card>
      </div>
    </DashboardLayout>
  );
}