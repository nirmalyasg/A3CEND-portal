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
          Integration Help
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Microsoft Teams Integration Setup</AlertDialogTitle>
          <AlertDialogDescription>
            <div className="space-y-4 text-left">
              <p>
                The Microsoft Teams integration requires proper configuration of environment variables to function correctly.
              </p>
              
              <div className="rounded-md bg-blue-50 p-4 border border-blue-200">
                <h3 className="text-sm font-medium text-blue-800 mb-1">Required Environment Variables:</h3>
                <ul className="list-disc pl-5 text-sm text-blue-700">
                  <li className="mb-1">
                    <span className="font-mono bg-blue-100 px-1 rounded">MICROSOFT_TENANT_ID</span>
                    <p className="text-xs text-blue-600 mt-0.5">Your Azure Active Directory tenant ID</p>
                  </li>
                  <li className="mb-1">
                    <span className="font-mono bg-blue-100 px-1 rounded">MICROSOFT_CLIENT_ID</span>
                    <p className="text-xs text-blue-600 mt-0.5">Your application (client) ID from Azure portal</p>
                  </li>
                  <li className="mb-1">
                    <span className="font-mono bg-blue-100 px-1 rounded">MICROSOFT_CLIENT_SECRET</span>
                    <p className="text-xs text-blue-600 mt-0.5">Your application client secret VALUE</p>
                  </li>
                  <li className="mb-1">
                    <span className="font-mono bg-blue-100 px-1 rounded">SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS</span>
                    <p className="text-xs text-blue-600 mt-0.5">Email sending configuration for calendar invites</p>
                  </li>
                </ul>
              </div>
              
              <div className="rounded-md bg-amber-50 p-4 border border-amber-200">
                <h3 className="text-sm font-medium text-amber-800 mb-1">Important Notes:</h3>
                <ul className="list-disc pl-5 text-sm text-amber-700">
                  <li>All API keys should be kept secure and never exposed in client-side code.</li>
                  <li>Your Azure app registration needs proper Microsoft Graph API permissions.</li>
                  <li>Admin consent may be required for some permissions.</li>
                </ul>
              </div>
              
              <p className="text-sm text-muted-foreground">
                For detailed configuration instructions, please visit the Teams Configuration page.
              </p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Close</AlertDialogCancel>
          <AlertDialogAction asChild>
            <Button asChild>
              <a href="/teams-config" target="_blank" rel="noopener noreferrer">
                View Teams Config
              </a>
            </Button>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}