import React from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { InfoIcon } from "lucide-react";

export function TeamsConfigHelp() {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" size="sm" className="ml-2">
          <InfoIcon className="h-4 w-4 mr-2" />
          Teams Setup Help
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="max-w-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle>Microsoft Teams Integration Setup</AlertDialogTitle>
          <AlertDialogDescription>
            <div className="space-y-4 text-left">
              <p>
                The Microsoft Teams integration enables automatic meeting creation and calendar invites for coaching sessions. 
                This requires proper configuration of Microsoft Azure and email settings.
              </p>
              
              <div className="rounded-md bg-blue-50 p-4 border border-blue-200">
                <h3 className="text-sm font-medium text-blue-800 mb-1">Required Environment Variables:</h3>
                <ul className="list-disc pl-5 text-sm text-blue-700">
                  <li className="mb-2">
                    <span className="font-mono bg-blue-100 px-1 rounded">MICROSOFT_TENANT_ID</span>
                    <p className="text-xs text-blue-600 mt-0.5">Your Azure Active Directory tenant ID (find in Azure Portal → Azure Active Directory → Properties → Directory ID)</p>
                  </li>
                  <li className="mb-2">
                    <span className="font-mono bg-blue-100 px-1 rounded">MICROSOFT_CLIENT_ID</span>
                    <p className="text-xs text-blue-600 mt-0.5">Your application (client) ID from Azure portal (find in Azure Portal → App Registrations → Your App → Overview)</p>
                  </li>
                  <li className="mb-2">
                    <span className="font-mono bg-blue-100 px-1 rounded">MICROSOFT_CLIENT_SECRET</span>
                    <p className="text-xs text-blue-600 mt-0.5">Your application client secret VALUE (create in Azure Portal → App Registrations → Your App → Certificates & secrets)</p>
                  </li>
                  <li className="mb-2">
                    <div className="flex flex-col">
                      <span className="font-mono bg-blue-100 px-1 rounded mb-1">SMTP_HOST</span>
                      <span className="font-mono bg-blue-100 px-1 rounded mb-1">SMTP_PORT</span>
                      <span className="font-mono bg-blue-100 px-1 rounded mb-1">SMTP_USER</span>
                      <span className="font-mono bg-blue-100 px-1 rounded">SMTP_PASS</span>
                    </div>
                    <p className="text-xs text-blue-600 mt-0.5">Email sending configuration for calendar invites (can use services like SendGrid, Mailgun, or your organizational email)</p>
                  </li>
                </ul>
              </div>
              
              <div className="rounded-md bg-amber-50 p-4 border border-amber-200">
                <h3 className="text-sm font-medium text-amber-800 mb-1">Required API Permissions:</h3>
                <ul className="list-disc pl-5 text-sm text-amber-700">
                  <li className="mb-1">User.Read.All (Application permission)</li>
                  <li className="mb-1">OnlineMeetings.ReadWrite.All (Application permission)</li>
                  <li className="mb-1">Calendars.ReadWrite (Application permission)</li>
                </ul>
                <p className="text-xs text-amber-600 mt-2">
                  These permissions must be added in Azure Portal → App Registrations → Your App → API Permissions, 
                  and admin consent must be granted for them.
                </p>
              </div>
              
              <div className="rounded-md bg-green-50 p-4 border border-green-200">
                <h3 className="text-sm font-medium text-green-800 mb-1">Key Benefits:</h3>
                <ul className="list-disc pl-5 text-sm text-green-700">
                  <li className="mb-1">Automatic Teams meeting creation for coaching sessions</li>
                  <li className="mb-1">Calendar invites sent directly to coach and coachee</li>
                  <li className="mb-1">One-click joining of meetings from the coaching session details</li>
                  <li className="mb-1">Integration with Microsoft Outlook calendars</li>
                </ul>
              </div>
              
              <div className="rounded-md bg-gray-100 p-4 border border-gray-200">
                <h3 className="text-sm font-medium mb-1">Troubleshooting Tips:</h3>
                <ul className="list-disc pl-5 text-sm text-gray-700">
                  <li className="mb-1">Ensure admin consent is granted for all API permissions</li>
                  <li className="mb-1">Verify that the application is registered as a multi-tenant app if working across tenants</li>
                  <li className="mb-1">Check that SMTP settings are correct and the email service allows programmatic sending</li>
                  <li className="mb-1">For detailed diagnostics, visit the Teams Configuration page</li>
                </ul>
              </div>
              
              <p className="text-sm text-muted-foreground">
                For step-by-step configuration instructions and diagnostics, please visit the Teams Configuration page.
              </p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Close</AlertDialogCancel>
          <AlertDialogAction asChild>
            <Button asChild>
              <a href="/teams-config" target="_blank" rel="noopener noreferrer">
                Configure Teams Integration
              </a>
            </Button>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}