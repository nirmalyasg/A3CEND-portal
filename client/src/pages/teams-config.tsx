import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Loader2, CheckCircle2, XCircle, AlertCircle, ExternalLink, Mail } from "lucide-react";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { useAuth } from "@/hooks/use-auth";

export default function TeamsConfigPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isChecking, setIsChecking] = useState(false);

  const { data: configStatus, isLoading, refetch } = useQuery({
    queryKey: ['/api/calendar/check-microsoft-teams-config'],
    refetchOnWindowFocus: false,
    retry: false,
  });

  if (!user?.isAdmin) {
    return (
      <ModernDashboardLayout>
        <div className="container mx-auto py-6">
          <Alert>
            <AlertTitle>Unauthorized</AlertTitle>
            <AlertDescription>
              You need administrator access to view this page.
            </AlertDescription>
          </Alert>
        </div>
      </ModernDashboardLayout>
    );
  }

  const handleCheckConfig = async () => {
    setIsChecking(true);
    try {
      await refetch();
      toast({
        title: "Configuration Checked",
        description: "Microsoft Teams configuration has been verified",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to check Microsoft Teams configuration",
        variant: "destructive",
      });
    } finally {
      setIsChecking(false);
    }
  };

  const getStatusBadge = (status: boolean) => {
    return status ? (
      <Badge className="bg-green-100 text-green-800 hover:bg-green-200">
        <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
        Configured
      </Badge>
    ) : (
      <Badge variant="outline" className="bg-red-100 text-red-800 border-red-200 hover:bg-red-200">
        <XCircle className="w-3.5 h-3.5 mr-1" />
        Not Configured
      </Badge>
    );
  };

  return (
    <ModernDashboardLayout>
      <div className="container mx-auto py-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold">Microsoft Teams Configuration</h1>
            <p className="text-muted-foreground mt-1">
              Configure Microsoft Teams integration for coaching session meetings
            </p>
          </div>
          <Button
            onClick={handleCheckConfig}
            disabled={isChecking}
            className="mt-4 md:mt-0"
          >
            {isChecking ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Checking...
              </>
            ) : (
              "Verify Configuration"
            )}
          </Button>
        </div>

        {isLoading ? (
          <Card className="mb-6">
            <CardContent className="pt-6">
              <div className="flex items-center justify-center p-6">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <span className="ml-2">Checking configuration status...</span>
              </div>
            </CardContent>
          </Card>
        ) : configStatus ? (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Configuration Status</CardTitle>
              <CardDescription>
                Current status of your Microsoft Teams integration configuration
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Component</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Description</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell className="font-medium">Azure Authentication</TableCell>
                    <TableCell>{getStatusBadge(configStatus.auth?.configured)}</TableCell>
                    <TableCell>{configStatus.auth?.message || "Authentication with Microsoft Azure Active Directory"}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Graph API Access</TableCell>
                    <TableCell>{getStatusBadge(configStatus.graphApi?.configured)}</TableCell>
                    <TableCell>{configStatus.graphApi?.message || "Access to Microsoft Graph API for Teams functionality"}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Calendar Permissions</TableCell>
                    <TableCell>{getStatusBadge(configStatus.calendar?.configured)}</TableCell>
                    <TableCell>{configStatus.calendar?.message || "Permissions to create and manage calendar events"}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Meeting Creation</TableCell>
                    <TableCell>{getStatusBadge(configStatus.meetings?.configured)}</TableCell>
                    <TableCell>{configStatus.meetings?.message || "Ability to create online Teams meetings"}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">Email Configuration</TableCell>
                    <TableCell>{getStatusBadge(configStatus.email?.configured)}</TableCell>
                    <TableCell>{configStatus.email?.message || "Configuration for sending calendar invites via email"}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </CardContent>
            <CardFooter>
              {configStatus.allConfigured ? (
                <Alert className="w-full bg-green-50 border-green-200">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <AlertTitle className="text-green-800">All systems configured correctly</AlertTitle>
                  <AlertDescription className="text-green-700">
                    Microsoft Teams integration is properly configured and ready to use.
                  </AlertDescription>
                </Alert>
              ) : (
                <Alert className="w-full bg-amber-50 border-amber-200">
                  <AlertCircle className="h-4 w-4 text-amber-600" />
                  <AlertTitle className="text-amber-800">Configuration incomplete</AlertTitle>
                  <AlertDescription className="text-amber-700">
                    Some required configurations are missing. Review the setup instructions below.
                  </AlertDescription>
                </Alert>
              )}
            </CardFooter>
          </Card>
        ) : (
          <Alert className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Configuration Status Unavailable</AlertTitle>
            <AlertDescription>
              Unable to retrieve Microsoft Teams configuration status. Please try again.
            </AlertDescription>
          </Alert>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Setup Instructions</CardTitle>
            <CardDescription>
              Follow these steps to configure Microsoft Teams integration
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="w-full">
              <AccordionItem value="item-1">
                <AccordionTrigger>1. Register an Application in Azure</AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-4">
                    <p>Register a new application in the Azure Portal to obtain necessary credentials:</p>
                    <ol className="list-decimal pl-5 space-y-2">
                      <li>Sign in to the <a href="https://portal.azure.com/" target="_blank" rel="noopener noreferrer" className="text-primary underline">Azure Portal</a></li>
                      <li>Navigate to "Azure Active Directory" &gt; "App registrations" &gt; "New registration"</li>
                      <li>Enter a name for your application</li>
                      <li>Set the redirect URI to the URL of your application with "/auth/callback" appended</li>
                      <li>Click "Register" to create the application</li>
                      <li>Note down the "Application (client) ID" and "Directory (tenant) ID" from the overview page</li>
                    </ol>
                  </div>
                </AccordionContent>
              </AccordionItem>
              
              <AccordionItem value="item-2">
                <AccordionTrigger>2. Configure API Permissions</AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-4">
                    <p>Grant your application the necessary Microsoft Graph permissions:</p>
                    <ol className="list-decimal pl-5 space-y-2">
                      <li>In your app registration, go to "API permissions"</li>
                      <li>Click "Add a permission" &gt; "Microsoft Graph" &gt; "Application permissions"</li>
                      <li>Add the following permissions:
                        <ul className="list-disc pl-5 mt-2">
                          <li>Calendars.ReadWrite</li>
                          <li>OnlineMeetings.ReadWrite.All</li>
                          <li>User.Read.All</li>
                        </ul>
                      </li>
                      <li>Click "Add permissions"</li>
                      <li>Click "Grant admin consent for [your organization]"</li>
                    </ol>
                  </div>
                </AccordionContent>
              </AccordionItem>
              
              <AccordionItem value="item-3">
                <AccordionTrigger>3. Create Client Secret</AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-4">
                    <p>Create a client secret for your application:</p>
                    <ol className="list-decimal pl-5 space-y-2">
                      <li>In your app registration, go to "Certificates & secrets"</li>
                      <li>Click "New client secret"</li>
                      <li>Enter a description and select an expiration period</li>
                      <li>Click "Add"</li>
                      <li><strong>Important:</strong> Copy the client secret value immediately, as you won't be able to see it again</li>
                    </ol>
                  </div>
                </AccordionContent>
              </AccordionItem>
              
              <AccordionItem value="item-4">
                <AccordionTrigger>4. Configure Environment Variables</AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-4">
                    <p>Add the following environment variables to your application:</p>
                    <div className="bg-muted p-4 rounded-md font-mono text-sm">
                      <div><span className="text-blue-600">MICROSOFT_TENANT_ID</span>=your_tenant_id</div>
                      <div><span className="text-blue-600">MICROSOFT_CLIENT_ID</span>=your_client_id</div>
                      <div><span className="text-blue-600">MICROSOFT_CLIENT_SECRET</span>=your_client_secret</div>
                    </div>
                    <p>These values come from the Azure Portal app registration you created.</p>
                  </div>
                </AccordionContent>
              </AccordionItem>
              
              <AccordionItem value="item-5">
                <AccordionTrigger>5. Configure Email Settings</AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-4">
                    <p>Set up email configuration for sending calendar invites:</p>
                    <div className="bg-muted p-4 rounded-md font-mono text-sm">
                      <div><span className="text-blue-600">SMTP_HOST</span>=your_smtp_host</div>
                      <div><span className="text-blue-600">SMTP_PORT</span>=your_smtp_port</div>
                      <div><span className="text-blue-600">SMTP_USER</span>=your_smtp_user</div>
                      <div><span className="text-blue-600">SMTP_PASS</span>=your_smtp_password</div>
                    </div>
                    <p>You can use services like SendGrid, Mailgun, or your organization's SMTP server.</p>
                  </div>
                </AccordionContent>
              </AccordionItem>
              
              <AccordionItem value="item-6">
                <AccordionTrigger>6. Verify Configuration</AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-4">
                    <p>After setting up all required environment variables:</p>
                    <ol className="list-decimal pl-5 space-y-2">
                      <li>Restart your application to apply the new environment variables</li>
                      <li>Click the "Verify Configuration" button at the top of this page</li>
                      <li>Schedule a test coaching session to verify that Teams meetings can be created</li>
                    </ol>
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </CardContent>
          <CardFooter className="flex flex-col items-start">
            <Alert className="w-full mb-4">
              <AlertTitle>Need help?</AlertTitle>
              <AlertDescription>
                For detailed Microsoft Graph API documentation, visit the official Microsoft documentation.
              </AlertDescription>
            </Alert>
            <div className="flex flex-col space-y-2 sm:flex-row sm:space-y-0 sm:space-x-2">
              <Button variant="outline" asChild>
                <a 
                  href="https://learn.microsoft.com/en-us/graph/api/resources/onlinemeeting?view=graph-rest-1.0" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center"
                >
                  Microsoft Graph API Documentation
                  <ExternalLink className="ml-2 h-4 w-4" />
                </a>
              </Button>
              <Button variant="secondary" asChild>
                <a 
                  href="/email-test" 
                  className="flex items-center"
                >
                  Test Email Configuration
                  <Mail className="ml-2 h-4 w-4" />
                </a>
              </Button>
            </div>
          </CardFooter>
        </Card>
      </div>
    </ModernDashboardLayout>
  );
}