import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';

export default function TestCalendarPage() {
  const { toast } = useToast();
  
  const [loading, setLoading] = useState<{
    invite: boolean;
    update: boolean;
    cancel: boolean;
    sequence: boolean;
  }>({
    invite: false,
    update: false,
    cancel: false,
    sequence: false
  });
  
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');

  // Handle test invite
  const handleTestInvite = async () => {
    if (!email) {
      toast({
        title: 'Email required',
        description: 'Please provide an email address for the test.',
        variant: 'destructive'
      });
      return;
    }
    
    setLoading(prev => ({ ...prev, invite: true }));
    
    try {
      const response = await fetch('/api/test-calendar/invite', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          attendeeEmail: email,
          attendeeName: name || 'Test User'
        })
      });
      
      const data = await response.json();
      
      if (data.success) {
        toast({
          title: 'Calendar invite sent!',
          description: 'Test calendar invite has been sent successfully.',
          variant: 'default'
        });
      } else {
        toast({
          title: 'Failed to send invite',
          description: data.message || 'An error occurred while sending the invite.',
          variant: 'destructive'
        });
      }
    } catch (error) {
      console.error('Error sending test invite:', error);
      toast({
        title: 'Error',
        description: 'Failed to send test invite. See console for details.',
        variant: 'destructive'
      });
    } finally {
      setLoading(prev => ({ ...prev, invite: false }));
    }
  };

  // Handle test update
  const handleTestUpdate = async () => {
    if (!email) {
      toast({
        title: 'Email required',
        description: 'Please provide an email address for the test.',
        variant: 'destructive'
      });
      return;
    }
    
    setLoading(prev => ({ ...prev, update: true }));
    
    try {
      const response = await fetch('/api/test-calendar/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          attendeeEmail: email,
          attendeeName: name || 'Test User'
        })
      });
      
      const data = await response.json();
      
      if (data.success) {
        toast({
          title: 'Calendar invite updated!',
          description: 'Test calendar invite has been updated successfully.',
          variant: 'default'
        });
      } else {
        toast({
          title: 'Failed to update invite',
          description: data.message || 'An error occurred while updating the invite.',
          variant: 'destructive'
        });
      }
    } catch (error) {
      console.error('Error updating test invite:', error);
      toast({
        title: 'Error',
        description: 'Failed to update test invite. See console for details.',
        variant: 'destructive'
      });
    } finally {
      setLoading(prev => ({ ...prev, update: false }));
    }
  };

  // Handle test cancel
  const handleTestCancel = async () => {
    if (!email) {
      toast({
        title: 'Email required',
        description: 'Please provide an email address for the test.',
        variant: 'destructive'
      });
      return;
    }
    
    setLoading(prev => ({ ...prev, cancel: true }));
    
    try {
      const response = await fetch('/api/test-calendar/cancel', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          attendeeEmail: email,
          attendeeName: name || 'Test User',
          reason: 'Testing calendar cancellation functionality'
        })
      });
      
      const data = await response.json();
      
      if (data.success) {
        toast({
          title: 'Calendar invite cancelled!',
          description: 'Test calendar invite has been cancelled successfully.',
          variant: 'default'
        });
      } else {
        toast({
          title: 'Failed to cancel invite',
          description: data.message || 'An error occurred while cancelling the invite.',
          variant: 'destructive'
        });
      }
    } catch (error) {
      console.error('Error cancelling test invite:', error);
      toast({
        title: 'Error',
        description: 'Failed to cancel test invite. See console for details.',
        variant: 'destructive'
      });
    } finally {
      setLoading(prev => ({ ...prev, cancel: false }));
    }
  };

  // Handle full sequence test
  const handleSequenceTest = async () => {
    if (!email) {
      toast({
        title: 'Email required',
        description: 'Please provide an email address for the test.',
        variant: 'destructive'
      });
      return;
    }
    
    setLoading(prev => ({ ...prev, sequence: true }));
    
    try {
      const response = await fetch('/api/test-calendar/sequence', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          attendeeEmail: email,
          attendeeName: name || 'Test User'
        })
      });
      
      const data = await response.json();
      
      if (data.success) {
        toast({
          title: 'Sequence test completed!',
          description: 'The full invite/update/cancel sequence was completed successfully.',
          variant: 'default'
        });
      } else {
        toast({
          title: 'Sequence test failed',
          description: data.message || 'An error occurred during the sequence test.',
          variant: 'destructive'
        });
      }
    } catch (error) {
      console.error('Error running sequence test:', error);
      toast({
        title: 'Error',
        description: 'Failed to run sequence test. See console for details.',
        variant: 'destructive'
      });
    } finally {
      setLoading(prev => ({ ...prev, sequence: false }));
    }
  };

  return (
    <div className="container py-10">
      <h1 className="text-3xl font-bold mb-8">Calendar Functionality Test</h1>
      
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Test Configuration</CardTitle>
          <CardDescription>
            Enter an email address to receive the test calendar invites
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="email" className="text-right">
                Email
              </Label>
              <Input
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="name" className="text-right">
                Name (Optional)
              </Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your Name"
                className="col-span-3"
              />
            </div>
          </div>
        </CardContent>
      </Card>
      
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardTitle>Test Invite</CardTitle>
            <CardDescription>
              Send a test calendar invitation
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              This will send a test calendar invite to the specified email address for a session scheduled for tomorrow.
            </p>
          </CardContent>
          <CardFooter>
            <Button 
              onClick={handleTestInvite} 
              disabled={loading.invite}
              className="w-full"
            >
              {loading.invite ? 'Sending...' : 'Send Test Invite'}
            </Button>
          </CardFooter>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Test Update</CardTitle>
            <CardDescription>
              Update a previously sent invite
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              This will cancel the previous invite and send an updated one with a new time (2 days from now).
            </p>
          </CardContent>
          <CardFooter>
            <Button 
              onClick={handleTestUpdate} 
              disabled={loading.update}
              className="w-full"
            >
              {loading.update ? 'Updating...' : 'Update Test Invite'}
            </Button>
          </CardFooter>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Test Cancel</CardTitle>
            <CardDescription>
              Cancel a previously sent invite
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              This will send a cancellation for the test calendar invite, removing it from the recipient's calendar.
            </p>
          </CardContent>
          <CardFooter>
            <Button 
              onClick={handleTestCancel} 
              disabled={loading.cancel}
              className="w-full"
              variant="destructive"
            >
              {loading.cancel ? 'Cancelling...' : 'Cancel Test Invite'}
            </Button>
          </CardFooter>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Full Sequence</CardTitle>
            <CardDescription>
              Test the entire invite/update/cancel flow
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              This will run the complete sequence: send an invite, update it, and then cancel it, all in one operation.
            </p>
          </CardContent>
          <CardFooter>
            <Button 
              onClick={handleSequenceTest} 
              disabled={loading.sequence}
              className="w-full"
              variant="outline"
            >
              {loading.sequence ? 'Running...' : 'Run Sequence Test'}
            </Button>
          </CardFooter>
        </Card>
      </div>
      
      <div className="mt-8 p-4 bg-muted rounded-lg">
        <h3 className="font-medium mb-2">Instructions</h3>
        <ul className="list-disc pl-5 space-y-1">
          <li>Enter your email address to receive the test calendar invitations</li>
          <li>Run the tests in sequence: Invite → Update → Cancel</li>
          <li>Check your email and calendar app to verify the invites are received correctly</li>
          <li>Verify that updates replace existing events rather than creating duplicates</li>
          <li>Verify that cancellations properly remove events from your calendar</li>
        </ul>
      </div>
    </div>
  );
}