import React, { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  Building,
  User,
  Mail,
  Calendar,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface CompanyCoachInvite {
  id: number;
  companyId: number;
  email: string;
  name: string;
  message: string | null;
  invitedById: number;
  inviteToken: string;
  status: "pending" | "accepted" | "rejected";
  expiresAt: string;
  createdAt: string;
  companyName: string;
}

export default function CoachInvitationAccept() {
  const { token } = useParams<{ token: string }>();
  const [location, navigate] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch invitation details
  const {
    data: inviteData,
    isLoading: isLoadingInvite,
    error: inviteError,
  } = useQuery({
    queryKey: ["/api/coaching-companies/invite", token],
    queryFn: async () => {
      const response = await fetch(`/api/coaching-companies/invite/${token}`);
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch invitation");
      }
      return data.data as CompanyCoachInvite;
    },
    enabled: !!token,
  });

  // Accept invitation mutation
  const acceptInviteMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest(
        `/api/coaching-companies/invite/${token}/accept`,
        {
          method: "POST",
        },
      );
    },
    onSuccess: () => {
      toast({
        title: "Invitation Accepted",
        description:
          "Welcome to the coaching company! You can now access your coach dashboard.",
      });
      navigate("/coach-dashboard");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to accept invitation",
        variant: "destructive",
      });
    },
  });

  // Reject invitation mutation
  const rejectInviteMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest(
        `/api/coaching-companies/invite/${token}/reject`,
        {
          method: "POST",
        },
      );
    },
    onSuccess: () => {
      toast({
        title: "Invitation Rejected",
        description: "You have declined the coaching company invitation.",
      });
      navigate("/");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to reject invitation",
        variant: "destructive",
      });
    },
  });

  const handleAccept = () => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please log in to accept this invitation.",
        variant: "destructive",
      });
      navigate("/auth");
      return;
    }
    acceptInviteMutation.mutate();
  };

  const handleReject = () => {
    rejectInviteMutation.mutate();
  };

  if (isLoadingInvite) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#04aac4] mx-auto mb-4"></div>
          <p className="text-gray-600">Loading invitation...</p>
        </div>
      </div>
    );
  }

   if (inviteError || !inviteData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-600">
              <XCircle className="h-5 w-5" />
              Invalid Invitation
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-4">
              This invitation link is invalid or has expired.
            </p>
            <Button onClick={() => navigate("/")} className="w-full">
              Go to Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isExpired = new Date() > new Date(inviteData.expiresAt);
  const isProcessed = inviteData.status !== "pending";

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <img
            src="https://lh3.googleusercontent.com/pw/AP1GczP-ahdR0Q9C85hXU9Lb8V3MB5jE68GCdyaBZJweYfO8BtEHXmz_19914AXHUxU-4Ey3atLxwP9DpB3ZCVpBbAWzIuzK5Q2BHs4Cm8eCE-i2e4cBbTd5=w2400"
            alt="A3CEND"
            className="h-12 mx-auto mb-4"
          />
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Coach Invitation
          </h1>
          <p className="text-gray-600">
            You've been invited to join a coaching company
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building className="h-5 w-5" />
              {inviteData.companyName}
            </CardTitle>
            <div className="flex items-center gap-2">
              {inviteData.status === "pending" && !isExpired && (
                <Badge
                  variant="outline"
                  className="text-yellow-600 border-yellow-600"
                >
                  <Clock className="h-3 w-3 mr-1" />
                  Pending
                </Badge>
              )}
              {inviteData.status === "accepted" && (
                <Badge
                  variant="outline"
                  className="text-green-600 border-green-600"
                >
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Accepted
                </Badge>
              )}
              {inviteData.status === "rejected" && (
                <Badge
                  variant="outline"
                  className="text-red-600 border-red-600"
                >
                  <XCircle className="h-3 w-3 mr-1" />
                  Rejected
                </Badge>
              )}
              {isExpired && (
                <Badge
                  variant="outline"
                  className="text-gray-600 border-gray-600"
                >
                  <AlertCircle className="h-3 w-3 mr-1" />
                  Expired
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <User className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-medium">Invited Coach:</span>
                <span className="text-sm text-gray-700">{inviteData.name}</span>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-medium">Email:</span>
                <span className="text-sm text-gray-700">
                  {inviteData.email}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <Calendar className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-medium">Expires:</span>
                <span className="text-sm text-gray-700">
                  {format(new Date(inviteData.expiresAt), "PPP")}
                </span>
              </div>
            </div>

            {inviteData.message && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-medium text-blue-900 mb-2">
                  Message from {inviteData.companyName}:
                </h4>
                <p className="text-blue-800 text-sm">{inviteData.message}</p>
              </div>
            )}

            {isExpired && (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  This invitation has expired. Please contact the company for a
                  new invitation.
                </AlertDescription>
              </Alert>
            )}

            {isProcessed && !isExpired && (
              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  This invitation has already been {inviteData.status}.
                </AlertDescription>
              </Alert>
            )}

            {!user && !isExpired && !isProcessed && (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Please log in to your account to accept this invitation. If
                  you don't have an account, you can create one.
                </AlertDescription>
              </Alert>
            )}

            <div className="flex gap-3 pt-4">
              {!isExpired && !isProcessed && user && (
                <>
                  <Button
                    onClick={handleAccept}
                    disabled={acceptInviteMutation.isPending}
                    className="flex-1"
                  >
                    {acceptInviteMutation.isPending
                      ? "Accepting..."
                      : "Accept Invitation"}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleReject}
                    disabled={rejectInviteMutation.isPending}
                    className="flex-1"
                  >
                    {rejectInviteMutation.isPending
                      ? "Rejecting..."
                      : "Decline"}
                  </Button>
                </>
              )}

              {!user && !isExpired && !isProcessed && (
                <Button
                  onClick={() => {
                    const currentPath = window.location.pathname;
                    window.location.href = `/auth?redirect=${encodeURIComponent(currentPath)}`;
                  }}
                  className="flex-1"
                >
                  Sign In to Accept
                </Button>
              )}

              {(isExpired || isProcessed) && (
                <Button
                  onClick={() => navigate("/")}
                  variant="outline"
                  className="flex-1"
                >
                  Go to Home
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
