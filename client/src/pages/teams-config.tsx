import React, { useState } from "react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, CheckCircle, AlertCircle, RefreshCw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "@/lib/queryClient";

export default function TeamsConfigPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [configResult, setConfigResult] = useState<{
    success: boolean;
    error?: string;
    user?: {
      displayName: string;
      email: string;
    };
    permissions?: {
      usersRead: boolean;
      onlineMeetings: boolean;
      calendars: boolean;
    }
  } | null>(null);

  const checkTeamsConfig = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/calendar/check-microsoft-teams-config");
      const result = await response.json();
      setConfigResult(result);

      if (result.success) {
        toast({
          title: "Teams Configuration Valid",
          description: `Connected as ${result.user?.displayName} (${result.user?.email})`,
        });
      } else {
        const errorMessage = result.error || "Unknown error";
        const formattedError = errorMessage.includes("Invalid client secret") 
          ? "Invalid client secret. Make sure you're using the secret VALUE, not the secret ID from Azure portal."
          : errorMessage;
          
        toast({
          title: "Teams Configuration Error",
          description: formattedError,
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Teams config check error:", error);
      toast({
        title: "Teams Configuration Check Failed",
        description: error instanceof Error ? error.message : "Unknown error occurred",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (!user?.isAdmin) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <h1 className="text-2xl font-bold mb-4">Unauthorized</h1>
          <p>You do not have permission to access this page.</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-6">Microsoft Teams Configuration</h1>
        
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Teams Configuration Status</CardTitle>
            <CardDescription>
              Check if your Microsoft Teams integration is properly configured
            </CardDescription>
          </CardHeader>
          <CardContent>
            {configResult && (
              <div className={`p-4 rounded-md ${configResult.success ? 'bg-green-50 border border-green-100' : 'bg-red-50 border border-red-100'}`}>
                <div className="flex items-start">
                  {configResult.success ? (
                    <CheckCircle className="h-5 w-5 text-green-500 mr-3 mt-0.5" />
                  ) : (
                    <AlertCircle className="h-5 w-5 text-red-500 mr-3 mt-0.5" />
                  )}
                  <div>
                    <h3 className={`font-medium ${configResult.success ? 'text-green-800' : 'text-red-800'}`}>
                      {configResult.success ? 'Teams Integration Configured Successfully' : 'Teams Integration Configuration Error'}
                    </h3>
                    <div className="mt-2 text-sm">
                      {configResult.success ? (
                        <div>
                          <p>Connected as:</p>
                          <p className="font-medium">{configResult.user?.displayName}</p>
                          <p className="text-muted-foreground mb-3">{configResult.user?.email}</p>
                          
                          <div className="mt-3">
                            <h4 className="font-medium text-sm mb-2">API Permissions Status:</h4>
                            <div className="space-y-1 text-sm">
                              <div className="flex items-center">
                                {configResult.permissions?.usersRead ? (
                                  <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                                ) : (
                                  <AlertCircle className="h-4 w-4 text-amber-500 mr-2" />
                                )}
                                <span>User.Read.All</span>
                                <span className="ml-2 text-xs text-muted-foreground">
                                  {configResult.permissions?.usersRead ? 'Verified' : 'Missing'}
                                </span>
                              </div>
                              
                              <div className="flex items-center">
                                {configResult.permissions?.onlineMeetings ? (
                                  <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                                ) : (
                                  <AlertCircle className="h-4 w-4 text-amber-500 mr-2" />
                                )}
                                <span>OnlineMeetings.ReadWrite.All</span>
                                <span className="ml-2 text-xs text-muted-foreground">
                                  {configResult.permissions?.onlineMeetings ? 'Verified' : 'Missing'}
                                </span>
                              </div>
                              
                              <div className="flex items-center">
                                {configResult.permissions?.calendars ? (
                                  <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                                ) : (
                                  <AlertCircle className="h-4 w-4 text-amber-500 mr-2" />
                                )}
                                <span>Calendars.ReadWrite</span>
                                <span className="ml-2 text-xs text-muted-foreground">
                                  {configResult.permissions?.calendars ? 'Verified' : 'Missing'}
                                </span>
                              </div>
                            </div>
                            
                            {(!configResult.permissions?.usersRead || !configResult.permissions?.onlineMeetings) && (
                              <div className="mt-2 p-2 bg-amber-50 border border-amber-100 rounded text-xs text-amber-700">
                                Some required permissions are missing. Please add them in the Azure Portal and click "Grant admin consent".
                              </div>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div>
                          <p className="text-red-700">{configResult.error?.includes("Invalid client secret") 
                            ? "Invalid client secret. Make sure you're using the secret VALUE, not the secret ID from Azure portal." 
                            : configResult.error}</p>
                          <div className="mt-3 p-3 bg-white rounded border border-red-100">
                            <h4 className="font-medium mb-2">Troubleshooting Tips:</h4>
                            <ul className="list-disc pl-5 space-y-1 text-xs">
                              <li>Check that your MICROSOFT_CLIENT_ID, MICROSOFT_CLIENT_SECRET, and MICROSOFT_TENANT_ID are correctly set in environment variables</li>
                              <li>For MICROSOFT_CLIENT_SECRET, use the <strong>Value</strong> field, not the Secret ID from Azure Portal</li>
                              <li>Ensure the application has the required Microsoft Graph permissions (see below)</li>
                              <li>Verify the client secret hasn't expired</li>
                            </ul>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
          <CardFooter>
            <Button 
              onClick={checkTeamsConfig} 
              disabled={loading}
              className="w-full"
            >
              {loading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="mr-2 h-4 w-4" />
              )}
              {loading ? "Checking..." : "Check Teams Configuration"}
            </Button>
          </CardFooter>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Configuration Instructions</CardTitle>
            <CardDescription>
              How to properly set up Microsoft Teams integration
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h3 className="font-medium mb-2">Required Environment Variables:</h3>
              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <span className="font-mono bg-gray-100 px-1 py-0.5 rounded">MICROSOFT_TENANT_ID</span>
                  <p className="text-sm text-muted-foreground mt-1">Your Azure Active Directory tenant ID</p>
                </li>
                <li>
                  <span className="font-mono bg-gray-100 px-1 py-0.5 rounded">MICROSOFT_CLIENT_ID</span>
                  <p className="text-sm text-muted-foreground mt-1">Your application (client) ID from Azure portal</p>
                </li>
                <li>
                  <span className="font-mono bg-gray-100 px-1 py-0.5 rounded">MICROSOFT_CLIENT_SECRET</span>
                  <p className="text-sm text-muted-foreground mt-1">Your application client secret <strong>VALUE</strong> (not Secret ID) from Azure portal</p>
                </li>
              </ul>
            </div>
            
            <div className="p-4 bg-blue-50 border border-blue-100 rounded-md">
              <h3 className="font-medium text-blue-800 mb-2">Important Note on Client Secret</h3>
              <p className="text-sm">
                When adding the client secret, make sure to use the <strong>Value</strong> field from the Azure portal, not the Secret ID. 
                The Value is the actual secret that should be used for authentication.
              </p>
            </div>
            
            <div>
              <h3 className="font-medium mb-2">Required Microsoft Graph API Permissions:</h3>
              <p className="text-sm text-muted-foreground mb-2">Your application needs the following <strong>Application permissions</strong> (not Delegated permissions) in Azure AD:</p>
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-muted">
                    <th className="border px-2 py-1 text-left">API Permission</th>
                    <th className="border px-2 py-1 text-left">Description</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border px-2 py-1 font-mono text-xs">User.Read.All</td>
                    <td className="border px-2 py-1">Read all users' full profiles</td>
                  </tr>
                  <tr>
                    <td className="border px-2 py-1 font-mono text-xs">OnlineMeetings.ReadWrite.All</td>
                    <td className="border px-2 py-1">Create, read, update and delete Online Meetings</td>
                  </tr>
                  <tr>
                    <td className="border px-2 py-1 font-mono text-xs">Calendars.ReadWrite</td>
                    <td className="border px-2 py-1">Read and write calendars</td>
                  </tr>
                </tbody>
              </table>
              <div className="mt-2 text-sm text-muted-foreground">
                <p>After adding these permissions in the Azure Portal, make sure to click the <strong>"Grant admin consent"</strong> button.</p>
              </div>
            </div>
          </CardContent>
          <CardFooter>
            <Button variant="outline" onClick={() => navigate(-1)}>
              Back
            </Button>
          </CardFooter>
        </Card>
      </div>
    </DashboardLayout>
  );
}