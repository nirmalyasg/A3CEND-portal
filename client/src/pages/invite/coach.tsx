import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle, XCircle, AlertCircle, Building, Mail, User, Clock } from "lucide-react";

export default function CoachInviteAcceptance() {
  const [, params] = useRoute("/invite/coach/:token");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [inviteStatus, setInviteStatus] = useState<'loading' | 'valid' | 'invalid' | 'expired' | 'processed'>('loading');

  const { data: invite, isLoading, error } = useQuery({
    queryKey: ['/api/coaching-companies/invite', params?.token],
    queryFn: async () => {
      const response = await apiRequest(`/api/coaching-companies/invite/${params?.token}`, {
        method: 'GET',
      });
      return response;
    },
    enabled: !!params?.token,
  });

  const acceptMutation = useMutation({
    mutationFn: async () => {
      return apiRequest(`/api/coaching-companies/invite/${params?.token}/accept`, {
        method: "POST",
      });
    },
    onSuccess: () => {
      toast({
        title: "Invitation accepted!",
        description: "You have successfully joined the coaching company.",
      });
      setInviteStatus('processed');
      // Redirect to dashboard after a short delay
      setTimeout(() => {
        setLocation("/dashboard");
      }, 2000);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to accept invitation",
        description: error.message || "An error occurred while accepting the invitation.",
        variant: "destructive",
      });
    },
  });

  const declineMutation = useMutation({
    mutationFn: async () => {
      return apiRequest(`/api/coaching-companies/invite/${params?.token}/decline`, {
        method: "POST",
      });
    },
    onSuccess: () => {
      toast({
        title: "Invitation declined",
        description: "You have declined the coaching company invitation.",
      });
      setInviteStatus('processed');
    },
    onError: (error: any) => {
      toast({
        title: "Failed to decline invitation",
        description: error.message || "An error occurred while declining the invitation.",
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    if (invite) {
      if (invite.success) {
        const inviteData = invite.data;
        const now = new Date();
        const expiresAt = new Date(inviteData.expiresAt);
        
        if (now > expiresAt) {
          setInviteStatus('expired');
        } else if (inviteData.status !== 'pending') {
          setInviteStatus('processed');
        } else {
          setInviteStatus('valid');
        }
      } else {
        setInviteStatus('invalid');
      }
    }
  }, [invite]);

  const handleAccept = () => {
    acceptMutation.mutate();
  };

  const handleDecline = () => {
    declineMutation.mutate();
  };

  if (isLoading || inviteStatus === 'loading') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading invitation...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (inviteStatus === 'invalid' || error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-red-100 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <XCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <CardTitle className="text-2xl font-bold text-red-900">Invalid Invitation</CardTitle>
            <CardDescription className="text-red-700">
              This invitation link is invalid or has been removed.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-red-600 mb-4">
              The invitation you're trying to access doesn't exist or has been revoked.
            </p>
            <Button variant="outline" onClick={() => setLocation("/login")}>
              Go to Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (inviteStatus === 'expired') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-yellow-50 to-yellow-100 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <AlertCircle className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
            <CardTitle className="text-2xl font-bold text-yellow-900">Invitation Expired</CardTitle>
            <CardDescription className="text-yellow-700">
              This invitation has expired and can no longer be used.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-yellow-600 mb-4">
              Please contact the coaching company to request a new invitation.
            </p>
            <Button variant="outline" onClick={() => setLocation("/login")}>
              Go to Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (inviteStatus === 'processed') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-green-100 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
            <CardTitle className="text-2xl font-bold text-green-900">Invitation Processed</CardTitle>
            <CardDescription className="text-green-700">
              This invitation has already been processed.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-green-600 mb-4">
              You have already responded to this invitation.
            </p>
            <Button onClick={() => setLocation("/dashboard")}>
              Go to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const inviteData = invite?.data;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader className="text-center">
          <div className="flex items-center justify-center mb-4">
            <Building className="h-12 w-12 text-blue-600" />
          </div>
          <CardTitle className="text-3xl font-bold text-gray-900">
            Coaching Company Invitation
          </CardTitle>
          <CardDescription className="text-lg text-gray-600">
            You've been invited to join a coaching company
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="bg-white rounded-lg p-6 border shadow-sm">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Building className="h-5 w-5" />
              Invitation Details
            </h3>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <User className="h-4 w-4 text-gray-500" />
                <div>
                  <p className="font-medium">Invited as: {inviteData?.name}</p>
                  <p className="text-sm text-gray-600">Coach</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-gray-500" />
                <div>
                  <p className="font-medium">{inviteData?.email}</p>
                  <p className="text-sm text-gray-600">Email address</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Clock className="h-4 w-4 text-gray-500" />
                <div>
                  <p className="font-medium">
                    Expires: {new Date(inviteData?.expiresAt).toLocaleDateString()}
                  </p>
                  <p className="text-sm text-gray-600">Invitation expiry date</p>
                </div>
              </div>
            </div>
          </div>

          {inviteData?.message && (
            <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
              <h4 className="font-semibold text-blue-900 mb-2">Message from the company:</h4>
              <p className="text-blue-800">{inviteData.message}</p>
            </div>
          )}

          <div className="bg-gray-50 rounded-lg p-4">
            <h4 className="font-semibold text-gray-900 mb-2">What happens next?</h4>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>• You'll join the coaching company's team</li>
              <li>• You can manage coaching sessions for their clients</li>
              <li>• Your existing coaching profile will be linked to this company</li>
              <li>• You'll have access to company-specific resources and tools</li>
            </ul>
          </div>

          <div className="flex gap-4">
            <Button 
              onClick={handleAccept}
              disabled={acceptMutation.isPending || declineMutation.isPending}
              className="flex-1 bg-green-600 hover:bg-green-700"
            >
              {acceptMutation.isPending ? "Accepting..." : "Accept Invitation"}
            </Button>
            <Button 
              onClick={handleDecline}
              disabled={acceptMutation.isPending || declineMutation.isPending}
              variant="outline"
              className="flex-1"
            >
              {declineMutation.isPending ? "Declining..." : "Decline"}
            </Button>
          </div>

          <div className="text-center">
            <p className="text-sm text-gray-600">
              Don't have an account?{" "}
              <button 
                onClick={() => setLocation("/register")}
                className="text-blue-600 hover:text-blue-800 font-medium"
              >
                Create one first
              </button>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}