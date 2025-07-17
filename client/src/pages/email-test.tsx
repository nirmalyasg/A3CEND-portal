import React, { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useToast } from "@/hooks/use-toast";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { useAuth } from "@/hooks/use-auth";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Loader2, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Mail, 
  LucideServer,
  ClipboardCheck,
  BellRing
} from "lucide-react";

// Define schema for email test form
const testEmailSchema = z.object({
  recipient: z.string().email({ message: "Please enter a valid email address" }),
});

// Define schema for 360 assessment invitation test
const assessmentInvitationSchema = z.object({
  name: z.string().min(1, { message: "Name is required" }),
  email: z.string().email({ message: "Please enter a valid email address" }),
  relationship: z.string().min(1, { message: "Relationship is required" }),
  assessmentTitle: z.string().min(1, { message: "Assessment title is required" }),
  assesseeName: z.string().min(1, { message: "Assessee name is required" }),
  invitationToken: z.string().optional(),
});

// Define schema for 360 assessment reminder test
const assessmentReminderSchema = z.object({
  name: z.string().min(1, { message: "Name is required" }),
  email: z.string().email({ message: "Please enter a valid email address" }),
  assessmentTitle: z.string().min(1, { message: "Assessment title is required" }),
  assesseeName: z.string().min(1, { message: "Assessee name is required" }),
  invitationToken: z.string().optional(),
});

type TestEmailFormValues = z.infer<typeof testEmailSchema>;
type AssessmentInvitationFormValues = z.infer<typeof assessmentInvitationSchema>;
type AssessmentReminderFormValues = z.infer<typeof assessmentReminderSchema>;

export default function EmailTestPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isTesting, setIsTesting] = useState(false);

  // Form for sending test email
  const form = useForm<TestEmailFormValues>({
    resolver: zodResolver(testEmailSchema),
    defaultValues: {
      recipient: "",
    },
  });

  // Form for assessment invitation test
  const invitationForm = useForm<AssessmentInvitationFormValues>({
    resolver: zodResolver(assessmentInvitationSchema),
    defaultValues: {
      name: "",
      email: "",
      relationship: "",
      assessmentTitle: "360° Leadership Assessment",
      assesseeName: "",
      invitationToken: "test-token-" + Math.random().toString(36).substring(2, 10),
    },
  });

  // Form for assessment reminder test
  const reminderForm = useForm<AssessmentReminderFormValues>({
    resolver: zodResolver(assessmentReminderSchema),
    defaultValues: {
      name: "",
      email: "",
      assessmentTitle: "360° Leadership Assessment",
      assesseeName: "",
      invitationToken: "test-token-" + Math.random().toString(36).substring(2, 10),
    },
  });

  // Query for SMTP connection status
  const { 
    data: connectionStatus, 
    isLoading: isLoadingStatus, 
    error: connectionError,
    refetch: refetchConnection
  } = useQuery({
    queryKey: ['/api/email/test-connection'],
    retry: false,
    refetchOnWindowFocus: false,
  });

  // Mutation for sending test email
  const { mutate: sendTestEmail, isPending: isSendingEmail } = useMutation({
    mutationFn: async (data: TestEmailFormValues) => {
      const response = await fetch('/api/email/send-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to send test email');
      }
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: data.success ? "Email sent successfully" : "Failed to send email",
        description: data.message,
        variant: data.success ? "default" : "destructive",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to send test email",
        variant: "destructive",
      });
    },
  });

  // Mutation for sending assessment invitation email
  const { mutate: sendInvitationEmail, isPending: isSendingInvitation } = useMutation({
    mutationFn: async (data: AssessmentInvitationFormValues) => {
      const response = await fetch('/api/email/test-assessment-invitation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to send invitation email');
      }
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: data.success ? "Invitation sent successfully" : "Failed to send invitation",
        description: data.message,
        variant: data.success ? "default" : "destructive",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to send invitation email",
        variant: "destructive",
      });
    },
  });

  // Mutation for sending assessment reminder email
  const { mutate: sendReminderEmail, isPending: isSendingReminder } = useMutation({
    mutationFn: async (data: AssessmentReminderFormValues) => {
      const response = await fetch('/api/email/test-assessment-reminder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to send reminder email');
      }
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: data.success ? "Reminder sent successfully" : "Failed to send reminder",
        description: data.message,
        variant: data.success ? "default" : "destructive",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to send reminder email",
        variant: "destructive",
      });
    },
  });

  // Handle connection test
  const handleTestConnection = async () => {
    setIsTesting(true);
    try {
      await refetchConnection();
      toast({
        title: "Connection test complete",
        description: "SMTP connection test has been completed",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to test SMTP connection",
        variant: "destructive",
      });
    } finally {
      setIsTesting(false);
    }
  };

  // Handle form submission to send test email
  const onSubmit = (data: TestEmailFormValues) => {
    sendTestEmail(data);
  };

  // Handle form submission to send assessment invitation email
  const onSubmitInvitation = (data: AssessmentInvitationFormValues) => {
    sendInvitationEmail(data);
  };

  // Handle form submission to send assessment reminder email
  const onSubmitReminder = (data: AssessmentReminderFormValues) => {
    sendReminderEmail(data);
  };

  // Check if user is admin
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

  return (
    <ModernDashboardLayout>
      <div className="container mx-auto py-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold">Email Configuration Test</h1>
            <p className="text-muted-foreground mt-1">
              Test your SMTP configuration for sending emails
            </p>
          </div>
          <Button
            onClick={handleTestConnection}
            disabled={isTesting}
            className="mt-4 md:mt-0"
          >
            {isTesting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Testing...
              </>
            ) : (
              <>
                <LucideServer className="mr-2 h-4 w-4" />
                Test SMTP Connection
              </>
            )}
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>SMTP Configuration Status</CardTitle>
                <CardDescription>
                  Current status of your SMTP connection for sending emails
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoadingStatus ? (
                  <div className="flex items-center justify-center p-6">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <span className="ml-2">Checking SMTP configuration...</span>
                  </div>
                ) : connectionError ? (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Error checking SMTP configuration</AlertTitle>
                    <AlertDescription>
                      {connectionError instanceof Error ? connectionError.message : "Unknown error"}
                    </AlertDescription>
                  </Alert>
                ) : connectionStatus ? (
                  <div>
                    <div className="flex items-center mb-4">
                      {connectionStatus.success ? (
                        <div className="bg-green-100 text-green-800 px-3 py-2 rounded-md flex items-center">
                          <CheckCircle2 className="h-5 w-5 mr-2" />
                          <span className="font-semibold">SMTP Connection Successful</span>
                        </div>
                      ) : (
                        <div className="bg-red-100 text-red-800 px-3 py-2 rounded-md flex items-center">
                          <XCircle className="h-5 w-5 mr-2" />
                          <span className="font-semibold">SMTP Connection Failed</span>
                        </div>
                      )}
                    </div>

                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Configuration</TableHead>
                          <TableHead>Value</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <TableRow>
                          <TableCell className="font-medium">Host</TableCell>
                          <TableCell>{connectionStatus.details?.host || "Not configured"}</TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell className="font-medium">Port</TableCell>
                          <TableCell>{connectionStatus.details?.port || "Not configured"}</TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell className="font-medium">Secure</TableCell>
                          <TableCell>{connectionStatus.details?.secure !== undefined ? (connectionStatus.details.secure ? "Yes" : "No") : "Not configured"}</TableCell>
                        </TableRow>
                        <TableRow>
                          <TableCell className="font-medium">Username</TableCell>
                          <TableCell>{connectionStatus.details?.user || "Not configured"}</TableCell>
                        </TableRow>
                        {connectionStatus.details?.error && (
                          <TableRow>
                            <TableCell className="font-medium">Error</TableCell>
                            <TableCell className="text-red-600">{connectionStatus.details.error}</TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>No Data Available</AlertTitle>
                    <AlertDescription>
                      Click "Test SMTP Connection" to check your email configuration.
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
              <CardFooter>
                {connectionStatus && (
                  <p className="text-sm text-muted-foreground">
                    {connectionStatus.message}
                  </p>
                )}
              </CardFooter>
            </Card>
          </div>

          <div>
            <Card>
              <CardHeader>
                <CardTitle>Email Testing Tools</CardTitle>
                <CardDescription>
                  Send various test emails to verify email functionality
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="general">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="general">
                      <Mail className="h-4 w-4 mr-2" />
                      General
                    </TabsTrigger>
                    <TabsTrigger value="invitation">
                      <ClipboardCheck className="h-4 w-4 mr-2" />
                      Invitation
                    </TabsTrigger>
                    <TabsTrigger value="reminder">
                      <BellRing className="h-4 w-4 mr-2" />
                      Reminder
                    </TabsTrigger>
                  </TabsList>
                  
                  {/* General Test Email Tab */}
                  <TabsContent value="general">
                    <div className="space-y-4 pt-4">
                      <h3 className="text-sm font-medium">General Test Email</h3>
                      <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                          <FormField
                            control={form.control}
                            name="recipient"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Recipient Email</FormLabel>
                                <FormControl>
                                  <Input placeholder="email@example.com" {...field} />
                                </FormControl>
                                <FormDescription>
                                  Enter the email address to receive the test message
                                </FormDescription>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <Button 
                            type="submit" 
                            disabled={isSendingEmail || !connectionStatus?.success}
                            className="w-full"
                          >
                            {isSendingEmail ? (
                              <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Sending...
                              </>
                            ) : (
                              <>
                                <Mail className="mr-2 h-4 w-4" />
                                Send Test Email
                              </>
                            )}
                          </Button>
                        </form>
                      </Form>
                    </div>
                  </TabsContent>
                  
                  {/* Assessment Invitation Email Tab */}
                  <TabsContent value="invitation">
                    <div className="space-y-4 pt-4">
                      <h3 className="text-sm font-medium">360° Assessment Invitation Email</h3>
                      <Form {...invitationForm}>
                        <form onSubmit={invitationForm.handleSubmit(onSubmitInvitation)} className="space-y-4">
                          <div className="grid grid-cols-2 gap-4">
                            <FormField
                              control={invitationForm.control}
                              name="name"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Respondent Name</FormLabel>
                                  <FormControl>
                                    <Input placeholder="John Doe" {...field} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={invitationForm.control}
                              name="email"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Respondent Email</FormLabel>
                                  <FormControl>
                                    <Input placeholder="email@example.com" {...field} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                          
                          <FormField
                            control={invitationForm.control}
                            name="relationship"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Relationship to Assessee</FormLabel>
                                <FormControl>
                                  <Input placeholder="Manager / Peer / Direct Report" {...field} />
                                </FormControl>
                                <FormDescription>
                                  The relationship type between the respondent and the assessee
                                </FormDescription>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          
                          <div className="grid grid-cols-2 gap-4">
                            <FormField
                              control={invitationForm.control}
                              name="assessmentTitle"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Assessment Title</FormLabel>
                                  <FormControl>
                                    <Input placeholder="360° Leadership Assessment" {...field} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={invitationForm.control}
                              name="assesseeName"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Assessee Name</FormLabel>
                                  <FormControl>
                                    <Input placeholder="Jane Smith" {...field} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                          
                          <FormField
                            control={invitationForm.control}
                            name="invitationToken"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Invitation Token</FormLabel>
                                <FormControl>
                                  <Input {...field} />
                                </FormControl>
                                <FormDescription>
                                  A unique token for testing the invitation link
                                </FormDescription>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          
                          <Button 
                            type="submit" 
                            disabled={isSendingInvitation || !connectionStatus?.success}
                            className="w-full"
                          >
                            {isSendingInvitation ? (
                              <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Sending Invitation...
                              </>
                            ) : (
                              <>
                                <ClipboardCheck className="mr-2 h-4 w-4" />
                                Send Invitation Email
                              </>
                            )}
                          </Button>
                        </form>
                      </Form>
                    </div>
                  </TabsContent>
                  
                  {/* Assessment Reminder Email Tab */}
                  <TabsContent value="reminder">
                    <div className="space-y-4 pt-4">
                      <h3 className="text-sm font-medium">360° Assessment Reminder Email</h3>
                      <Form {...reminderForm}>
                        <form onSubmit={reminderForm.handleSubmit(onSubmitReminder)} className="space-y-4">
                          <div className="grid grid-cols-2 gap-4">
                            <FormField
                              control={reminderForm.control}
                              name="name"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Respondent Name</FormLabel>
                                  <FormControl>
                                    <Input placeholder="John Doe" {...field} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={reminderForm.control}
                              name="email"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Respondent Email</FormLabel>
                                  <FormControl>
                                    <Input placeholder="email@example.com" {...field} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                          
                          <div className="grid grid-cols-2 gap-4">
                            <FormField
                              control={reminderForm.control}
                              name="assessmentTitle"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Assessment Title</FormLabel>
                                  <FormControl>
                                    <Input placeholder="360° Leadership Assessment" {...field} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={reminderForm.control}
                              name="assesseeName"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Assessee Name</FormLabel>
                                  <FormControl>
                                    <Input placeholder="Jane Smith" {...field} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                          
                          <FormField
                            control={reminderForm.control}
                            name="invitationToken"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Invitation Token</FormLabel>
                                <FormControl>
                                  <Input {...field} />
                                </FormControl>
                                <FormDescription>
                                  A unique token for testing the reminder link
                                </FormDescription>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          
                          <Button 
                            type="submit" 
                            disabled={isSendingReminder || !connectionStatus?.success}
                            className="w-full"
                          >
                            {isSendingReminder ? (
                              <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Sending Reminder...
                              </>
                            ) : (
                              <>
                                <BellRing className="mr-2 h-4 w-4" />
                                Send Reminder Email
                              </>
                            )}
                          </Button>
                        </form>
                      </Form>
                    </div>
                  </TabsContent>
                  
                  {!connectionStatus?.success && (
                    <Alert className="mt-4">
                      <AlertCircle className="h-4 w-4" />
                      <AlertTitle>SMTP Connection Required</AlertTitle>
                      <AlertDescription>
                        You need a successful SMTP connection before sending test emails
                      </AlertDescription>
                    </Alert>
                  )}
                </Tabs>
              </CardContent>
            </Card>
          </div>
        </div>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Email Configuration Help</CardTitle>
            <CardDescription>
              How to set up your SMTP environment variables
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p>
                The email system requires the following environment variables to be set:
              </p>
              
              <div className="bg-muted p-4 rounded-md font-mono text-sm">
                <div><span className="text-blue-600">SMTP_HOST</span>=your.smtp.server.com</div>
                <div><span className="text-blue-600">SMTP_PORT</span>=587 <span className="text-gray-500">// Usually 587 for TLS or 465 for SSL</span></div>
                <div><span className="text-blue-600">SMTP_USER</span>=your_username_or_email</div>
                <div><span className="text-blue-600">SMTP_PASS</span>=your_password</div>
              </div>
              
              <div className="bg-amber-50 p-4 rounded-md border border-amber-200">
                <h3 className="text-sm font-medium text-amber-800 mb-1">Common SMTP Settings</h3>
                <ul className="list-disc pl-5 text-sm text-amber-700 space-y-2">
                  <li>
                    <strong>Gmail:</strong>
                    <ul className="list-disc pl-5 text-xs text-amber-600 mt-1">
                      <li>Host: smtp.gmail.com</li>
                      <li>Port: 587 (TLS) or 465 (SSL)</li>
                      <li>You may need to create an "App Password" in your Google account settings</li>
                    </ul>
                  </li>
                  <li>
                    <strong>Outlook/Office 365:</strong>
                    <ul className="list-disc pl-5 text-xs text-amber-600 mt-1">
                      <li>Host: smtp.office365.com</li>
                      <li>Port: 587</li>
                    </ul>
                  </li>
                  <li>
                    <strong>SendGrid:</strong>
                    <ul className="list-disc pl-5 text-xs text-amber-600 mt-1">
                      <li>Host: smtp.sendgrid.net</li>
                      <li>Port: 587</li>
                      <li>Username: apikey</li>
                      <li>Password: Your SendGrid API Key</li>
                    </ul>
                  </li>
                </ul>
              </div>
              
              <Alert>
                <AlertTitle>Security Note</AlertTitle>
                <AlertDescription>
                  SMTP credentials are sensitive information. Never commit them to your source code repositories.
                  Always use environment variables or a secure secrets management solution.
                </AlertDescription>
              </Alert>
            </div>
          </CardContent>
        </Card>
      </div>
    </ModernDashboardLayout>
  );
}