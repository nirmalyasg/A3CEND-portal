import React from 'react';
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface CancelSessionButtonProps {
  sessionId: number;
}

export function CancelSessionButton({ sessionId }: CancelSessionButtonProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Step 1: Initial cancellation request
  const initialCancelMutation = useMutation({
    mutationFn: async () => {
      console.log(`[CancelSessionButton] Starting cancellation for session ${sessionId}`);
      return await apiRequest(`/api/coaching-sessions/${sessionId}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "cancelled" }),
      });
    },
    onSuccess: (response) => {
      console.log(`[CancelSessionButton] Initial cancel response:`, response);
      
      // Check if the backend is asking for confirmation
      if (response.requiresConfirmation) {
        console.log(`[CancelSessionButton] Server requires confirmation`);
        
        const confirmed = window.confirm(
          "Are you sure you want to cancel this coaching session? " +
          "This will send cancellation notices to all participants and remove the session from the system."
        );
        
        if (confirmed) {
          console.log(`[CancelSessionButton] User confirmed, proceeding with final cancellation`);
          finalCancelMutation.mutate();
        } else {
          console.log(`[CancelSessionButton] User declined the confirmation`);
          toast({
            title: "Cancellation cancelled",
            description: "The session will not be cancelled.",
          });
          // Refresh the list to show original state
          queryClient.invalidateQueries({ queryKey: ["/api/coaching-sessions"] });
        }
      } else {
        console.log(`[CancelSessionButton] No confirmation required, session cancelled`);
        toast({ 
          title: "Session cancelled",
          description: "The session has been cancelled successfully." 
        });
        queryClient.invalidateQueries({ queryKey: ["/api/coaching-sessions"] });
      }
    },
    onError: (error: Error) => {
      console.error(`[CancelSessionButton] Initial cancellation error:`, error);
      toast({
        title: "Failed to cancel session",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Step 2: Final cancellation request (after confirmation)
  const finalCancelMutation = useMutation({
    mutationFn: async () => {
      console.log(`[CancelSessionButton] Sending final cancellation for session ${sessionId}`);
      return await apiRequest(`/api/coaching-sessions/${sessionId}?confirmCancellation=true`, {
        method: "PATCH",
        body: JSON.stringify({ 
          status: "cancelled",
          confirmCancellation: true
        }),
      });
    },
    onSuccess: (response) => {
      console.log(`[CancelSessionButton] Final cancellation response:`, response);
      
      if (response.deleted) {
        console.log(`[CancelSessionButton] Session successfully deleted`);
        toast({
          title: "Session removed",
          description: "The session has been cancelled and removed from the system.",
        });
      } else {
        console.log(`[CancelSessionButton] Session cancelled but not deleted`);
        toast({ 
          title: "Session cancelled",
          description: "The session has been cancelled successfully." 
        });
      }
      
      // Refresh the list
      queryClient.invalidateQueries({ queryKey: ["/api/coaching-sessions"] });
    },
    onError: (error: Error) => {
      console.error(`[CancelSessionButton] Final cancellation error:`, error);
      toast({
        title: "Failed to complete cancellation",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleCancel = () => {
    console.log(`[CancelSessionButton] Cancel button clicked for session ${sessionId}`);
    
    // First confirmation dialog
    if (confirm("Are you sure you want to cancel this coaching session?")) {
      console.log(`[CancelSessionButton] User confirmed initial cancellation`);
      initialCancelMutation.mutate();
    } else {
      console.log(`[CancelSessionButton] User cancelled initial confirmation`);
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleCancel}
      className="h-8 px-3 py-1 text-xs text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
    >
      <span className="flex items-center gap-1">
        <Trash2 className="h-3.5 w-3.5" />
        Cancel Session
      </span>
    </Button>
  );
}